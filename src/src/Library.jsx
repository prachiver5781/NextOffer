import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchAllApiQuestions } from "./data/apiQuestionsData";
import { topics as workspaceTopics } from "./data/topics";
import { saveSubmission } from "./submissionUtils";
import { getTodayDateString } from "./hooks";
import { loadUserPreferences } from "./utils/settingsUtils";
import {
  getQuestionStatusSets,
  getQuestionAttemptStatus,
  filterAndSortQuestions,
  getRecommendedQuestions,
  calculatePracticeAnalytics
} from "./utils/practiceUtils";
import QuestionCard from "./components/practice/QuestionCard";
import QuestionFilters from "./components/practice/QuestionFilters";
import RecommendedQuestions from "./components/practice/RecommendedQuestions";

const QUESTIONS_PER_PAGE = 10;

const STARTER_CODE_TEMPLATES = {
  JavaScript: (q) =>
    `// Problem: ${q.name} (${q.platform || "NextOffer"})\n// Topic: ${q.primaryTopic} • Difficulty: ${q.difficulty}\n\nfunction solve(input) {\n  // Write your optimal JavaScript solution here\n  return input;\n}\n\nconsole.log(solve("test"));\n`,
  Python: (q) =>
    `# Problem: ${q.name} (${q.platform || "NextOffer"})\n# Topic: ${q.primaryTopic} • Difficulty: ${q.difficulty}\n\ndef solve():\n    # Write your optimal Python solution here\n    pass\n\nif __name__ == "__main__":\n    solve()\n`,
  Java: (q) =>
    `// Problem: ${q.name} (${q.platform || "NextOffer"})\n// Topic: ${q.primaryTopic} • Difficulty: ${q.difficulty}\nimport java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your optimal Java solution here\n    }\n}\n`,
  "C++": (q) =>
    `// Problem: ${q.name} (${q.platform || "NextOffer"})\n// Topic: ${q.primaryTopic} • Difficulty: ${q.difficulty}\n#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    // Write your optimal C++ solution here\n    return 0;\n}\n`
};

export default function Library({ currentUser, updateUser }) {
  const navigate = useNavigate();
  const userKey = currentUser?.id || currentUser?.email || "guest";
  const favouritesStorageKey = `nextoffer_favourites_${userKey}`;
  const toastTimerRef = useRef(null);
  const submittingRef = useRef(false);
  const listTopRef = useRef(null);

  const preferences = useMemo(() => loadUserPreferences(currentUser), [currentUser]);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters and pagination state
  const [platform, setPlatform] = useState("All Platforms");
  const [topic, setTopic] = useState("All Topics");
  const [difficulty, setDifficulty] = useState("All Difficulties");
  const [language, setLanguage] = useState("All Languages");
  const [progress, setProgress] = useState("All Progress");
  const [sortBy, setSortBy] = useState("default");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [favourites, setFavourites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(favouritesStorageKey) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      setFavourites(JSON.parse(localStorage.getItem(favouritesStorageKey) || "[]"));
    } catch {
      setFavourites([]);
    }
  }, [favouritesStorageKey]);

  // Modal submission state
  const [activeModalQuestion, setActiveModalQuestion] = useState(null);
  const [solutionLanguage, setSolutionLanguage] = useState(preferences.preferredLanguage || "JavaScript");
  const [solutionCode, setSolutionCode] = useState("");
  const [solutionNotes, setSolutionNotes] = useState("");
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const loadQuestions = useCallback(async (signalObj = { cancelled: false }) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAllApiQuestions();
      if (!signalObj.cancelled) {
        const seenIds = new Set();
        const deduped = [];
        for (const item of Array.isArray(data) ? data : []) {
          if (item?.id && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            deduped.push(item);
          }
        }
        setQuestions(deduped);
        setPage(1);
      }
    } catch {
      if (!signalObj.cancelled) {
        setError("Failed to load questions. Please check your connection and try again.");
      }
    } finally {
      if (!signalObj.cancelled) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const signalObj = { cancelled: false };
    loadQuestions(signalObj);
    return () => {
      signalObj.cancelled = true;
    };
  }, [loadQuestions]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim().toLowerCase());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    try {
      localStorage.setItem(favouritesStorageKey, JSON.stringify(favourites));
    } catch {
      /* storage might be restricted */
    }
  }, [favourites, favouritesStorageKey]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const userSubmissions = useMemo(() => currentUser?.submissions || [], [currentUser?.submissions]);
  const statusSets = useMemo(() => getQuestionStatusSets(userSubmissions), [userSubmissions]);
  const analytics = useMemo(() => calculatePracticeAnalytics(userSubmissions), [userSubmissions]);

  const toggleFavourite = useCallback((id) => {
    setFavourites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const resetFilters = useCallback(() => {
    setPlatform("All Platforms");
    setTopic("All Topics");
    setDifficulty("All Difficulties");
    setLanguage("All Languages");
    setProgress("All Progress");
    setSortBy("default");
    setSearchInput("");
    setSearch("");
    setPage(1);
  }, []);

  const filteredQuestions = useMemo(
    () =>
      filterAndSortQuestions(questions, {
        search,
        topic,
        difficulty,
        platform,
        language,
        progress,
        favourites,
        statusSets,
        sortBy
      }),
    [questions, search, topic, difficulty, platform, language, progress, favourites, statusSets, sortBy]
  );

  // Reset pagination whenever search or filters change
  useEffect(() => {
    setPage(1);
  }, [platform, topic, difficulty, language, progress, sortBy, search]);

  const recommendations = useMemo(
    () => getRecommendedQuestions(questions, userSubmissions, preferences, 3),
    [questions, userSubmissions, preferences]
  );

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const currentSafePage = Math.min(page, totalPages);
  const startIndex = (currentSafePage - 1) * QUESTIONS_PER_PAGE;
  const endIndex = Math.min(startIndex + QUESTIONS_PER_PAGE, filteredQuestions.length);

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(startIndex, endIndex),
    [filteredQuestions, startIndex, endIndex]
  );

  const handlePageChange = useCallback(
    (nextPage) => {
      const clamped = Math.max(1, Math.min(totalPages, nextPage));
      setPage(clamped);
      if (listTopRef.current && typeof listTopRef.current.scrollIntoView === "function") {
        listTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [totalPages]
  );

  // If question matches a built-in interactive coding workspace question, open workspace; otherwise open submission modal
  const handleSolveProblem = useCallback(
    (question) => {
      const lowerName = (question.name || "").toLowerCase();
      for (const wt of workspaceTopics) {
        const match = (wt.questions || []).find((wq) => wq.title?.toLowerCase() === lowerName);
        if (match) {
          navigate(`/topics/${wt.id}?question=${encodeURIComponent(match.id)}`);
          return;
        }
      }
      const defaultLang = preferences.preferredLanguage || "JavaScript";
      setActiveModalQuestion(question);
      setSolutionLanguage(defaultLang);
      setSolutionCode((STARTER_CODE_TEMPLATES[defaultLang] || STARTER_CODE_TEMPLATES.JavaScript)(question));
      setSolutionNotes("");
      setSubmitSuccessMsg("");
    },
    [navigate, preferences.preferredLanguage]
  );

  const handleLanguageChange = (lang) => {
    setSolutionLanguage(lang);
    if (activeModalQuestion && STARTER_CODE_TEMPLATES[lang]) {
      setSolutionCode(STARTER_CODE_TEMPLATES[lang](activeModalQuestion));
    }
  };

  const handleConfirmSubmit = (e) => {
    e.preventDefault();
    if (submittingRef.current || !activeModalQuestion || !solutionCode.trim()) return;
    submittingRef.current = true;

    const q = activeModalQuestion;
    const submittedAt = new Date().toISOString();
    const submissionId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const newSubmission = {
      id: submissionId,
      recordType: "practice",
      topicId: `topic-${(q.primaryTopic || "arrays").toLowerCase().replace(/\s+/g, "-")}`,
      topicTitle: q.primaryTopic,
      difficulty: q.difficulty || "Medium",
      questionId: q.id,
      questionTitle: q.name,
      platform: q.platform,
      language: solutionLanguage,
      code: solutionCode.trim(),
      status: "Accepted",
      submittedAt,
      output: `${q.platform} • Topic: ${q.primaryTopic} • Difficulty: ${q.difficulty}${solutionNotes ? `\nApproach: ${solutionNotes}` : ""}`,
      executionMode: `Recorded via Practice Library (${solutionLanguage})`,
      problemUrl: q.url
    };

    const existingSubs = currentUser?.submissions || [];
    const updatedSubs = [...existingSubs, newSubmission];
    const nextAnalytics = calculatePracticeAnalytics(updatedSubs);

    const today = getTodayDateString();
    const activeDates = new Set(currentUser?.activeDates || []);
    activeDates.add(today);

    if (updateUser && currentUser) {
      updateUser({
        ...currentUser,
        activeDates: Array.from(activeDates),
        submissions: updatedSubs,
        profile: {
          ...currentUser?.profile,
          stats: {
            ...currentUser?.profile?.stats,
            problems: nextAnalytics.distinctSolved,
            projects: currentUser?.projects?.length || currentUser?.profile?.stats?.projects || 0
          }
        }
      });
    }

    saveSubmission(newSubmission, currentUser);

    setSubmitSuccessMsg(
      `✓ Solution for "${q.name}" recorded in your Submissions log.`
    );
    setToastMessage(`Submitted "${q.name}"!`);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(""), 3200);
    submittingRef.current = false;
  };

  const hasActiveFilters =
    platform !== "All Platforms" ||
    topic !== "All Topics" ||
    difficulty !== "All Difficulties" ||
    language !== "All Languages" ||
    progress !== "All Progress" ||
    sortBy !== "default" ||
    Boolean(search);

  return (
    <section>
      <div style={{ marginBottom: 24 }}>
        <div className="badge-tag-purple">📚 PRACTICE LIBRARY</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: "var(--text-main)", marginBottom: 6 }}>
              Challenges &amp; Practice Library
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
              Explore coding questions by topic, difficulty, and progress, or open the interactive coding workspace.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <Link to="/topics/arrays" className="btn-primary-gradient" style={{ textDecoration: "none" }}>
              💻 Open Coding Workspace →
            </Link>
            <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border-main)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>AVAILABLE</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-main)" }}>{questions.length}</div>
            </div>
            <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border-main)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>SOLVED</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#10b981" }}>{analytics.distinctSolved}</div>
            </div>
            <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border-main)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>FAVOURITES</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#f59e0b" }}>{favourites.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Built-in Topic Workspaces */}
      <div className="dashboard-panel-card" style={{ marginBottom: 18 }}>
        <div className="panel-header-row" style={{ marginBottom: 10 }}>
          <div className="panel-title-group">
            <h3>⚡ Interactive Coding Workspaces</h3>
            <p>Launch a built-in coding editor with sample test cases and remote code execution.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {workspaceTopics.map((wt) => (
            <Link
              key={wt.id}
              to={`/topics/${wt.id}`}
              className="topic-category-pill"
              style={{ textDecoration: "none" }}
            >
              {wt.title} ({wt.questions?.length || 0})
            </Link>
          ))}
        </div>
      </div>

      {/* Personalized Rule-Based Recommendations */}
      {!loading && !error && (
        <RecommendedQuestions
          recommendations={recommendations}
          onSolveQuestion={handleSolveProblem}
        />
      )}

      {/* Filters & Search */}
      <QuestionFilters
        platform={platform}
        onPlatformChange={setPlatform}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        language={language}
        onLanguageChange={setLanguage}
        progress={progress}
        onProgressChange={setProgress}
        sortBy={sortBy}
        onSortChange={setSortBy}
        topic={topic}
        onTopicChange={setTopic}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      />

      {/* Result Status Header */}
      <div
        ref={listTopRef}
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0", flexWrap: "wrap", gap: 10 }}
      >
        <p style={{ color: "var(--text-muted)", fontSize: 13, margin: 0 }}>
          {filteredQuestions.length} {filteredQuestions.length === 1 ? "question" : "questions"} found
          {platform !== "All Platforms" && ` on ${platform}`}
          {topic !== "All Topics" && ` in ${topic}`}
          {difficulty !== "All Difficulties" && ` (${difficulty})`}
          {progress !== "All Progress" && ` • ${progress}`}
        </p>

        {filteredQuestions.length > 0 && (
          <span style={{ color: "var(--text-subtle)", fontSize: 12.5 }}>
            Showing {startIndex + 1}–{endIndex} of {filteredQuestions.length}{" "}
            {filteredQuestions.length === 1 ? "question" : "questions"}
          </span>
        )}
      </div>

      {loading && (
        <div className="dashboard-panel-card" role="status" style={{ padding: 40, textAlign: "center" }}>
          <div style={{ fontSize: 28, marginBottom: 12 }}>⚡</div>
          <h3 style={{ color: "var(--text-main)", marginBottom: 6 }}>Loading Practice Questions…</h3>
          <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
            Fetching coding questions and topic datasets.
          </p>
        </div>
      )}

      {error && !loading && (
        <div className="dashboard-panel-card" role="alert" style={{ padding: 30, textAlign: "center", border: "1px solid rgba(239, 68, 68, 0.4)" }}>
          <p style={{ color: "#f87171", fontSize: 14 }}>{error}</p>
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={() => loadQuestions({ cancelled: false })}
            style={{ marginTop: 12 }}
          >
            Retry Loading Questions
          </button>
        </div>
      )}

      {!loading && !error && visibleQuestions.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
            gap: 16
          }}
        >
          {visibleQuestions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              attemptStatus={getQuestionAttemptStatus(q, statusSets)}
              isFavourited={favourites.includes(q.id)}
              onToggleFavourite={toggleFavourite}
              onSolveProblem={handleSolveProblem}
            />
          ))}
        </div>
      )}

      {!loading && !error && visibleQuestions.length === 0 && (
        <div className="dashboard-panel-card" style={{ padding: 36, textAlign: "center" }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
          <h3 style={{ color: "var(--text-main)", marginBottom: 6 }}>No matching questions found</h3>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 18 }}>
            Try clearing your search query, switching topics, or resetting difficulty and progress filters.
          </p>
          <button type="button" className="btn-primary-gradient" onClick={resetFilters}>
            Reset all filters
          </button>
        </div>
      )}

      {/* Numbered Pagination Controls */}
      {!loading && !error && totalPages > 1 && (
        <nav className="pagination-controls" aria-label="Practice Library pagination">
          <button
            type="button"
            className="pagination-btn"
            disabled={currentSafePage <= 1}
            onClick={() => handlePageChange(currentSafePage - 1)}
          >
            ← Previous
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentSafePage) <= 2)
            .map((p, idx, arr) => {
              const prev = arr[idx - 1];
              const showEllipsis = prev && p - prev > 1;
              return (
                <React.Fragment key={p}>
                  {showEllipsis && <span style={{ color: "var(--text-muted)", padding: "0 4px" }}>…</span>}
                  <button
                    type="button"
                    className={`pagination-page-btn ${currentSafePage === p ? "active" : ""}`}
                    onClick={() => handlePageChange(p)}
                    aria-current={currentSafePage === p ? "page" : undefined}
                    aria-label={`Page ${p}`}
                  >
                    {p}
                  </button>
                </React.Fragment>
              );
            })}

          <button
            type="button"
            className="pagination-btn"
            disabled={currentSafePage >= totalPages}
            onClick={() => handlePageChange(currentSafePage + 1)}
          >
            Next →
          </button>
        </nav>
      )}

      {/* Submission Modal for External / Curated Problems */}
      {activeModalQuestion && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Submit solution for ${activeModalQuestion.name}`}
        >
          <div className="modal-dialog-card wide">
            <div className="modal-header-row">
              <div>
                <span className="badge-tag-purple">📝 PRACTICE PROBLEM SUBMISSION</span>
                <h3 style={{ marginTop: 4 }}>{activeModalQuestion.name}</h3>
                <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 2 }}>
                  {activeModalQuestion.platform} · {activeModalQuestion.primaryTopic} · {activeModalQuestion.difficulty}
                </p>
              </div>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => {
                  setActiveModalQuestion(null);
                  setSubmitSuccessMsg("");
                }}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {submitSuccessMsg ? (
              <div style={{ padding: "24px", textAlign: "center" }}>
                <div style={{ fontSize: "38px", marginBottom: "12px" }}>🎉</div>
                <h3 style={{ color: "#10b981", fontSize: "19px", fontWeight: 700, marginBottom: "8px" }}>
                  Solution Recorded!
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "13.5px", marginBottom: "20px" }}>
                  {submitSuccessMsg}
                </p>
                <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                  <Link to="/submissions" className="btn-primary-gradient" style={{ textDecoration: "none" }}>
                    View in Submissions →
                  </Link>
                  <button
                    type="button"
                    className="btn-secondary-dark"
                    onClick={() => {
                      setActiveModalQuestion(null);
                      setSubmitSuccessMsg("");
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmSubmit} className="custom-form">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                    Language:
                    <select
                      value={solutionLanguage}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="filter-search-input"
                      style={{ minWidth: 140 }}
                    >
                      <option>JavaScript</option>
                      <option>Python</option>
                      <option>Java</option>
                      <option>C++</option>
                    </select>
                  </label>
                  {activeModalQuestion.url && (
                    <a
                      href={activeModalQuestion.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "var(--cyan)", fontSize: 12.5 }}
                    >
                      Read Full Problem Statement ↗
                    </a>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="library-solution-code" style={{ fontSize: 12.5, fontWeight: 600 }}>
                    Your Solution Code *
                  </label>
                  <textarea
                    id="library-solution-code"
                    required
                    rows={10}
                    spellCheck={false}
                    value={solutionCode}
                    onChange={(e) => setSolutionCode(e.target.value)}
                    style={{
                      width: "100%",
                      fontFamily: "var(--font-mono)",
                      fontSize: 13,
                      background: "#0a0e1a",
                      color: "#a5b4fc",
                      padding: 14,
                      borderRadius: 8,
                      border: "1px solid var(--border-main)",
                      outline: "none",
                      lineHeight: 1.6
                    }}
                  />
                </div>

                <div className="form-field-group">
                  <label htmlFor="library-solution-notes" style={{ fontSize: 12.5, fontWeight: 600 }}>
                    Approach / Complexity Notes (Optional)
                  </label>
                  <input
                    id="library-solution-notes"
                    type="text"
                    className="custom-input"
                    value={solutionNotes}
                    onChange={(e) => setSolutionNotes(e.target.value)}
                    placeholder="e.g. Hash map approach in O(N) time and O(N) space"
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secondary-dark"
                    onClick={() => setActiveModalQuestion(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary-gradient">
                    Submit Solution ✓
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="toast-popup" role="status">
          ✓ {toastMessage}
        </div>
      )}
    </section>
  );
}
