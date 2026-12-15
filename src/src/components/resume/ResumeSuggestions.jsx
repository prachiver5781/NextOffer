import React from "react";

const ResumeSuggestions = React.memo(function ResumeSuggestions({ suggestions = [] }) {
  return (
    <div className="dashboard-panel-card resume-suggestions-card">
      <div className="resume-suggestions-header">
        <div>
          <h4 style={{ fontSize: "15.5px", fontWeight: 700, margin: "0 0 3px", color: "var(--text-main)" }}>
            Resume Improvement Suggestions
          </h4>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0, lineHeight: 1.45 }}>
            Actionable rule-based suggestions generated directly from your resume content.
          </p>
        </div>
        <span className="resume-suggestions-badge">
          {suggestions.length === 0 ? "All clear" : `${suggestions.length} tips`}
        </span>
      </div>

      {suggestions.length === 0 ? (
        <div className="resume-section-item done" style={{ marginTop: 10 }}>
          <span className="resume-section-icon" aria-hidden="true">✓</span>
          <span>Your resume covers all core sections with clear details.</span>
        </div>
      ) : (
        <ul className="resume-suggestions-list">
          {suggestions.map((item) => (
            <li key={item.id} className={`suggestion-item priority-${item.priority}`}>
              <span className="suggestion-dot" aria-hidden="true" />
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default ResumeSuggestions;
