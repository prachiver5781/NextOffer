import React from "react";

const InterviewQuestion = React.memo(function InterviewQuestion({
  question,
  currentIndex,
  totalQuestions,
  answerValue,
  onChangeAnswer,
  onPrev,
  onNext,
  onSkip,
  onFinish
}) {
  if (!question) return null;
  const isObjective = question.type === "objective" && Array.isArray(question.options);
  const textValue = typeof answerValue === "string" ? answerValue : "";
  const wordCount = textValue.trim() ? textValue.trim().split(/\s+/).length : 0;

  return (
    <div>
      <div className="mi-progress-track">
        <div
          className="mi-progress-fill"
          style={{
            width: `${((currentIndex + 1) / Math.max(1, totalQuestions)) * 100}%`
          }}
        />
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
        <p className="mi-eyebrow" style={{ margin: 0 }}>
          {isObjective ? "OBJECTIVE QUESTION (AUTO-SCORED)" : "DESCRIPTIVE / HR QUESTION (SELF-ASSESSED)"}
        </p>
        <span className="tag-pill" style={{ fontSize: 11 }}>{question.difficulty || "Medium"}</span>
      </div>

      <h2 style={{ fontSize: 20, lineHeight: 1.4, margin: "8px 0 10px" }}>
        {question.question}
      </h2>

      {isObjective ? (
        <div role="radiogroup" aria-label={question.question} style={{ display: "flex", flexDirection: "column", gap: 10, margin: "16px 0" }}>
          {question.options.map((opt, idx) => {
            const selected = answerValue === idx;
            return (
              <label
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: selected ? "1px solid var(--primary)" : "1px solid var(--border-main)",
                  background: selected ? "rgba(99, 102, 241, 0.14)" : "var(--bg-surface-elevated)",
                  cursor: "pointer",
                  fontSize: 14
                }}
              >
                <input
                  type="radio"
                  name={`question_${question.id}`}
                  checked={selected}
                  onChange={() => onChangeAnswer(idx)}
                  style={{ accentColor: "var(--primary)" }}
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <>
          <p className="mi-subtitle">
            Explain your thought process, key principles, and concrete examples.
          </p>
          <textarea
            aria-label="Interview answer input"
            value={textValue}
            onChange={(event) => onChangeAnswer(event.target.value)}
            placeholder="Type your explanation or structured answer here..."
            rows={8}
          />
        </>
      )}

      <div className="mi-interview-bottom" style={{ flexWrap: "wrap", gap: 10 }}>
        <span style={{ fontSize: 12, color: "#a5a3c0" }}>
          {isObjective
            ? typeof answerValue === "number" && answerValue >= 0
              ? "Option selected"
              : "No option selected yet"
            : `${wordCount} words written · ${textValue.length} characters`}
        </span>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {currentIndex > 0 && (
            <button type="button" className="mi-secondary" onClick={onPrev}>
              ← Previous
            </button>
          )}
          {currentIndex < totalQuestions - 1 && (
            <button type="button" className="mi-secondary" onClick={onSkip}>
              Skip Question
            </button>
          )}
          {currentIndex < totalQuestions - 1 ? (
            <button type="button" className="mi-primary" onClick={onNext}>
              Next Question →
            </button>
          ) : (
            <button type="button" className="mi-submit-btn-primary" onClick={onFinish}>
              Review &amp; Finish Interview ✓
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

export default InterviewQuestion;
