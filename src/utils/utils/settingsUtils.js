import { getUserIdentity, safeReadJson, safeWriteJson, readUserScopedData, writeUserScopedData } from "./storageUtils";
import { getSubmissions } from "../submissionUtils";

export const DEFAULT_LEARNING_PREFERENCES = {
  dailyPracticeGoal: 2,
  dailyTimeTargetMinutes: 30,
  weeklyInterviewGoal: 2,
  preferredLanguage: "JavaScript",
  preferredCategory: "Arrays",
  defaultDifficulty: "Easy",
  remindersEnabled: true
};

export const SUPPORTED_LANGUAGES = ["JavaScript", "Python", "Java", "C++"];
export const SUPPORTED_CATEGORIES = [
  "All Topics",
  "Arrays",
  "Strings",
  "Dynamic Programming",
  "Trees & Graphs",
  "Linked List",
  "Stack & Queue",
  "JavaScript",
  "React"
];
export const SUPPORTED_DIFFICULTIES = ["Easy", "Medium", "Hard"];

export function getPreferencesKey(currentUser) {
  return `nextoffer_preferences_${getUserIdentity(currentUser)}`;
}

export function loadUserPreferences(currentUser) {
  const identity = getUserIdentity(currentUser);
  const stored = safeReadJson(getPreferencesKey(currentUser), {});
  const reminderRaw = (() => {
    try {
      const val = localStorage.getItem(`nextoffer_goal_reminders_${identity}`);
      return val === null ? undefined : val !== "false";
    } catch {
      return undefined;
    }
  })();

  const dailyGoalStored = safeReadJson(`nextoffer_daily_goal_${identity}`, null);

  return {
    ...DEFAULT_LEARNING_PREFERENCES,
    ...stored,
    dailyPracticeGoal: Number(stored.dailyPracticeGoal ?? dailyGoalStored?.target ?? DEFAULT_LEARNING_PREFERENCES.dailyPracticeGoal) || DEFAULT_LEARNING_PREFERENCES.dailyPracticeGoal,
    dailyTimeTargetMinutes: Number(stored.dailyTimeTargetMinutes ?? dailyGoalStored?.timeTargetMinutes ?? DEFAULT_LEARNING_PREFERENCES.dailyTimeTargetMinutes) || DEFAULT_LEARNING_PREFERENCES.dailyTimeTargetMinutes,
    weeklyInterviewGoal: Number(stored.weeklyInterviewGoal ?? dailyGoalStored?.weeklyInterviewTarget ?? DEFAULT_LEARNING_PREFERENCES.weeklyInterviewGoal) || DEFAULT_LEARNING_PREFERENCES.weeklyInterviewGoal,
    preferredLanguage: SUPPORTED_LANGUAGES.includes(stored.preferredLanguage)
      ? stored.preferredLanguage
      : DEFAULT_LEARNING_PREFERENCES.preferredLanguage,
    preferredCategory: stored.preferredCategory || DEFAULT_LEARNING_PREFERENCES.preferredCategory,
    defaultDifficulty: SUPPORTED_DIFFICULTIES.includes(stored.defaultDifficulty)
      ? stored.defaultDifficulty
      : DEFAULT_LEARNING_PREFERENCES.defaultDifficulty,
    remindersEnabled:
      typeof stored.remindersEnabled === "boolean"
        ? stored.remindersEnabled
        : reminderRaw ?? DEFAULT_LEARNING_PREFERENCES.remindersEnabled
  };
}

export function saveUserPreferences(currentUser, nextPrefs) {
  const identity = getUserIdentity(currentUser);
  const sanitized = {
    ...DEFAULT_LEARNING_PREFERENCES,
    ...nextPrefs,
    dailyPracticeGoal: Math.min(20, Math.max(1, Number(nextPrefs.dailyPracticeGoal) || 2)),
    dailyTimeTargetMinutes: Math.min(240, Math.max(5, Number(nextPrefs.dailyTimeTargetMinutes) || 30)),
    weeklyInterviewGoal: Math.min(14, Math.max(1, Number(nextPrefs.weeklyInterviewGoal) || 2)),
    remindersEnabled: nextPrefs.remindersEnabled !== false
  };

  safeWriteJson(getPreferencesKey(currentUser), sanitized);
  try {
    localStorage.setItem(`nextoffer_goal_reminders_${identity}`, String(sanitized.remindersEnabled));
  } catch {
    /* ignore */
  }

  // Sync target into daily_goal storage so Dashboard immediately reflects Settings updates
  const existingGoal = safeReadJson(`nextoffer_daily_goal_${identity}`, null);
  if (existingGoal) {
    safeWriteJson(`nextoffer_daily_goal_${identity}`, {
      ...existingGoal,
      target: sanitized.dailyPracticeGoal,
      timeTargetMinutes: sanitized.dailyTimeTargetMinutes,
      weeklyInterviewTarget: sanitized.weeklyInterviewGoal
    });
  }

  return sanitized;
}

export function resetUserPreferences(currentUser) {
  return saveUserPreferences(currentUser, DEFAULT_LEARNING_PREFERENCES);
}

/**
 * Builds a sanitized JSON export of the current user's supported application data.
 * Never exports passwords or sensitive auth credentials.
 */
export function buildUserExportPayload(currentUser, themePreference = "dark") {
  if (!currentUser) return null;
  const identity = getUserIdentity(currentUser);
  const preferences = loadUserPreferences(currentUser);
  const notes = safeReadJson(`nextoffer_quick_notes_${identity}`, []);
  const favourites = safeReadJson(`nextoffer_favourites_${identity}`, []);
  const dailyGoal = safeReadJson(`nextoffer_daily_goal_${identity}`, null);
  const interviewSubmissions = getSubmissions(currentUser, "interview");
  const activeRoadmap = readUserScopedData(currentUser, "active_roadmap", "");

  return {
    exportVersion: "nextoffer-eval3-v1",
    exportedAt: new Date().toISOString(),
    account: {
      name: currentUser.name,
      email: currentUser.email
    },
    themePreference,
    preferences,
    profile: currentUser.profile || {},
    projects: Array.isArray(currentUser.projects) ? currentUser.projects : [],
    resume: currentUser.resume || null,
    unlockedBadges: Array.isArray(currentUser.unlockedBadges) ? currentUser.unlockedBadges : [],
    activeDates: Array.isArray(currentUser.activeDates) ? currentUser.activeDates : [],
    completed: Array.isArray(currentUser.completed) ? currentUser.completed : [],
    submissions: Array.isArray(currentUser.submissions) ? currentUser.submissions : [],
    interviewSubmissions,
    notes,
    favourites,
    dailyGoal,
    activeRoadmap
  };
}

/**
 * Validates an imported NextOffer backup JSON object before applying it.
 */
export function validateImportPayload(rawInput) {
  let parsed = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      return { valid: false, error: "Invalid JSON syntax. Please select a valid NextOffer export file." };
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { valid: false, error: "Invalid backup format: root must be a JSON object." };
  }

  if (!parsed.exportVersion || typeof parsed.exportVersion !== "string") {
    return { valid: false, error: "Missing or invalid exportVersion field." };
  }

  if (parsed.profile !== undefined && (typeof parsed.profile !== "object" || Array.isArray(parsed.profile))) {
    return { valid: false, error: "Corrupted backup: profile must be an object." };
  }

  if (parsed.submissions !== undefined && !Array.isArray(parsed.submissions)) {
    return { valid: false, error: "Corrupted backup: submissions must be an array." };
  }

  if (parsed.notes !== undefined && !Array.isArray(parsed.notes)) {
    return { valid: false, error: "Corrupted backup: notes must be an array." };
  }

  if (parsed.projects !== undefined && !Array.isArray(parsed.projects)) {
    return { valid: false, error: "Corrupted backup: projects must be an array." };
  }

  return { valid: true, data: parsed, error: "" };
}

/**
 * Applies a validated export payload to ONLY the active user's account and storage.
 */
export function applyImportedUserData(currentUser, data, updateUser, setThemePreference) {
  if (!currentUser || !data) return;
  const identity = getUserIdentity(currentUser);

  if (data.preferences && typeof data.preferences === "object") {
    saveUserPreferences(currentUser, data.preferences);
  }
  if (Array.isArray(data.notes)) {
    safeWriteJson(`nextoffer_quick_notes_${identity}`, data.notes);
  }
  if (Array.isArray(data.favourites)) {
    safeWriteJson(`nextoffer_favourites_${identity}`, data.favourites);
  }
  if (data.dailyGoal && typeof data.dailyGoal === "object") {
    safeWriteJson(`nextoffer_daily_goal_${identity}`, data.dailyGoal);
  }
  if (typeof data.activeRoadmap === "string" && data.activeRoadmap) {
    writeUserScopedData(currentUser, "active_roadmap", data.activeRoadmap);
  }
  if (data.themePreference && typeof setThemePreference === "function") {
    setThemePreference(data.themePreference);
  }

  if (typeof updateUser === "function") {
    updateUser({
      ...currentUser,
      profile: data.profile ? { ...(currentUser.profile || {}), ...data.profile } : currentUser.profile,
      projects: Array.isArray(data.projects) ? data.projects : currentUser.projects,
      resume: data.resume !== undefined ? data.resume : currentUser.resume,
      unlockedBadges: Array.isArray(data.unlockedBadges) ? data.unlockedBadges : currentUser.unlockedBadges,
      activeDates: Array.isArray(data.activeDates) ? data.activeDates : currentUser.activeDates,
      completed: Array.isArray(data.completed) ? data.completed : currentUser.completed,
      submissions: Array.isArray(data.submissions) ? data.submissions : currentUser.submissions
    });
  }
}
