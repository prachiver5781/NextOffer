import React from "react";
import { Link } from "react-router-dom";
import AnswerReview from "./AnswerReview";

const InterviewReport = React.memo(function InterviewReport({
  report,
  learned = [],
  bookmarked = [],
  onToggleLearned,
  onToggleBookmark,
  onRetry,
  onBackHome
}) {
  if (!report) return null;

  return (
    <div>
      <div className="mi-report-header">
        <div>
          <span className="badge-tag-purple">
            {report.assessmentType === "Objective"
              ? "OBJECTIVE ASSESSMENT"
              : report.assessmentType === "Mixed"
              ? "MIXED ASSESSMENT"
              : "SELF-ASSESSED PRACTICE"}
          </span>
          <h1 style={{ fontSize: 24, margin: "8px 0 4px" }}>
            Mock Interview Report ({report.category})
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: 13.5, margin: 0 }}>
            Difficulty: {report.difficulty} · Compare your responses against reference answers and revise weak topics.
          </p>
        </div>

        <div className="mi-score-circle">
          <strong>
            {report.objectiveScore !== null
              ? `${report.objectiveScore}%`
              : `${report.completionPercentage}%`}
          </strong>
          <span>{report.objectiveScore !== null ? "OBJECTIVE SCORE" : "COMPLETION"}</span>
        </div>
      </div>

      <section className="mi-performance-grid">
        <div>
          <strong>{report.attemptedCount} / {report.totalQuestions}</strong>
          <span>Questions Attempted</span>
        </div>
        <div>
          <strong style={{ color: report.skippedCount > 0 ? "#fbbf24" : "#34d399" }}>
            {report.skippedCount}
          </strong>
          <span>Skipped</span>
        </div>
        <div>
          <strong>
            {Math.floor(report.durationSeconds / 60)}m {report.durationSeconds % 60}s
          </strong>
          <span>Time Taken</span>
        </div>
        <div>
          <strong style={{ color: "#38bdf8" }}>
            {report.objectiveScore !== null
              ? `${report.objectiveCorrect}/${report.objectiveTotal} correct`
              : `${report.totalWords || 0} words`}
          </strong>
          <span>{report.objectiveScore !== null ? "Objective Score" : "Self-Assessed"}</span>
        </div>
      </section>

      {report.weakTopics?.length > 0 && (
        <div className="dashboard-panel-card" style={{ margin: "18px 0" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15.5 }}>
            🎯 Topics Recommended for Revision
          </h3>
          <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--text-muted)" }}>
            {report.assessmentType === "Self-Assessed"
              ? "Flagged from skipped/incomplete responses (self-assessed):"
              : "Flagged from missed objective questions or skipped responses:"}{" "}
            <strong>{report.weakTopics.join(", ")}</strong>
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/roadmap" className="view-code-btn" style={{ textDecoration: "none" }}>
              Review in Career Roadmap →
            </Link>
            <Link to="/topics" className="view-code-btn" style={{ textDecoration: "none" }}>
              Practice Coding Questions →
            </Link>
          </div>
        </div>
      )}

      {report.suggestions?.length > 0 && (
        <div className="dashboard-panel-card" style={{ marginBottom: 18 }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Improvement Suggestions</h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--text-muted)" }}>
            {report.suggestions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mi-results-actions" style={{ marginBottom: 24 }}>
        <button type="button" className="mi-secondary" onClick={onBackHome}>
          ← Back to Interview Home
        </button>
        <button type="button" className="mi-primary" onClick={onRetry}>
          🔄 Retry Interview
        </button>
      </div>

      <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>
        📝 Question-by-Question Review
      </h3>

      <AnswerReview
        results={report.results}
        learned={learned}
        bookmarked={bookmarked}
        onToggleLearned={onToggleLearned}
        onToggleBookmark={onToggleBookmark}
      />
    </div>
  );
});

export default InterviewReport;
