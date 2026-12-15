import React from "react";
import {
  SUPPORTED_LANGUAGES,
  SUPPORTED_CATEGORIES,
  SUPPORTED_DIFFICULTIES
} from "../../utils/settingsUtils";

function blockNonNumericKeys(e) {
  const allowedKeys = [
    "Backspace",
    "Delete",
    "Tab",
    "Escape",
    "Enter",
    "ArrowLeft",
    "ArrowRight",
    "Home",
    "End"
  ];
  if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) return;
  if (!/^[0-9]$/.test(e.key)) {
    e.preventDefault();
  }
}

const LearningPreferences = React.memo(function LearningPreferences({
  preferences,
  errors = {},
  onChangePreference,
  onSavePreferences
}) {
  const handleWholeNumberChange = (field, rawValue) => {
    const cleanDigits = String(rawValue || "").replace(/\D/g, "");
    onChangePreference(field, cleanDigits);
  };

  return (
    <div id="learning-preferences" className="dashboard-panel-card" style={{ marginBottom: 18 }}>
      <div className="panel-header-row">
        <div className="panel-title-group">
          <h3>🎯 Learning Preferences &amp; Goals</h3>
          <p>Customize your daily goals, preferred coding language, and default practice focus.</p>
        </div>
        <span className="tag-pill" style={{ color: "var(--cyan)" }}>
          Synced to Account
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSavePreferences();
        }}
        className="custom-form"
        style={{ marginTop: 12 }}
        noValidate
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
          <div className="form-field-group">
            <label htmlFor="pref-daily-goal">
              <span>Daily Practice Question Target</span>
              <span className="field-constraint-tag">1–20</span>
            </label>
            <input
              id="pref-daily-goal"
              type="text"
              inputMode="numeric"
              maxLength={2}
              className={`custom-input ${errors.dailyPracticeGoal ? "invalid" : ""}`}
              value={preferences.dailyPracticeGoal}
              onKeyDown={blockNonNumericKeys}
              onChange={(e) => handleWholeNumberChange("dailyPracticeGoal", e.target.value)}
              aria-invalid={Boolean(errors.dailyPracticeGoal)}
            />
            {errors.dailyPracticeGoal && (
              <span className="field-validation-msg error" role="alert">{errors.dailyPracticeGoal}</span>
            )}
          </div>

          <div className="form-field-group">
            <label htmlFor="pref-time-target">
              <span>Daily Learning Time Target (mins)</span>
              <span className="field-constraint-tag">5–240</span>
            </label>
            <input
              id="pref-time-target"
              type="text"
              inputMode="numeric"
              maxLength={3}
              className={`custom-input ${errors.dailyTimeTargetMinutes ? "invalid" : ""}`}
              value={preferences.dailyTimeTargetMinutes}
              onKeyDown={blockNonNumericKeys}
              onChange={(e) => handleWholeNumberChange("dailyTimeTargetMinutes", e.target.value)}
              aria-invalid={Boolean(errors.dailyTimeTargetMinutes)}
            />
            {errors.dailyTimeTargetMinutes && (
              <span className="field-validation-msg error" role="alert">{errors.dailyTimeTargetMinutes}</span>
            )}
          </div>

          <div className="form-field-group">
            <label htmlFor="pref-weekly-interview">
              <span>Weekly Mock Interview Target</span>
              <span className="field-constraint-tag">1–14</span>
            </label>
            <input
              id="pref-weekly-interview"
              type="text"
              inputMode="numeric"
              maxLength={2}
              className={`custom-input ${errors.weeklyInterviewGoal ? "invalid" : ""}`}
              value={preferences.weeklyInterviewGoal}
              onKeyDown={blockNonNumericKeys}
              onChange={(e) => handleWholeNumberChange("weeklyInterviewGoal", e.target.value)}
              aria-invalid={Boolean(errors.weeklyInterviewGoal)}
            />
            {errors.weeklyInterviewGoal && (
              <span className="field-validation-msg error" role="alert">{errors.weeklyInterviewGoal}</span>
            )}
          </div>

          <div className="form-field-group">
            <label htmlFor="pref-language">Preferred Programming Language</label>
            <select
              id="pref-language"
              className="custom-input"
              value={preferences.preferredLanguage}
              onChange={(e) => onChangePreference("preferredLanguage", e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field-group">
            <label htmlFor="pref-category">Preferred Learning Category</label>
            <select
              id="pref-category"
              className="custom-input"
              value={preferences.preferredCategory}
              onChange={(e) => onChangePreference("preferredCategory", e.target.value)}
            >
              {SUPPORTED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field-group">
            <label htmlFor="pref-difficulty">Default Difficulty Level</label>
            <select
              id="pref-difficulty"
              className="custom-input"
              value={preferences.defaultDifficulty}
              onChange={(e) => onChangePreference("defaultDifficulty", e.target.value)}
            >
              {SUPPORTED_DIFFICULTIES.map((diff) => (
                <option key={diff} value={diff}>
                  {diff}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", color: "var(--text-main)", marginTop: 4 }}>
          <input
            type="checkbox"
            checked={preferences.remindersEnabled}
            onChange={(e) => onChangePreference("remindersEnabled", e.target.checked)}
            style={{ width: 17, height: 17, accentColor: "var(--primary)" }}
          />
          Show daily learning goal reminders on the Dashboard
        </label>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
          <button type="submit" className="btn-primary-gradient">
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
});

export default LearningPreferences;
