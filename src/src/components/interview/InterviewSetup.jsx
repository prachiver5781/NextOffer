import React from "react";
import {
  INTERVIEW_CATEGORIES,
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_FORMAT_LABEL
} from "../../utils/interviewUtils";

const InterviewSetup = React.memo(function InterviewSetup({
  category,
  difficulty,
  questionCount,
  durationMinutes,
  onChangeCategory,
  onChangeDifficulty,
  onChangeCount,
  onChangeDuration,
  onStart
}) {
  return (
    <section className="dashboard-panel-card mi-hero">
      <div className="mi-setup-header">
        <div className="mi-hero-copy">
          <p className="mi-eyebrow">INTERVIEW SIMULATION</p>
          <h2>Configure Your Mock Interview</h2>
          <p>
            Choose a category, difficulty, question count, and timer to start a balanced session.
          </p>
          <span className="mi-format-badge">{INTERVIEW_FORMAT_LABEL}</span>
        </div>

        <button type="button" className="btn-primary-gradient mi-start-btn" onClick={onStart}>
          Start Interview →
        </button>
      </div>

      <div className="mi-setup-grid">
        <label className="form-field-group mi-setup-field">
          <span>Category</span>
          <select
            aria-label="Interview category"
            className="custom-input"
            value={category}
            onChange={(e) => onChangeCategory(e.target.value)}
          >
            {INTERVIEW_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <label className="form-field-group mi-setup-field">
          <span>Difficulty</span>
          <select
            aria-label="Interview difficulty"
            className="custom-input"
            value={difficulty}
            onChange={(e) => onChangeDifficulty(e.target.value)}
          >
            {INTERVIEW_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>

        <label className="form-field-group mi-setup-field">
          <span>Questions</span>
          <select
            aria-label="Number of questions"
            className="custom-input"
            value={questionCount}
            onChange={(e) => onChangeCount(Number(e.target.value))}
          >
            {[3, 5, 8, 10].map((n) => (
              <option key={n} value={n}>{n} questions</option>
            ))}
          </select>
        </label>

        <label className="form-field-group mi-setup-field">
          <span>Duration</span>
          <select
            aria-label="Interview duration"
            className="custom-input"
            value={durationMinutes}
            onChange={(e) => onChangeDuration(Number(e.target.value))}
          >
            {[5, 10, 15, 20].map((m) => (
              <option key={m} value={m}>{m} minutes</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
});

export default InterviewSetup;
