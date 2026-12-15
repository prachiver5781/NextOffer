import React, { useState, useEffect, useCallback, useRef } from "react";
import { useDispatch } from "react-redux";
import { useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useTimeTracker } from "./hooks";
import ThemeSettings from "./components/settings/ThemeSettings";
import LearningPreferences from "./components/settings/LearningPreferences";
import {
  updateLearningGoals,
  hydrateGoalsForUser
} from "./store/slices/goalsSlice";
import {
  loadUserPreferences,
  saveUserPreferences
} from "./utils/settingsUtils";
import {
  focusFirstInvalidField,
  validateLearningPreferences
} from "./utils/validationUtils";

export default function Settings({ theme, toggleTheme }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const { currentUser, themePreference, setThemePreference } = useAuth();
  const userKey = currentUser?.id || currentUser?.email || "guest";
  const { totalFormatted, todayFormatted, sessionFormatted, resetSession } = useTimeTracker(userKey);

  const [preferences, setPreferences] = useState(() => loadUserPreferences(currentUser));
  const [prefErrors, setPrefErrors] = useState({});
  const [toastMsg, setToastMsg] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const loaded = loadUserPreferences(currentUser);
    setPreferences(loaded);
    setPrefErrors({});
    dispatch(hydrateGoalsForUser({ user: currentUser, preferences: loaded }));
  }, [currentUser, dispatch]);

  useEffect(() => {
    if (location.hash === "#learning-preferences" && typeof document !== "undefined") {
      const el = document.getElementById("learning-preferences");
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [location.hash]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 3200);
  }, []);

  const handleSelectTheme = useCallback(
    (nextPref) => {
      if (typeof setThemePreference === "function") {
        setThemePreference(nextPref);
      } else if (nextPref !== theme && typeof toggleTheme === "function") {
        toggleTheme();
      }
      showToast(`Theme updated to ${nextPref} mode.`);
    },
    [setThemePreference, theme, toggleTheme, showToast]
  );

  const handleChangePreference = useCallback((field, value) => {
    setPreferences((prev) => {
      const next = { ...prev, [field]: value };
      const check = validateLearningPreferences(next);
      setPrefErrors((prevErr) => {
        if (!prevErr[field] && !check.errors[field]) return prevErr;
        const copy = { ...prevErr };
        if (check.errors[field]) copy[field] = check.errors[field];
        else delete copy[field];
        return copy;
      });
      return next;
    });
  }, []);

  const handleSavePreferences = useCallback(() => {
    const check = validateLearningPreferences(preferences);
    if (!check.isValid) {
      setPrefErrors(check.errors);
      focusFirstInvalidField(check.errors, {
        dailyPracticeGoal: "pref-daily-goal",
        dailyTimeTargetMinutes: "pref-time-target",
        weeklyInterviewGoal: "pref-weekly-interview"
      });
      return;
    }

    setPrefErrors({});
    const numericPrefs = {
      ...preferences,
      dailyPracticeGoal: Number(preferences.dailyPracticeGoal),
      dailyTimeTargetMinutes: Number(preferences.dailyTimeTargetMinutes),
      weeklyInterviewGoal: Number(preferences.weeklyInterviewGoal)
    };
    const saved = saveUserPreferences(currentUser, numericPrefs);
    setPreferences(saved);
    dispatch(updateLearningGoals({ user: currentUser, preferences: saved, persist: false }));
    showToast("Learning preferences saved.");
  }, [currentUser, preferences, dispatch, showToast]);

  return (
    <section className="settings-page" style={{ maxWidth: 940, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <div className="badge-tag-purple">⚙️ ACCOUNT & LEARNING SETTINGS</div>
        <h2 style={{ color: "var(--text-main)", fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          Settings & Preferences
        </h2>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>
          Manage your appearance, active study time, and learning goals.
        </p>
      </div>

      {/* Time Spent by User Section */}
      <div className="dashboard-panel-card" style={{ marginBottom: 18 }}>
        <div className="panel-header-row">
          <div className="panel-title-group">
            <h3>⏱️ Time Spent Learning & Practicing</h3>
            <p>Track your active learning duration, daily focus time, and current session.</p>
          </div>
          <span className="tag-pill" style={{ color: "var(--cyan)", borderColor: "rgba(6, 182, 212, 0.3)" }}>
            Live Tracker
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, margin: "16px 0" }}>
          <div style={{ background: "var(--bg-app)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border-main)" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Total Time Spent</span>
            <strong style={{ fontSize: "22px", color: "var(--text-main)", fontWeight: 800 }}>{totalFormatted}</strong>
            <small style={{ display: "block", color: "var(--text-subtle)", fontSize: "11px", marginTop: 4 }}>Cumulative lifetime</small>
          </div>

          <div style={{ background: "var(--bg-app)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border-main)" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Today&apos;s Focus Time</span>
            <strong style={{ fontSize: "22px", color: "#10b981", fontWeight: 800 }}>{todayFormatted}</strong>
            <small style={{ display: "block", color: "var(--text-subtle)", fontSize: "11px", marginTop: 4 }}>Active today</small>
          </div>

          <div style={{ background: "var(--bg-app)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border-main)" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Current Session</span>
            <strong style={{ fontSize: "22px", color: "var(--primary)", fontWeight: 800 }}>{sessionFormatted}</strong>
            <small style={{ display: "block", color: "var(--text-subtle)", fontSize: "11px", marginTop: 4 }}>This tab session</small>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border-main)" }}>
          <p style={{ color: "var(--text-muted)", fontSize: "12px", margin: 0 }}>
            Active time is automatically measured while you browse and practice on NextOffer.
          </p>
          <button
            type="button"
            className="view-code-btn"
            style={{ fontSize: "12px" }}
            onClick={resetSession}
          >
            Reset Session Ticker
          </button>
        </div>
      </div>

      <ThemeSettings
        resolvedTheme={theme}
        themePreference={themePreference || theme}
        onSelectTheme={handleSelectTheme}
      />

      <LearningPreferences
        preferences={preferences}
        errors={prefErrors}
        onChangePreference={handleChangePreference}
        onSavePreferences={handleSavePreferences}
      />

      {toastMsg && (
        <div className="toast-popup" role="status">
          ✓ {toastMsg}
        </div>
      )}
    </section>
  );
}
