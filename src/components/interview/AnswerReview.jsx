import React from "react";

const AnswerReview = React.memo(function AnswerReview({
  results = [],
  learned = [],
  bookmarked = [],
  onToggleLearned,
  onToggleBookmark
}) {
  return (
    <div>
      {results.map((item, index) => {
        const isAnswered = Boolean(item.userAnswer && String(item.userAnswer).trim());
        const isObjective = item.type === "objective";

        return (
          <article className="mi-result-card" key={item.id || index} style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span className="mi-category">{item.category}</span>
                <span className="tag-pill" style={{ fontSize: 10.5 }}>
                  {isObjective ? "Objective" : "Self-Assessed"}
                </span>
              </div>

              {isObjective ? (
                <span className={`mi-status-pill ${item.isCorrect ? "answered" : "unanswered"}`}>
                  {item.isCorrect ? "✓ Correct" : isAnswered ? "✕ Incorrect" : "⚠️ Skipped"}
                </span>
              ) : (
                <span className={`mi-status-pill ${isAnswered ? "answered" : "unanswered"}`}>
                  {isAnswered ? `✓ Answered (${item.wordCount || 0} words)` : "⚠️ Skipped"}
                </span>
              )}
            </div>

            <h2>
              {index + 1}. {item.question}
            </h2>

            <div className={`mi-answer-comparison-box ${!isAnswered ? "unanswered" : ""}`}>
              <h4 style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: isAnswered ? "#34d399" : "#fbbf24", marginBottom: 6 }}>
                Your Submitted Answer:
              </h4>
              <p className="mi-user-answer" style={{ margin: 0, fontStyle: isAnswered ? "normal" : "italic" }}>
                {isAnswered ? item.userAnswer : "Skipped / no answer submitted."}
              </p>
            </div>

            <div className="mi-answer-comparison-box" style={{ background: "rgba(124, 58, 237, 0.08)", borderColor: "rgba(139, 92, 246, 0.3)" }}>
              <h4 style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "#c4b5fd", marginBottom: 6 }}>
                Reference Answer:
              </h4>
              <p className="mi-answer" style={{ margin: 0 }}>{item.suggestedAnswer}</p>
              {Array.isArray(item.keyConcepts) && item.keyConcepts.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {item.keyConcepts.map((kw) => (
                    <span key={kw} className="tag-pill" style={{ fontSize: 10.5 }}>
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {(onToggleLearned || onToggleBookmark) && (
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                {onToggleLearned && (
                  <button
                    type="button"
                    className="mi-text-button"
                    onClick={() => onToggleLearned(item.id)}
                  >
                    {learned.includes(item.id) ? "✓ Learned" : "+ Mark learned"}
                  </button>
                )}
                {onToggleBookmark && (
                  <button
                    type="button"
                    className="mi-text-button"
                    onClick={() => onToggleBookmark(item.id)}
                  >
                    {bookmarked.includes(item.id) ? "★ Bookmarked" : "☆ Bookmark"}
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
});

export default AnswerReview;
