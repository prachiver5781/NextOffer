import React from "react";

const PreparationProgressCard = React.memo(function PreparationProgressCard({
  preparationProgress,
  onNavigate
}) {
  const { score = 0, breakdown = [], suggestions = [] } = preparationProgress || {};

  return (
    <div className="dashboard-panel-card" style={{ marginBottom: 20 }}>
      <div className="panel-header-row" style={{ flexWrap: "wrap", gap: 12 }}>
        <div className="panel-title-group">
          <h3>🧭 Placement Preparation Progress</h3>
          <p>
            Rule-based preparation indicator calculated from your practice, roadmap, mock interviews, consistency, and profile/resume. Not a guaranteed placement probability or hiring prediction.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
          <strong
            data-testid="preparation-progress-score"
            style={{ fontSize: 28, fontWeight: 800, color: score >= 75 ? "#10b981" : "var(--cyan)" }}
          >
            {score}
          </strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/ 100</span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Placement preparation progress"
        className="progress-bar-track"
        style={{ height: 10, margin: "12px 0 16px" }}
      >
        <div className="progress-bar-fill" style={{ width: `${score}%` }} />
      </div>

      <div className="prep-breakdown-grid">
        {breakdown.map((item) => (
          <div key={item.id} className="prep-breakdown-item">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700, color: "var(--text-main)" }}>
              <span>{item.label}</span>
              <span style={{ color: "var(--cyan)" }}>
                {item.score}/{item.weight}
              </span>
            </div>
            <div className="progress-bar-track" style={{ height: 6, margin: "6px 0" }}>
              <div
                className="progress-bar-fill"
                style={{ width: `${Math.round((item.score / Math.max(1, item.weight)) * 100)}%` }}
              />
            </div>
            <small style={{ fontSize: 11, color: "var(--text-muted)" }}>{item.detail}</small>
          </div>
        ))}
      </div>

      {suggestions.length > 0 && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border-main)" }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 8 }}>
            Actionable Next Steps
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, color: "var(--text-main)" }}>
            {suggestions.slice(0, 3).map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          {onNavigate && (
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              <button type="button" className="view-code-btn" onClick={() => onNavigate("/topics")}>
                Practice Library →
              </button>
              <button type="button" className="view-code-btn" onClick={() => onNavigate("/roadmap")}>
                Career Roadmap →
              </button>
              <button type="button" className="view-code-btn" onClick={() => onNavigate("/mock-interview")}>
                Mock Interview →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default PreparationProgressCard;
