import React from "react";

const ResumeScore = React.memo(function ResumeScore({ scoreData }) {
  const { score = 0, completedSections = [], missingSections = [] } = scoreData || {
    score: 0,
    completedSections: [],
    missingSections: []
  };

  const totalCore = Math.max(1, completedSections.length + missingSections.length);
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const ringStroke = score >= 85 ? "#10b981" : score >= 60 ? "#6366f1" : "#f59e0b";

  return (
    <div className="dashboard-panel-card resume-score-card">
      <div className="resume-score-header">
        <div className="resume-ring-group">
          <div className="resume-circular-ring" aria-hidden="true">
            <svg width="60" height="60" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="var(--border-main)"
                strokeWidth="5"
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={ringStroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 30 30)"
              />
            </svg>
            <strong data-testid="resume-completeness-score" className="resume-circular-val">
              {score}
            </strong>
          </div>

          <div>
            <h3 style={{ fontSize: "15.5px", fontWeight: 700, margin: "0 0 3px", color: "var(--text-main)" }}>
              Resume Completeness Score
            </h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: 1.45 }}>
              {completedSections.length} of {totalCore} sections completed · Not an ATS prediction or hiring score.
            </p>
          </div>
        </div>

        <span className="resume-score-fraction">{score} / 100</span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Resume completeness score"
        className="resume-score-bar-track"
      >
        <div
          className="resume-score-bar-fill"
          style={{ width: `${score}%`, background: ringStroke }}
        />
      </div>

      <div className="resume-score-lists">
        <div className="resume-section-column">
          <span className="resume-column-heading done">
            Completed Sections ({completedSections.length})
          </span>
          {completedSections.length === 0 ? (
            <p className="resume-empty-col-note">No sections completed yet.</p>
          ) : (
            <ul className="resume-section-list">
              {completedSections.map((sec) => (
                <li key={sec} className="resume-section-item done">
                  <span className="resume-section-icon" aria-hidden="true">✓</span>
                  <span>{sec}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="resume-section-column">
          <span className="resume-column-heading missing">
            Missing Sections ({missingSections.length})
          </span>
          {missingSections.length === 0 ? (
            <p className="resume-empty-col-note complete">All core resume sections filled ✓</p>
          ) : (
            <ul className="resume-section-list">
              {missingSections.map((sec) => (
                <li key={sec} className="resume-section-item missing">
                  <span className="resume-section-icon" aria-hidden="true">○</span>
                  <span>{sec}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
});

export default ResumeScore;
