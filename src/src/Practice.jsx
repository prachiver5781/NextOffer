import React, { Suspense, useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useParams, Navigate, Link, useSearchParams } from "react-router-dom";
import { topics } from "./data";
import { getTodayDateString } from "./hooks";
import ExternalQuestions from "./ExternalQuestions";
import { saveSubmission } from "./submissionUtils";
import { loadUserPreferences } from "./utils/settingsUtils";
import {
  evaluateTestCases,
  determineSubmissionStatus,
  calculatePracticeAnalytics
} from "./utils/practiceUtils";
import TestCasePanel from "./components/practice/TestCasePanel";
import ExecutionResult from "./components/practice/ExecutionResult";

const CodeEditor = React.lazy(() => import("./components/practice/CodeEditor"));

const EXECUTION_API = import.meta.env.VITE_EXECUTION_API_URL || "https://emkc.org/api/v2/piston/execute";
const EXECUTION_TIMEOUT_MS = 12000;

const LANGUAGE_CONFIG = {
  JavaScript: { language: "javascript", version: "18.15.0", fileName: "main.js" },
  Python: { language: "python", version: "3.10.0", fileName: "main.py" },
  Java: { language: "java", version: "15.0.2", fileName: "Main.java" },
  "C++": { language: "c++", version: "10.2.0", fileName: "main.cpp" }
};

const LANGUAGE_STARTERS = {
  JavaScript: (q) => q.starterCode || "// Write your JavaScript solution here\n",
  Python: (q) => `# ${q.title}\n# ${q.prompt}\n\ndef solution():\n    # Write your Python solution here\n    pass\n\nprint(solution())\n`,
  Java: (q) => `// ${q.title}\n// ${q.prompt}\n\nimport java.util.*;\n\nclass Solution {\n    public static void main(String[] args) {\n        // Write your Java solution here\n    }\n}\n`,
  "C++": (q) => `// ${q.title}\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}\n`
};

export default function Practice({ currentUser, updateUser }) {
  const { topicId } = useParams();
  const topic = topics.find((t) => t.id === topicId);
  const [searchParams] = useSearchParams();
  const [activeQId, setActiveQId] = useState(() => searchParams.get("question") || null);

  const userStorageId = currentUser?.id || currentUser?.email || "guest";
  const draftsStorageKey = `nextoffer_code_drafts_${userStorageId}`;
  const languageStorageKey = `nextoffer_code_language_${userStorageId}`;
  const inputStorageKey = `nextoffer_sample_inputs_${userStorageId}`;
  const activeAbortRef = useRef(null);
  const submitLockRef = useRef(false);

  const preferences = useMemo(() => loadUserPreferences(currentUser), [currentUser]);

  const readStoredObject = (key, fallback) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  };

  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(languageStorageKey);
      if (LANGUAGE_CONFIG[saved]) return saved;
    } catch {
      /* ignore */
    }
    return LANGUAGE_CONFIG[preferences.preferredLanguage] ? preferences.preferredLanguage : "JavaScript";
  });

  const [codeDrafts, setCodeDrafts] = useState(() => readStoredObject(draftsStorageKey, {}));
  const [dirtyDrafts, setDirtyDrafts] = useState({});
  const [feedback, setFeedback] = useState({});
  const [sampleInput, setSampleInput] = useState(() => readStoredObject(inputStorageKey, {}));
  const [runResults, setRunResults] = useState({});
  const [testSummaries, setTestSummaries] = useState({});
  const [runningQuestion, setRunningQuestion] = useState(null);

  useEffect(() => {
    setCodeDrafts(readStoredObject(draftsStorageKey, {}));
    setSampleInput(readStoredObject(inputStorageKey, {}));
  }, [draftsStorageKey, inputStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(draftsStorageKey, JSON.stringify(codeDrafts));
    } catch {
      /* ignore */
    }
  }, [codeDrafts, draftsStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(languageStorageKey, language);
    } catch {
      /* ignore */
    }
  }, [language, languageStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(inputStorageKey, JSON.stringify(sampleInput));
    } catch {
      /* ignore */
    }
  }, [sampleInput, inputStorageKey]);

  useEffect(() => {
    return () => {
      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (!topic) return;
    const storageKey = `nextoffer_recently_viewed_${userStorageId}`;
    try {
      const previous = JSON.parse(localStorage.getItem(storageKey) || "[]");
      localStorage.setItem(
        storageKey,
        JSON.stringify(
          [
            {
              type: "topic",
              id: topic.id,
              title: topic.title,
              subtitle: `${topic.questions?.length || 0} practice questions · Topic`,
              to: `/topics/${topic.id}`,
              viewedAt: new Date().toISOString()
            },
            ...previous.filter((item) => !(item.type === "topic" && item.id === topic.id))
          ].slice(0, 5)
        )
      );
    } catch {
      /* ignore */
    }
  }, [topic, userStorageId]);

  const hasUnsaved = Object.values(dirtyDrafts).some(Boolean);
  useEffect(() => {
    const warn = (event) => {
      if (hasUnsaved) {
        event.preventDefault();
        event.returnValue = "You have unsaved code changes.";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  const questions = useMemo(() => topic?.questions || [], [topic?.questions]);

  useEffect(() => {
    const requestedQuestion = searchParams.get("question");
    if (requestedQuestion && questions.some((question) => String(question.id) === requestedQuestion)) {
      setActiveQId(requestedQuestion);
    }
  }, [topicId, searchParams, questions]);

  const draftKey = useCallback((qId, lang = language) => `${qId}::${lang}`, [language]);
  const codeFor = useCallback(
    (q) => codeDrafts[draftKey(q.id)] ?? (LANGUAGE_STARTERS[language] || LANGUAGE_STARTERS.JavaScript)(q),
    [codeDrafts, draftKey, language]
  );

  const executeSingleInput = useCallback(
    async (q, stdinText) => {
      const config = LANGUAGE_CONFIG[language];
      if (!config) {
        return { state: "service-error", output: `Unsupported language: ${language}` };
      }

      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), EXECUTION_TIMEOUT_MS);

      try {
        const response = await fetch(EXECUTION_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            language: config.language,
            version: config.version,
            files: [{ name: config.fileName, content: codeFor(q) }],
            stdin: stdinText || "",
            args: [],
            compile_timeout: 10000,
            run_timeout: 5000
          })
        });

        if (response.status === 429) {
          return {
            state: "service-error",
            output: "Execution API rate limit reached. Please wait a moment and click Retry."
          };
        }
        if (!response.ok) {
          throw new Error(`Execution service returned HTTP ${response.status}.`);
        }

        const result = await response.json();
        if (!result || typeof result !== "object" || (!result.run && !result.compile)) {
          throw new Error("Invalid response received from the execution service.");
        }

        const compileOutput = result.compile?.output || "";
        const runOutput = result.run?.output || "";
        const stderr = [result.compile?.stderr, result.run?.stderr].filter(Boolean).join("\n");
        const output =
          [compileOutput, runOutput, stderr ? `Errors / diagnostics:\n${stderr}` : ""]
            .filter(Boolean)
            .join("\n")
            .trim() || "Program finished with no output.";
        const exitCode = result.run?.code;
        const state =
          result.compile?.code && result.compile.code !== 0
            ? "compile-error"
            : exitCode === 0
            ? "success"
            : "runtime-error";
        return { state, output, runOutput, exitCode };
      } catch (err) {
        if (err?.name === "AbortError") {
          return {
            state: "timeout",
            output: "Execution request timed out after 12 seconds. Please try again."
          };
        }
        return {
          state: "service-error",
          output: `${err?.message || "Could not reach the execution service."}\nCheck your internet connection and click Retry.`
        };
      } finally {
        clearTimeout(timeoutId);
      }
    },
    [language, codeFor]
  );

  const runCode = useCallback(
    async (q, isGrading = false) => {
      setRunningQuestion(q.id);
      setRunResults((prev) => ({
        ...prev,
        [q.id]: { state: "running", output: "Sending code to the execution service…" }
      }));

      try {
        const cases = Array.isArray(q.testCases) ? q.testCases : [];
        // If question has structured test cases and custom stdin is empty (or submitting), evaluate test cases
        if (cases.length > 0 && (isGrading || !(sampleInput[q.id] || "").trim())) {
          const actualOutputs = [];
          let lastExec = null;
          for (const tc of cases) {
            lastExec = await executeSingleInput(q, tc.input || "");
            if (lastExec.state !== "success") {
              setRunResults((prev) => ({ ...prev, [q.id]: lastExec }));
              return { ...lastExec, testSummary: null };
            }
            actualOutputs.push(lastExec.runOutput ?? lastExec.output);
          }

          const summary = evaluateTestCases(cases, actualOutputs);
          setTestSummaries((prev) => ({ ...prev, [q.id]: summary }));
          const finalState = summary.allPassed ? "success" : "wrong-answer";
          const finalResult = {
            ...lastExec,
            state: finalState,
            output: `${summary.passed}/${summary.total} sample test case(s) passed.\n\nOutput:\n${actualOutputs[0] || ""}`
          };
          setRunResults((prev) => ({ ...prev, [q.id]: finalResult }));
          return { ...finalResult, testSummary: summary };
        }

        const exec = await executeSingleInput(q, sampleInput[q.id] || "");
        setRunResults((prev) => ({ ...prev, [q.id]: exec }));
        return { ...exec, testSummary: null };
      } finally {
        setRunningQuestion(null);
      }
    },
    [sampleInput, executeSingleInput]
  );

  const handleSubmit = useCallback(
    async (q) => {
      if (submitLockRef.current) return;
      submitLockRef.current = true;
      try {
        const result = await runCode(q, true);
        if (!result) return;

        const statusLabel = determineSubmissionStatus(result.state, result.testSummary);
        const today = getTodayDateString();
        const activeDates = new Set(currentUser?.activeDates || []);
        activeDates.add(today);
        const completed = new Set(currentUser?.completed || []);
        if (statusLabel === "Accepted") completed.add(topic.id);

        const submittedAt = new Date().toISOString();
        const newSubmission = {
          id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          recordType: "practice",
          topicId: topic.id,
          topicTitle: topic.title,
          difficulty: q.difficulty || topic.level || "Medium",
          questionId: q.id,
          questionTitle: q.title,
          code: codeFor(q),
          language,
          status: statusLabel,
          passedCases: result.testSummary?.passed,
          totalCases: result.testSummary?.total,
          submittedAt,
          output: result.output,
          exitCode: result.exitCode,
          sampleTest: q.sampleTest || "No sample test case provided.",
          userSampleInput: sampleInput[q.id] || "",
          executionMode:
            result.testSummary && result.testSummary.total > 0
              ? `Evaluated against ${result.testSummary.total} sample test case(s) via Piston API.`
              : "Executed remotely using the Piston code execution API."
        };

        const existingSubs = currentUser?.submissions || [];
        const updatedSubs = [...existingSubs, newSubmission];
        const analytics = calculatePracticeAnalytics(updatedSubs);

        if (updateUser && currentUser) {
          updateUser({
            ...currentUser,
            completed: [...completed],
            activeDates: [...activeDates],
            submissions: updatedSubs,
            profile: {
              ...currentUser?.profile,
              stats: {
                ...currentUser?.profile?.stats,
                problems: analytics.distinctSolved,
                projects: currentUser?.projects?.length || currentUser?.profile?.stats?.projects || 0
              }
            }
          });
        }

        saveSubmission(newSubmission, currentUser);
        setDirtyDrafts((prev) => ({ ...prev, [draftKey(q.id)]: false }));
        setFeedback((prev) => ({
          ...prev,
          [q.id]: { submittedAt, language, status: newSubmission.status }
        }));
      } finally {
        submitLockRef.current = false;
      }
    },
    [runCode, currentUser, topic, codeFor, language, sampleInput, updateUser, draftKey]
  );

  if (!topic) return <Navigate to="/topics" replace />;

  const changeLanguage = (nextLanguage) => {
    if (
      hasUnsaved &&
      !window.confirm(
        "You have unsaved code changes. Switch language anyway? Your draft will remain saved."
      )
    ) {
      return;
    }
    setLanguage(nextLanguage);
  };

  const resetCode = (q) => {
    if (
      dirtyDrafts[draftKey(q.id)] &&
      !window.confirm("Reset this editor to the starter code? Your edits for this language will be lost.")
    ) {
      return;
    }
    setCodeDrafts((prev) => {
      const next = { ...prev };
      delete next[draftKey(q.id)];
      return next;
    });
    setDirtyDrafts((prev) => ({ ...prev, [draftKey(q.id)]: false }));
    setFeedback((prev) => ({ ...prev, [q.id]: null }));
  };

  return (
    <section style={{ maxWidth: 1000, margin: "0 auto" }}>
      <Link to="/topics" style={{ color: "#818cf8", fontSize: 13.5, display: "inline-block", marginBottom: 16 }}>
        ← Back to Practice Library
      </Link>

      <div className="dashboard-panel-card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <span className="badge-tag-purple">{topic.type}</span>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{topic.level}</span>
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-main)" }}>{topic.title}</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 4 }}>{topic.description}</p>
      </div>

      <div className="dashboard-panel-card" style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <strong>Code Workspace</strong>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
            Run JavaScript, Python, Java, or C++ code remotely and verify sample test cases.
          </p>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
          Language
          <select
            aria-label="Programming language"
            value={language}
            onChange={(e) => changeLanguage(e.target.value)}
            className="filter-search-input"
            style={{ minWidth: 145 }}
          >
            <option>JavaScript</option>
            <option>Python</option>
            <option>Java</option>
            <option>C++</option>
          </select>
        </label>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {questions.map((q, idx) => {
          const isOpen = activeQId === q.id;
          const codeVal = codeFor(q);
          const key = draftKey(q.id);

          return (
            <div className="dashboard-panel-card" key={q.id}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, cursor: "pointer" }}
                onClick={() => {
                  const nextOpen = isOpen ? null : q.id;
                  setActiveQId(nextOpen);
                  if (nextOpen) {
                    const storageKey = `nextoffer_recently_viewed_${userStorageId}`;
                    try {
                      const previous = JSON.parse(localStorage.getItem(storageKey) || "[]");
                      const entry = {
                        type: "question",
                        id: q.id,
                        questionId: q.id,
                        topicId: topic.id,
                        title: q.title,
                        subtitle: `${topic.title} · Question`,
                        to: `/topics/${topic.id}?question=${encodeURIComponent(q.id)}`,
                        viewedAt: new Date().toISOString()
                      };
                      localStorage.setItem(
                        storageKey,
                        JSON.stringify(
                          [
                            entry,
                            ...previous.filter(
                              (item) => !(item.type === "question" && item.id === q.id && item.topicId === topic.id)
                            )
                          ].slice(0, 8)
                        )
                      );
                    } catch {
                      /* ignore */
                    }
                  }
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ color: "var(--cyan)", fontWeight: 800 }}>#{idx + 1}</span>
                  <strong style={{ fontSize: 15 }}>{q.title}</strong>
                  {q.difficulty && (
                    <span className={`difficulty-badge-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
                  )}
                </div>
                <button className="view-code-btn" type="button">
                  {isOpen ? "Hide Editor ▲" : "Solve Problem ▼"}
                </button>
              </div>

              {isOpen && (
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 13.5, color: "var(--text-main)", marginBottom: 10 }}>{q.prompt}</p>
                  {(q.inputFormat || q.outputFormat || q.constraints) && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 12, fontSize: 12, color: "var(--text-muted)" }}>
                      {q.inputFormat && <div><strong>Input Format:</strong> {q.inputFormat}</div>}
                      {q.outputFormat && <div><strong>Output Format:</strong> {q.outputFormat}</div>}
                      {q.constraints && <div><strong>Constraints:</strong> {q.constraints}</div>}
                    </div>
                  )}

                  <TestCasePanel
                    question={q}
                    customInput={sampleInput[q.id] || ""}
                    onChangeCustomInput={(val) =>
                      setSampleInput((prev) => ({ ...prev, [q.id]: val }))
                    }
                    testSummary={testSummaries[q.id]}
                  />

                  <Suspense fallback={<p style={{ color: "var(--text-muted)" }}>Loading code editor…</p>}>
                    <CodeEditor
                      questionTitle={q.title}
                      language={language}
                      code={codeVal}
                      isDirty={Boolean(dirtyDrafts[key])}
                      isRunning={runningQuestion === q.id}
                      onChangeCode={(val) => {
                        setCodeDrafts((prev) => ({ ...prev, [key]: val }));
                        setDirtyDrafts((prev) => ({ ...prev, [key]: true }));
                      }}
                      onResetCode={() => resetCode(q)}
                      onRunCode={() => runCode(q, false)}
                      onSubmitCode={() => handleSubmit(q)}
                    />
                  </Suspense>

                  <ExecutionResult
                    result={runResults[q.id]}
                    onRetry={() => runCode(q, false)}
                  />

                  {feedback[q.id] && (
                    <div
                      role="status"
                      style={{
                        marginTop: 12,
                        padding: 12,
                        borderRadius: 8,
                        background: "rgba(16,185,129,.10)",
                        border: "1px solid rgba(16,185,129,.3)",
                        color: "var(--text-main)",
                        fontSize: 13,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8
                      }}
                    >
                      <div>
                        <strong>✓ Submission saved.</strong> {feedback[q.id].language} solution recorded at{" "}
                        {new Date(feedback[q.id].submittedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                        . Status: <strong>{feedback[q.id].status}</strong>.
                      </div>
                      <Link
                        to="/submissions"
                        style={{ color: "var(--cyan)", fontWeight: 700, textDecoration: "underline", fontSize: 12.5 }}
                      >
                        View in Submissions →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ExternalQuestions topicTitle={topic.title} currentUser={currentUser} updateUser={updateUser} />
    </section>
  );
}
