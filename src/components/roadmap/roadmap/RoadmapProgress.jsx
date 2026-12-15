import React from "react";
import { Link } from "react-router-dom";

const RoadmapProgress = React.memo(function RoadmapProgress({
  stats,
  suggestions = [],
  onContinueLearning,
  onResetRequest
}) {
  const pct = stats?.topicPercent || 0;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <section className="roadmap-progress-card roadmap-tracker-compact">
      <div className="roadmap-tracker-header">
        <div className="roadmap-tracker-ring-row">
          <div className="roadmap-circular-ring" aria-hidden="true">
            <svg width="68" height="68" viewBox="0 0 68 68">
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                stroke="var(--border-main)"
                strokeWidth="6"
              />
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                stroke={pct >= 80 ? "#10b981" : "#6366f1"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 34 34)"
              />
            </svg>
            <strong className="roadmap-circular-value">{pct}%</strong>
          </div>

          <div>
            <p className="career-eyebrow" style={{ marginBottom: 2 }}>YOUR PROGRESS</p>
            <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>Learning Progress Tracker</h2>
            <p style={{ margin: "0 0 2px", fontSize: 12.5, color: "var(--text-muted)" }}>
              {stats.completedCount} completed · {stats.inProgressCount} in progress · {stats.remainingCount} remaining
            </p>
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--cyan)", fontWeight: 600 }}>
              Current Stage: {stats.currentStage}
            </p>
          </div>
        </div>

        <div className="roadmap-tracker-actions">
          {stats.nextTopic && onContinueLearning && (
            <button
              type="button"
              className="btn-primary-gradient"
              onClick={() => onContinueLearning(stats.nextTopic)}
            >
              Continue Learning →
            </button>
          )}
          {onResetRequest && (
            <button
              type="button"
              className="view-code-btn"
              style={{ color: "#f87171", fontSize: 12 }}
              onClick={onResetRequest}
            >
              Reset Roadmap
            </button>
          )}
        </div>
      </div>

      {/* Compact Metrics Strip */}
      <div className="roadmap-tracker-metrics">
        <div className="roadmap-metric-chip">
          <span className="metric-label">Completed</span>
          <strong className="metric-val success">{stats.completedCount}</strong>
        </div>
        <div className="roadmap-metric-chip">
          <span className="metric-label">In Progress</span>
          <strong className="metric-val info">{stats.inProgressCount}</strong>
        </div>
        <div className="roadmap-metric-chip">
          <span className="metric-label">Remaining</span>
          <strong className="metric-val">{stats.remainingCount}</strong>
        </div>
        <div className="roadmap-metric-chip wide">
          <span className="metric-label">Recommended Next Topic</span>
          <strong className="metric-val-text">
            {stats.nextTopic ? stats.nextTopic.name : "All topics completed ✓"}
          </strong>
        </div>
      </div>

      <div
        className="roadmap-progress-track"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Roadmap topic completion"
      >
        <span style={{ width: `${pct}%` }} />
      </div>

      {suggestions.length > 0 && (
        <div className="roadmap-suggestions-compact">
          <span className="suggestions-label">Personalized Focus:</span>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3, fontSize: 12.5 }}>
            {suggestions.slice(0, 3).map((sug) => (
              <li key={sug.id}>
                {sug.text}{" "}
                {sug.target && (
                  <Link to={sug.target} style={{ color: "var(--cyan)", fontWeight: 600 }}>
                    Open →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
});

export default RoadmapProgress;
