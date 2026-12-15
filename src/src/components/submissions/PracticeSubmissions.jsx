import React, { Suspense, useState, useMemo, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  calculatePracticeAnalytics,
  normalizeSubmissionStatus,
  isAcceptedSubmissionStatus
} from "../../utils/practiceUtils";
import SubmissionFilters from "./SubmissionFilters";

const SubmissionDetails = React.lazy(() => import("./SubmissionDetails"));
const CODING_HISTORY_PAGE_SIZE = 8;

const PracticeSubmissionRow = React.memo(function PracticeSubmissionRow({
  sub,
  onSelect,
  onRetry
}) {
  const statusLabel = normalizeSubmissionStatus(sub.status);
  const accepted = isAcceptedSubmissionStatus(sub.status);

  return (
    <tr>
      <td>
        <strong>{sub.questionTitle}</strong>
        {sub.difficulty && (
          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {sub.difficulty}
          </div>
        )}
      </td>
      <td>
        <span className="tag-pill">{sub.topicTitle || "DSA"}</span>
      </td>
      <td>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "12.5px", color: "var(--cyan)" }}>
          {sub.language || "JavaScript"}
        </span>
      </td>
      <td style={{ color: "var(--text-muted)", fontSize: "13px" }}>
        {sub.submittedAt && !Number.isNaN(Date.parse(sub.submittedAt))
          ? new Date(sub.submittedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
          : sub.submittedAt || "—"}
      </td>
      <td>
        <span className={accepted ? "status-badge-accepted" : "tag-pill"}>
          {statusLabel}
        </span>
        {typeof sub.passedCases === "number" && typeof sub.totalCases === "number" && (
          <span className="tag-pill" style={{ marginLeft: 6, fontSize: 11 }}>
            {sub.passedCases}/{sub.totalCases} cases
          </span>
        )}
      </td>
      <td>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" className="view-code-btn" onClick={() => onSelect(sub)}>
            View Code
          </button>
          <button type="button" className="view-code-btn" onClick={() => onRetry(sub)}>
            Retry
          </button>
        </div>
      </td>
    </tr>
  );
});

export default function PracticeSubmissions({ submissions = [] }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const analytics = useMemo(() => calculatePracticeAnalytics(submissions), [submissions]);

  const statusOptions = useMemo(() => {
    const set = new Set(["All", "Accepted", "Wrong Answer", "Compilation Error", "Runtime Error", "Time Limit Exceeded"]);
    submissions.forEach((s) => set.add(normalizeSubmissionStatus(s.status)));
    return Array.from(set);
  }, [submissions]);

  const languageOptions = useMemo(() => {
    const set = new Set(["All", "JavaScript", "Python", "Java", "C++"]);
    submissions.forEach((s) => {
      if (s.language) set.add(s.language);
    });
    return Array.from(set);
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = submissions.filter((s) => {
      if (q && !(s.questionTitle || "").toLowerCase().includes(q)) return false;
      if (statusFilter !== "All" && normalizeSubmissionStatus(s.status) !== statusFilter) return false;
      if (languageFilter !== "All" && (s.language || "JavaScript") !== languageFilter) return false;
      if (difficultyFilter !== "All" && (s.difficulty || "Medium") !== difficultyFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const timeA = Date.parse(a.submittedAt || 0) || 0;
      const timeB = Date.parse(b.submittedAt || 0) || 0;
      return sortBy === "oldest" ? timeA - timeB : timeB - timeA;
    });
  }, [submissions, searchQuery, statusFilter, languageFilter, difficultyFilter, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, languageFilter, difficultyFilter, sortBy, submissions.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / CODING_HISTORY_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSubmissions = useMemo(() => {
    const start = (safePage - 1) * CODING_HISTORY_PAGE_SIZE;
    return filtered.slice(start, start + CODING_HISTORY_PAGE_SIZE);
  }, [filtered, safePage]);

  const previousAttempts = useMemo(() => {
    if (!selectedSubmission) return [];
    return submissions.filter(
      (s) =>
        (selectedSubmission.questionId && s.questionId === selectedSubmission.questionId) ||
        s.questionTitle === selectedSubmission.questionTitle
    );
  }, [submissions, selectedSubmission]);

  const handleRetry = useCallback(
    (sub) => {
      if (sub.topicId && !sub.topicId.startsWith("topic-") && !sub.topicId.startsWith("codeforces-")) {
        navigate(`/topics/${sub.topicId}?question=${encodeURIComponent(sub.questionId || "")}`);
      } else {
        navigate("/topics");
      }
    },
    [navigate]
  );

  return (
    <div>
      {/* Practice Analytics Summary */}
      <div className="dashboard-stats-grid" style={{ marginBottom: 16 }}>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Total Submissions</span>
          <strong className="dashboard-stat-value">{analytics.totalSubmissions}</strong>
          <span className="dashboard-stat-hint">All recorded attempts</span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Accepted Submissions</span>
          <strong className="dashboard-stat-value" style={{ color: "#10b981" }}>
            {analytics.acceptedSubmissions}
          </strong>
          <span className="dashboard-stat-hint">Total passing runs</span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Distinct Questions Solved</span>
          <strong className="dashboard-stat-value" style={{ color: "var(--cyan)" }}>
            {analytics.distinctSolved}
          </strong>
          <span className="dashboard-stat-hint">Unique problems solved</span>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Practice Accuracy</span>
          <strong className="dashboard-stat-value">{analytics.accuracy}%</strong>
          <span className="dashboard-stat-hint">
            {analytics.weakTopics.length > 0
              ? `Weak topic: ${analytics.weakTopics[0].topic}`
              : "Keep practicing"}
          </span>
        </div>
      </div>

      <SubmissionFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search practice submissions by title..."
        filters={[
          {
            id: "practice-status-filter",
            label: "Filter by submission status",
            allLabel: "All Statuses",
            value: statusFilter,
            onChange: setStatusFilter,
            options: statusOptions
          },
          {
            id: "practice-lang-filter",
            label: "Filter by language",
            allLabel: "All Languages",
            value: languageFilter,
            onChange: setLanguageFilter,
            options: languageOptions
          },
          {
            id: "practice-diff-filter",
            label: "Filter by difficulty",
            allLabel: "All Difficulties",
            value: difficultyFilter,
            onChange: setDifficultyFilter,
            options: ["All", "Easy", "Medium", "Hard"]
          }
        ]}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      <div className="submissions-table-card">
        {filtered.length === 0 ? (
          <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--text-muted)" }}>
            <h3>No practice submissions found</h3>
            <p style={{ marginTop: "8px", fontSize: "13.5px" }}>
              Solve problems in the Practice Library or Coding Workspace to log your solutions here.
            </p>
            <Link to="/topics" className="btn-primary-gradient" style={{ marginTop: "16px", display: "inline-flex" }}>
              Browse Practice Library →
            </Link>
          </div>
        ) : (
          <table className="submissions-table">
            <thead>
              <tr>
                <th>Problem</th>
                <th>Topic</th>
                <th>Language</th>
                <th>Submitted At</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSubmissions.map((sub) => (
                <PracticeSubmissionRow
                  key={sub.id}
                  sub={sub}
                  onSelect={setSelectedSubmission}
                  onRetry={handleRetry}
                />
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <nav className="pagination-controls" style={{ padding: "14px 16px" }} aria-label="Coding history pagination">
            <button
              type="button"
              className="pagination-btn"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              ← Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                className={`pagination-page-btn ${safePage === pageNum ? "active" : ""}`}
                onClick={() => setCurrentPage(pageNum)}
                aria-current={safePage === pageNum ? "page" : undefined}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              className="pagination-btn"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next →
            </button>
          </nav>
        )}
      </div>

      <Suspense fallback={null}>
        <SubmissionDetails
          submission={selectedSubmission}
          previousAttempts={previousAttempts}
          onRetry={handleRetry}
          onClose={() => setSelectedSubmission(null)}
        />
      </Suspense>
    </div>
  );
}
