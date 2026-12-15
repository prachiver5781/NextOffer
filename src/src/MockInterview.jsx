import React, { Suspense, useEffect, useMemo, useRef, useState, useCallback, useContext } from "react";
import "./styles/MockInterview.css";
import { saveSubmission } from "./submissionUtils";
import mockInterviewDB from "../mockInterviewDB.json";
import { AuthContext } from "./context/AuthContext";
import InterviewSetup from "./components/interview/InterviewSetup";
import InterviewTimer from "./components/interview/InterviewTimer";
import InterviewProgress from "./components/interview/InterviewProgress";
import InterviewQuestion from "./components/interview/InterviewQuestion";
import {
  INTERVIEW_CATEGORIES,
  buildCombinedQuestionBank,
  buildInterviewQuestionSet,
  evaluateInterviewSubmission,
  loadUserInterviewPrefs,
  saveUserInterviewPrefs
} from "./utils/interviewUtils";

const InterviewReport = React.lazy(() => import("./components/interview/InterviewReport"));

const QUESTIONS_PER_PAGE = 8;

export default function MockInterview({ currentUser: propsUser }) {
  const auth = useContext(AuthContext);
  const currentUser = propsUser || auth?.currentUser || null;
  const userKey = currentUser?.id || currentUser?.email || "guest";

  const [questions, setQuestions] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showAnswers, setShowAnswers] = useState({});
  const [learned, setLearned] = useState(() => loadUserInterviewPrefs(currentUser, "learned", []));
  const [bookmarked, setBookmarked] = useState(() => loadUserInterviewPrefs(currentUser, "bookmarked", []));
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("library");

  // Setup state
  const [interviewCategory, setInterviewCategory] = useState("Mixed");
  const [interviewDifficulty, setInterviewDifficulty] = useState("All");
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(10);

  // Session state
  const [interviewQuestions, setInterviewQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [finished, setFinished] = useState(false);
  const [report, setReport] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const submissionSavedRef = useRef(false);
  const elapsedSecondsRef = useRef(0);

  useEffect(() => {
    setLearned(loadUserInterviewPrefs(currentUser, "learned", []));
    setBookmarked(loadUserInterviewPrefs(currentUser, "bookmarked", []));
  }, [userKey]);

  useEffect(() => {
    try {
      const raw = Array.isArray(mockInterviewDB)
        ? mockInterviewDB
        : mockInterviewDB?.questions || [];
      const combined = buildCombinedQuestionBank(raw);
      setQuestions(combined);
      if (combined.length === 0) {
        setError("No interview questions were found in the local question bank.");
      }
    } catch {
      setError("Unable to load the local interview question bank.");
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleLearned = useCallback(
    (id) => {
      setLearned((prev) => {
        const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
        saveUserInterviewPrefs(currentUser, "learned", updated);
        return updated;
      });
    },
    [currentUser]
  );

  const toggleBookmark = useCallback(
    (id) => {
      setBookmarked((prev) => {
        const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
        saveUserInterviewPrefs(currentUser, "bookmarked", updated);
        return updated;
      });
    },
    [currentUser]
  );

  const startInterview = useCallback(() => {
    const selected = buildInterviewQuestionSet(questions, {
      category: interviewCategory,
      difficulty: interviewDifficulty,
      count: questionCount
    });
    if (selected.length === 0) {
      setError("No questions are available for this configuration.");
      return;
    }

    setInterviewQuestions(selected);
    setCurrentIndex(0);
    setUserAnswers({});
    setFinished(false);
    setReport(null);
    setShowConfirmModal(false);
    submissionSavedRef.current = false;
    elapsedSecondsRef.current = 0;
    setMode("interview");
  }, [questions, interviewCategory, interviewDifficulty, questionCount]);

  const executeSubmitInterview = useCallback(() => {
    if (submissionSavedRef.current) return;
    submissionSavedRef.current = true;

    const evaluation = evaluateInterviewSubmission(
      interviewQuestions,
      userAnswers,
      {},
      elapsedSecondsRef.current,
      {
        category: interviewCategory,
        difficulty: interviewDifficulty
      }
    );

    const completedAt = new Date().toISOString();
    saveSubmission(
      {
        recordType: "interview",
        source: "Mock Interview",
        title: `Mock Interview (${evaluation.category})`,
        category: evaluation.category,
        difficulty: evaluation.difficulty,
        assessmentType: evaluation.assessmentType,
        questionCount: evaluation.totalQuestions,
        answeredCount: evaluation.attemptedCount,
        unansweredCount: evaluation.skippedCount,
        completionPercentage: evaluation.completionPercentage,
        objectiveScore: evaluation.objectiveScore,
        objectiveCorrect: evaluation.objectiveCorrect,
        objectiveTotal: evaluation.objectiveTotal,
        durationSeconds: evaluation.durationSeconds,
        weakTopics: evaluation.weakTopics,
        suggestions: evaluation.suggestions,
        completedAt,
        questions: evaluation.results
      },
      currentUser
    );

    setReport(evaluation);
    setFinished(true);
    setShowConfirmModal(false);
  }, [interviewQuestions, userAnswers, interviewCategory, interviewDifficulty, currentUser]);

  const handleElapsedChange = useCallback((elapsed) => {
    elapsedSecondsRef.current = elapsed;
  }, []);

  const currentQuestion = interviewQuestions[currentIndex];

  const handleAnswerChange = useCallback(
    (val) => {
      if (!currentQuestion) return;
      setUserAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: val
      }));
    },
    [currentQuestion]
  );

  const handleJumpTo = useCallback((idx) => {
    setCurrentIndex(idx);
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((idx) => Math.min(interviewQuestions.length - 1, idx + 1));
  }, [interviewQuestions.length]);

  const handlePromptFinish = useCallback(() => {
    setShowConfirmModal(true);
  }, []);

  const filteredQuestions = useMemo(() => {
    const searchText = search.toLowerCase();
    return questions.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesSearch =
        !searchText ||
        item.question.toLowerCase().includes(searchText) ||
        (item.answer || "").toLowerCase().includes(searchText);
      const matchesBookmark = !showBookmarkedOnly || bookmarked.includes(item.id);
      return matchesCategory && matchesSearch && matchesBookmark;
    });
  }, [questions, category, search, showBookmarkedOnly, bookmarked]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * QUESTIONS_PER_PAGE;
  const pageQuestions = filteredQuestions.slice(startIndex, startIndex + QUESTIONS_PER_PAGE);
  const progress = questions.length ? Math.round((learned.length / questions.length) * 100) : 0;

  if (loading) {
    return (
      <main className="mi-page">
        <p role="status">Loading interview questions...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mi-page">
        <div className="mi-error-card" role="alert">
          <h2>Questions could not be loaded</h2>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mi-page">
      {mode === "library" ? (
        <>
          <header className="mi-header">
            <p className="mi-eyebrow">NEXTOFFER / MOCK INTERVIEW</p>
            <h1>Interview Preparation &amp; Simulation</h1>
            <p className="mi-subtitle">
              Configure timed mixed mock interviews combining objective MCQs and descriptive questions, then review your answers.
            </p>
          </header>

          <InterviewSetup
            category={interviewCategory}
            difficulty={interviewDifficulty}
            questionCount={questionCount}
            durationMinutes={durationMinutes}
            onChangeCategory={setInterviewCategory}
            onChangeDifficulty={setInterviewDifficulty}
            onChangeCount={setQuestionCount}
            onChangeDuration={setDurationMinutes}
            onStart={startInterview}
          />

          <section className="mi-stats">
            <div className="mi-stat-card">
              <strong>{questions.length}</strong>
              <span>Total questions</span>
            </div>
            <div className="mi-stat-card">
              <strong>{learned.length}</strong>
              <span>Questions learned</span>
            </div>
            <div className="mi-stat-card">
              <strong>{progress}%</strong>
              <span>Learning progress</span>
            </div>
          </section>

          <section className="mi-library-heading">
            <div>
              <h2>Explore Question Bank</h2>
              <p>Search by topic or choose a category.</p>
            </div>
            <span className="mi-count">{filteredQuestions.length} questions</span>
          </section>

          <div className="mi-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search interview questions..."
              aria-label="Search interview questions"
            />
            {search && (
              <button type="button" onClick={() => { setSearch(""); setPage(1); }}>
                Clear
              </button>
            )}
          </div>

          <nav className="mi-category-tabs" aria-label="Filter interview questions by category">
            {["All", ...INTERVIEW_CATEGORIES.filter((c) => c !== "Mixed")].map((item) => (
              <button
                key={item}
                type="button"
                className={category === item ? "mi-tab mi-tab-active" : "mi-tab"}
                onClick={() => {
                  setCategory(item);
                  setPage(1);
                }}
              >
                {item}
              </button>
            ))}
          </nav>

          <label className="mi-bookmark-filter">
            <input
              type="checkbox"
              checked={showBookmarkedOnly}
              onChange={(event) => {
                setShowBookmarkedOnly(event.target.checked);
                setPage(1);
              }}
            />
            Show bookmarked questions only ({bookmarked.length})
          </label>

          <section className="mi-question-list">
            {pageQuestions.map((item, index) => (
              <article className="mi-question-card" key={item.id}>
                <div className="mi-card-top">
                  <span className="mi-category">
                    {item.category} · {item.difficulty || "Medium"} · {item.type === "objective" ? "MCQ" : "Descriptive"}
                  </span>
                  <span className="mi-question-number">Q{startIndex + index + 1}</span>
                </div>

                <h3>{item.question}</h3>

                {showAnswers[item.id] && (
                  <div className="mi-answer-box">
                    <p>{item.answer}</p>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  <button
                    type="button"
                    className="mi-text-button"
                    onClick={() =>
                      setShowAnswers((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                  >
                    {showAnswers[item.id] ? "Hide Answer" : "Show Answer"}
                  </button>
                  <button
                    type="button"
                    className="mi-text-button"
                    onClick={() => toggleLearned(item.id)}
                  >
                    {learned.includes(item.id) ? "✓ Learned" : "+ Mark learned"}
                  </button>
                  <button
                    type="button"
                    className="mi-text-button"
                    onClick={() => toggleBookmark(item.id)}
                  >
                    {bookmarked.includes(item.id) ? "★ Bookmarked" : "☆ Bookmark"}
                  </button>
                </div>
              </article>
            ))}
          </section>

          {totalPages > 1 && (
            <div className="pagination-controls" style={{ marginTop: 20 }}>
              <button
                type="button"
                className="pagination-btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Previous
              </button>
              <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="pagination-btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      ) : (
        <section>
          {finished && report ? (
            <Suspense fallback={<p role="status">Loading interview report...</p>}>
              <InterviewReport
                report={report}
                learned={learned}
                bookmarked={bookmarked}
                onToggleLearned={toggleLearned}
                onToggleBookmark={toggleBookmark}
                onRetry={startInterview}
                onBackHome={() => setMode("library")}
              />
            </Suspense>
          ) : currentQuestion ? (
            <>
              <InterviewProgress
                questions={interviewQuestions}
                currentIndex={currentIndex}
                answers={userAnswers}
                onJumpTo={handleJumpTo}
                onPromptFinish={handlePromptFinish}
              />

              <div className="mi-interview-panel">
                <div className="mi-interview-top">
                  <div>
                    <button
                      type="button"
                      className="mi-back-button"
                      onClick={() => setMode("library")}
                      style={{ marginBottom: 6 }}
                    >
                      ← Exit interview
                    </button>
                    <p className="mi-eyebrow" style={{ marginTop: 4 }}>
                      MOCK INTERVIEW IN PROGRESS · {currentQuestion.category}
                    </p>
                    <span style={{ fontSize: 13, color: "#c4b5fd" }}>
                      Question {currentIndex + 1} of {interviewQuestions.length}
                    </span>
                  </div>

                  <InterviewTimer
                    initialSeconds={durationMinutes * 60}
                    isRunning={mode === "interview" && !finished}
                    onElapsedChange={handleElapsedChange}
                    onTimeExpired={executeSubmitInterview}
                  />
                </div>

                <InterviewQuestion
                  question={currentQuestion}
                  currentIndex={currentIndex}
                  totalQuestions={interviewQuestions.length}
                  answerValue={userAnswers[currentQuestion.id]}
                  onChangeAnswer={handleAnswerChange}
                  onPrev={handlePrev}
                  onNext={handleNext}
                  onSkip={handleNext}
                  onFinish={handlePromptFinish}
                />
              </div>
            </>
          ) : (
            <p>No questions are available. Return to the library.</p>
          )}

          {showConfirmModal && (
            <div
              className="mi-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Confirm Mock Interview Submission"
            >
              <div className="mi-modal-card">
                <span className="badge-tag-purple">📋 INTERVIEW SUBMISSION</span>
                <h3>Finish &amp; Submit Mock Interview?</h3>
                <p style={{ color: "#a5a3c0", fontSize: 13.5, lineHeight: 1.5, margin: "4px 0 16px" }}>
                  {(() => {
                    const attempted = interviewQuestions.filter((q) => {
                      const val = userAnswers[q.id];
                      return q.type === "objective"
                        ? typeof val === "number" && val >= 0
                        : Boolean(val && String(val).trim());
                    }).length;
                    const unanswered = interviewQuestions.length - attempted;
                    return unanswered > 0
                      ? `You attempted ${attempted} of ${interviewQuestions.length} questions (${unanswered} skipped). Submit anyway?`
                      : `You attempted all ${interviewQuestions.length} questions. Ready to view your report?`;
                  })()}
                </p>

                <div className="mi-modal-actions">
                  <button
                    type="button"
                    className="mi-secondary"
                    onClick={() => setShowConfirmModal(false)}
                  >
                    ← Keep Editing
                  </button>
                  <button
                    type="button"
                    className="mi-submit-btn-primary"
                    onClick={executeSubmitInterview}
                  >
                    Confirm &amp; Finish ✓
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
