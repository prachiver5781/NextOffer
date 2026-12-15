import React from "react";

const InterviewProgress = React.memo(function InterviewProgress({
  questions = [],
  currentIndex = 0,
  answers = {},
  onJumpTo,
  onPromptFinish
}) {
  const attempted = questions.filter((q) => {
    const val = answers[q.id];
    if (q.type === "objective") return typeof val === "number" && val >= 0;
    return Boolean(val && String(val).trim());
  }).length;

  const unanswered = questions.length - attempted;

  return (
    <div className="mi-question-navigator">
      <div className="mi-nav-pills-group">
        <span style={{ fontSize: 12, fontWeight: 700, color: "#a5a3c0", marginRight: 4 }}>
          QUESTIONS:
        </span>
        {questions.map((q, idx) => {
          const val = answers[q.id];
          const hasAnswer =
            q.type === "objective"
              ? typeof val === "number" && val >= 0
              : Boolean(val && String(val).trim());
          const isActive = idx === currentIndex;
          return (
            <button
              key={q.id}
              type="button"
              className={`mi-nav-pill-btn ${isActive ? "active" : ""} ${hasAnswer ? "answered" : "unanswered"}`}
              onClick={() => onJumpTo(idx)}
              title={`Jump to Question ${idx + 1}`}
            >
              <span className="mi-pill-status">{hasAnswer ? "✓" : "•"}</span>
              <span>Q{idx + 1}</span>
            </button>
          );
        })}
      </div>

      <div className="mi-submit-summary-strip">
        <span>
          <strong>{attempted}</strong> of {questions.length} attempted
          {unanswered > 0 && (
            <span style={{ color: "#fbbf24", marginLeft: 6 }}>
              ({unanswered} remaining)
            </span>
          )}
        </span>
        <button
          type="button"
          className="mi-submit-btn-primary"
          onClick={onPromptFinish}
        >
          Finish Interview ✓
        </button>
      </div>
    </div>
  );
});

export default InterviewProgress;
