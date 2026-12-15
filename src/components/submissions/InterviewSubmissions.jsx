import React, { Suspense, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  calculateInterviewAnalytics,
  filterAndSortInterviews
} from "../../utils/interviewUtils";
import SubmissionFilters from "./SubmissionFilters";

const AnswerReview = React.lazy(() => import("../interview/AnswerReview"));

const InterviewAttemptCard = React.memo(function InterviewAttemptCard({
  attempt,
  onReview,
  onDelete,
  onRetry
}) {
  const count = Array.isArray(attempt.questions) ? attempt.questions.length : 0;
  const answered =
    attempt.answeredCount ??
    (Array.isArray(attempt.questions)
      ? attempt.questions.filter((q) => q.userAnswer?.trim()).length
      : 0);

  return (
    <article className="mock-attempt-card">
      <div className="mock-attempt-card-top">
        <span className="mock-attempt-tag">
          {attempt.assessmentType || "Mock Interview"}
        </span>
        <span>
          {attempt.completedAt
            ? new Date(attempt.completedAt).toLocaleDateString()
            : attempt.date || "Completed"}
        </span>
      </div>

      <h3>{attempt.category || "Mixed Interview"}</h3>

      <div className="mock-attempt-stats">
        <span>{count} questions</span>
        <span>{answered} attempted</span>
        <span>
          {typeof attempt.objectiveScore === "number"
            ? `Score: ${attempt.objectiveScore}%`
            : `${attempt.completionPercentage ?? 0}% completed`}
        </span>
        <span>
          {typeof attempt.durationSeconds === "number"
            ? `${Math.floor(attempt.durationSeconds / 60)}m ${attempt.durationSeconds % 60}s`
            : "—"}
        </span>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button type="button" className="view-code-btn" onClick={() => onReview(attempt)}>
          View Report &amp; Answers
        </button>
        <button type="button" className="view-code-btn" onClick={onRetry}>
          ↻ Retry
        </button>
        <button
          type="button"
          className="mock-attempt-delete"
          onClick={() => onDelete(attempt.id)}
        >
          Delete
        </button>
      </div>
    </article>
  );
});

export default function InterviewSubmissions({
  attempts = [],
  onDeleteAttempt,
  onClearAll
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedMock, setSelectedMock] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const analytics = useMemo(() => calculateInterviewAnalytics(attempts), [attempts]);

  const categoryOptions = useMemo(() => {
    const set = new Set(["All"]);
    attempts.forEach((a) => set.add(a.category || "Mixed"));
    return Array.from(set);
  }, [attempts]);

  const filtered = useMemo(
    () =>
      filterAndSortInterviews(attempts, {
        search: searchQuery,
        category: categoryFilter,
        difficulty: difficultyFilter,
        sortBy
      }),
    [attempts, searchQuery, categoryFilter, difficultyFilter, sortBy]
  );

  const handleRetry = useCallback(() => {
    navigate("/mock-interview");
  }, [navigate]);

  return (
    <div>
      {/* Interview Analytics Summary */}
      <div className="dashboard-stats-grid" style={{ marginBottom: 16 }}>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Total Interviews</span>
          <strong className="dashboard-stat-value">{analytics.totalInterviews}</strong>
          <span className="dashboard-stat-hint">Completed simulations</span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Avg Objective Score</span>
          <strong className="dashboard-stat-value" style={{ color: "var(--cyan)" }}>
            {analytics.averageObjectiveScore !== null
              ? `${analytics.averageObjectiveScore}%`
              : "N/A"}
          </strong>
          <span className="dashboard-stat-hint">
            {analytics.objectiveEvaluatedCount > 0
              ? `Across ${analytics.objectiveEvaluatedCount} objective session(s)`
              : "Self-assessed sessions only"}
          </span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Best Objective Score</span>
          <strong className="dashboard-stat-value" style={{ color: "#10b981" }}>
            {analytics.bestObjectiveScore !== null
              ? `${analytics.bestObjectiveScore}%`
              : "N/A"}
          </strong>
          <span className="dashboard-stat-hint">Highest auto-scored session</span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Topics to Revise</span>
          <strong className="dashboard-stat-value" style={{ fontSize: 16 }}>
            {analytics.revisionTopics.length > 0
              ? analytics.revisionTopics.slice(0, 2).join(", ")
              : "None flagged"}
          </strong>
          <span className="dashboard-stat-hint">From missed/skipped questions</span>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Showing {filtered.length} of {attempts.length} interview attempts
        </span>
        {attempts.length > 0 && onClearAll && (
          <button
            type="button"
            className="submission-clear-button"
            onClick={() => setShowClearConfirm(true)}
          >
            Clear interview history
          </button>
        )}
      </div>

      <SubmissionFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search interview history by category..."
        filters={[
          {
            id: "interview-category-filter",
            label: "Filter by interview category",
            allLabel: "All Categories",
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: categoryOptions
          },
          {
            id: "interview-diff-filter",
            label: "Filter by interview difficulty",
            allLabel: "All Difficulties",
            value: difficultyFilter,
            onChange: setDifficultyFilter,
            options: ["All", "Easy", "Medium", "Hard"]
          }
        ]}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      {filtered.length === 0 ? (
        <div className="mock-submission-empty">
          No mock interview attempts match your filter. Complete a mock interview to see it here.
        </div>
      ) : (
        <div className="mock-attempt-grid">
          {filtered.map((attempt) => (
            <InterviewAttemptCard
              key={attempt.id}
              attempt={attempt}
              onReview={setSelectedMock}
              onDelete={onDeleteAttempt}
              onRetry={handleRetry}
            />
          ))}
        </div>
      )}

      {selectedMock && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Mock interview review">
          <div className="modal-dialog-card wide">
            <div className="modal-header-row">
              <div>
                <span className="badge-tag-purple">{selectedMock.category || "Mock Interview"}</span>
                <h3>Interview Report &amp; Answer Review</h3>
              </div>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setSelectedMock(null)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <p style={{ color: "var(--text-muted)", marginBottom: 14, fontSize: 13 }}>
              Assessment: <strong>{selectedMock.assessmentType || "Self-Assessed"}</strong> · Completed:{" "}
              {selectedMock.completedAt
                ? new Date(selectedMock.completedAt).toLocaleString()
                : selectedMock.date || "—"}
              {typeof selectedMock.objectiveScore === "number" && (
                <> · Objective Score: <strong>{selectedMock.objectiveScore}%</strong></>
              )}
            </p>

            <Suspense fallback={<p>Loading answer review...</p>}>
              <AnswerReview results={selectedMock.questions || []} />
            </Suspense>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button type="button" className="btn-secondary-dark" onClick={handleRetry}>
                ↻ Retry Interview
              </button>
              <button type="button" className="btn-primary-gradient" onClick={() => setSelectedMock(null)}>
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearConfirm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Clear interview history">
          <div className="modal-dialog-card">
            <h3>Clear mock interview history?</h3>
            <p>This removes saved mock interview attempts for your account from this browser.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
              <button type="button" className="view-code-btn" onClick={() => setShowClearConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="submission-clear-button"
                onClick={() => {
                  onClearAll();
                  setShowClearConfirm(false);
                }}
              >
                Clear history
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
