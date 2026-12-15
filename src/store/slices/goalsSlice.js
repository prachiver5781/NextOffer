import { createSlice } from "@reduxjs/toolkit";
import { getUserIdentity } from "../../utils/storageUtils";
import {
  DEFAULT_LEARNING_PREFERENCES,
  loadUserPreferences,
  saveUserPreferences,
  resetUserPreferences
} from "../../utils/settingsUtils";

const initialState = {
  activeUserId: "guest",
  dailyPracticeGoal: DEFAULT_LEARNING_PREFERENCES.dailyPracticeGoal,
  dailyTimeTargetMinutes: DEFAULT_LEARNING_PREFERENCES.dailyTimeTargetMinutes,
  weeklyInterviewGoal: DEFAULT_LEARNING_PREFERENCES.weeklyInterviewGoal,
  preferredLanguage: DEFAULT_LEARNING_PREFERENCES.preferredLanguage,
  preferredCategory: DEFAULT_LEARNING_PREFERENCES.preferredCategory,
  defaultDifficulty: DEFAULT_LEARNING_PREFERENCES.defaultDifficulty,
  remindersEnabled: DEFAULT_LEARNING_PREFERENCES.remindersEnabled
};

function sanitizeGoalNumbers(payload = {}) {
  return {
    dailyPracticeGoal:
      payload.dailyPracticeGoal === 0
        ? 0
        : Math.min(20, Math.max(1, Number(payload.dailyPracticeGoal) || 2)),
    dailyTimeTargetMinutes:
      payload.dailyTimeTargetMinutes === 0
        ? 0
        : Math.min(240, Math.max(5, Number(payload.dailyTimeTargetMinutes) || 30)),
    weeklyInterviewGoal:
      payload.weeklyInterviewGoal === 0
        ? 0
        : Math.min(14, Math.max(1, Number(payload.weeklyInterviewGoal) || 2))
  };
}

const goalsSlice = createSlice({
  name: "goals",
  initialState,
  reducers: {
    hydrateGoalsForUser(state, action) {
      const user = action.payload?.user ?? null;
      const explicitPrefs = action.payload?.preferences;
      const identity = action.payload?.userId || getUserIdentity(user);
      const prefs = explicitPrefs || loadUserPreferences(user);

      state.activeUserId = identity;
      state.dailyPracticeGoal = prefs.dailyPracticeGoal;
      state.dailyTimeTargetMinutes = prefs.dailyTimeTargetMinutes;
      state.weeklyInterviewGoal = prefs.weeklyInterviewGoal;
      state.preferredLanguage = prefs.preferredLanguage;
      state.preferredCategory = prefs.preferredCategory;
      state.defaultDifficulty = prefs.defaultDifficulty;
      state.remindersEnabled = prefs.remindersEnabled;
    },
    updateLearningGoals(state, action) {
      const user = action.payload?.user ?? null;
      const updates = action.payload?.preferences || action.payload || {};
      const shouldPersist = action.payload?.persist !== false;

      const merged = {
        dailyPracticeGoal: state.dailyPracticeGoal,
        dailyTimeTargetMinutes: state.dailyTimeTargetMinutes,
        weeklyInterviewGoal: state.weeklyInterviewGoal,
        preferredLanguage: state.preferredLanguage,
        preferredCategory: state.preferredCategory,
        defaultDifficulty: state.defaultDifficulty,
        remindersEnabled: state.remindersEnabled,
        ...updates
      };

      const sanitized = shouldPersist && user
        ? saveUserPreferences(user, merged)
        : { ...merged, ...sanitizeGoalNumbers(merged) };

      if (user) {
        state.activeUserId = getUserIdentity(user);
      }
      state.dailyPracticeGoal = sanitized.dailyPracticeGoal;
      state.dailyTimeTargetMinutes = sanitized.dailyTimeTargetMinutes;
      state.weeklyInterviewGoal = sanitized.weeklyInterviewGoal;
      state.preferredLanguage = sanitized.preferredLanguage;
      state.preferredCategory = sanitized.preferredCategory;
      state.defaultDifficulty = sanitized.defaultDifficulty;
      state.remindersEnabled = sanitized.remindersEnabled;
    },
    resetLearningGoals(state, action) {
      const user = action.payload?.user ?? null;
      const defaults = user ? resetUserPreferences(user) : DEFAULT_LEARNING_PREFERENCES;

      state.activeUserId = user ? getUserIdentity(user) : "guest";
      state.dailyPracticeGoal = defaults.dailyPracticeGoal;
      state.dailyTimeTargetMinutes = defaults.dailyTimeTargetMinutes;
      state.weeklyInterviewGoal = defaults.weeklyInterviewGoal;
      state.preferredLanguage = defaults.preferredLanguage;
      state.preferredCategory = defaults.preferredCategory;
      state.defaultDifficulty = defaults.defaultDifficulty;
      state.remindersEnabled = defaults.remindersEnabled;
    },
    clearGoalsState() {
      return { ...initialState };
    }
  }
});

export const {
  hydrateGoalsForUser,
  updateLearningGoals,
  resetLearningGoals,
  clearGoalsState
} = goalsSlice.actions;

export default goalsSlice.reducer;
