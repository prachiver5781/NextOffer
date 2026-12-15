import React from "react";

const RecommendedQuestions = React.memo(function RecommendedQuestions({
  recommendations = [],
  onSolveQuestion
}) {
  if (!recommendations || recommendations.length === 0) return null;

  return (
    <div className="dashboard-panel-card" style={{ marginBottom: 20 }}>
      <div className="panel-header-row" style={{ marginBottom: 12 }}>
        <div className="panel-title-group">
          <h3>✨ Personalized Question Recommendations</h3>
          <p>Rule-based recommendations derived from your practice accuracy, unsolved attempts, and preferences.</p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: 12
        }}
      >
        {recommendations.map(({ question, reason }) => (
          <div
            key={question.id}
            style={{
              background: "var(--bg-surface-elevated)",
              border: "1px solid var(--border-main)",
              borderRadius: 10,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 10
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
                <span className="tag-pill" style={{ fontSize: 10.5 }}>{question.primaryTopic}</span>
                <span className={`difficulty-badge-${(question.difficulty || "easy").toLowerCase()}`}>
                  {question.difficulty}
                </span>
              </div>
              <strong style={{ fontSize: 14, color: "var(--text-main)", display: "block", marginBottom: 4 }}>
                {question.name}
              </strong>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0, lineHeight: 1.45 }}>
                {reason}
              </p>
            </div>

            <button
              type="button"
              className="btn-secondary-dark"
              style={{ fontSize: 12, padding: "6px 12px", alignSelf: "flex-start" }}
              onClick={() => onSolveQuestion(question)}
            >
              Solve Problem →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
});

export default RecommendedQuestions;
