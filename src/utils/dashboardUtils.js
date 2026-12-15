import { calculateStreak } from "../hooks";
import { getSubmissions } from "../submissionUtils";
import {
  getLocalDateString,
  getUserIdentity,
  readCrossModuleStats,
  safeReadJson,
  safeWriteJson
} from "./storageUtils";
import { calculateProfileCompletion } from "./profileUtils";
import { normalizeResumeData, resolveResumeForPreview, calculateResumeScore } from "./resumeUtils";
import { loadUserPreferences } from "./settingsUtils";

export function isPracticeSubmissionSuccessful(sub) {
  if (!sub) return false;
  const status = String(sub.status || "").trim();
  if (status === "Accepted" || status === "Executed successfully") return true;
  if (
    status === "Wrong Answer" ||
    status === "Compilation error" ||
    status === "Compilation Error" ||
    status === "Runtime error" ||
    status === "Runtime Error" ||
    status === "Time Limit Exceeded" ||
    status === "Execution unavailable"
  ) {
    return false;
  }
  return Boolean(sub.code);
}

export function calculatePracticeAccuracy(submissions = []) {
  if (!Array.isArray(submissions) || submissions.length === 0) return 0;
  const solved = submissions.filter(isPracticeSubmissionSuccessful).length;
  return Math.round((solved / submissions.length) * 100);
}

/**
 * Extracts YYYY-MM-DD local date key from an ISO timestamp or date string.
 */
export function extractDateKey(value) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return String(value);
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return "";
  return getLocalDateString(new Date(parsed));
}

/**
 * Builds daily activity counts map from actual recorded dates, submissions, and interviews.
 */
export function buildActivityCountMap(currentUser, interviewSubmissions = []) {
  const counts = {};

  for (const d of currentUser?.activeDates || []) {
    const key = extractDateKey(d);
    if (key) counts[key] = Math.max(counts[key] || 0, 1);
  }

  for (const sub of currentUser?.submissions || []) {
    const key = extractDateKey(sub?.submittedAt);
    if (key) counts[key] = (counts[key] || 0) + 1;
  }

  for (const item of interviewSubmissions) {
    const key = extractDateKey(item?.completedAt || item?.submittedAt || item?.date);
    if (key) counts[key] = (counts[key] || 0) + 1;
  }

  return counts;
}

export function getActivitySeries(activityMap, days = 7) {
  const result = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateString(d);
    const count = activityMap[key] || 0;
    result.push({
      key,
      label:
        days <= 7
          ? d.toLocaleDateString("en-US", { weekday: "short" })
          : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count,
      active: count > 0
    });
  }
  return result;
}

export function getHeatmapIntensityLevel(count) {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

export function buildHeatmapDays(activityMap, totalDays = 84) {
  const today = new Date();
  const days = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateString(d);
    const count = activityMap[key] || 0;
    days.push({
      key,
      formattedDate: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      }),
      count,
      level: getHeatmapIntensityLevel(count)
    });
  }
  return days;
}

/**
 * Calculates longest consecutive streak and 7-day consistency summary from recorded activity.
 */
export function calculateStreakInsights(activeDates = [], activityMap = {}) {
  const uniqueKeys = Array.from(
    new Set([
      ...activeDates.map(extractDateKey).filter(Boolean),
      ...Object.keys(activityMap).filter((k) => (activityMap[k] || 0) > 0)
    ])
  ).sort();

  let longestStreak = 0;
  let running = 0;
  let prevTime = null;

  for (const key of uniqueKeys) {
    const current = new Date(`${key}T00:00:00`).getTime();
    if (Number.isNaN(current)) continue;
    if (prevTime !== null && Math.round((current - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = current;
  }

  const last7Days = getActivitySeries(activityMap, 7);
  const activeDaysThisWeek = last7Days.filter((d) => d.count > 0).length;
  const thisWeekActions = last7Days.reduce((sum, d) => sum + (d.count || 0), 0);
  const weeklyConsistencyPercent = Math.round((activeDaysThisWeek / 7) * 100);

  return {
    longestStreak,
    totalActiveDays: uniqueKeys.length,
    thisWeekActions,
    activeDaysThisWeek,
    weeklyConsistencyPercent,
    last7Days
  };
}

export function calculateTopicAccuracy(submissions = []) {
  const map = {};
  for (const sub of submissions) {
    const topic = sub?.topicTitle || "General";
    if (!map[topic]) {
      map[topic] = { topic, total: 0, passed: 0 };
    }
    map[topic].total += 1;
    if (isPracticeSubmissionSuccessful(sub)) {
      map[topic].passed += 1;
    }
  }
  return Object.values(map)
    .map((entry) => ({
      ...entry,
      accuracy: entry.total > 0 ? Math.round((entry.passed / entry.total) * 100) : 0
    }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Loads and resets daily goal state according to the user's local calendar date while preserving history.
 */
export function loadDailyGoalState(currentUser) {
  const identity = getUserIdentity(currentUser);
  const key = `nextoffer_daily_goal_${identity}`;
  const prefs = loadUserPreferences(currentUser);
  const today = getLocalDateString();
  const saved = safeReadJson(key, null);

  if (!saved || typeof saved !== "object") {
    return {
      target: prefs.dailyPracticeGoal,
      timeTargetMinutes: prefs.dailyTimeTargetMinutes,
      weeklyInterviewTarget: prefs.weeklyInterviewGoal,
      done: 0,
      countedSubmissionIds: [],
      date: today,
      history: {}
    };
  }

  if (saved.date !== today) {
    const nextHistory = { ...(saved.history || {}) };
    if (saved.date) {
      nextHistory[saved.date] = {
        done: Number(saved.done) || 0,
        target: Number(saved.target) || prefs.dailyPracticeGoal
      };
    }
    return {
      target: Number(saved.target) || prefs.dailyPracticeGoal,
      timeTargetMinutes: Number(saved.timeTargetMinutes) || prefs.dailyTimeTargetMinutes,
      weeklyInterviewTarget: Number(saved.weeklyInterviewTarget) || prefs.weeklyInterviewGoal,
      done: 0,
      countedSubmissionIds: [],
      date: today,
      history: nextHistory
    };
  }

  return {
    target: Number(saved.target) || prefs.dailyPracticeGoal,
    timeTargetMinutes: Number(saved.timeTargetMinutes) || prefs.dailyTimeTargetMinutes,
    weeklyInterviewTarget: Number(saved.weeklyInterviewTarget) || prefs.weeklyInterviewGoal,
    done: Number(saved.done) || 0,
    countedSubmissionIds: Array.isArray(saved.countedSubmissionIds) ? saved.countedSubmissionIds : [],
    date: today,
    history: saved.history || {}
  };
}

export function saveDailyGoalState(currentUser, goalState) {
  const identity = getUserIdentity(currentUser);
  safeWriteJson(`nextoffer_daily_goal_${identity}`, goalState);
}

/**
 * Rule-based Placement Preparation Progress indicator (not a hiring prediction).
 */
export function calculatePreparationProgress({
  distinctSolved = 0,
  mockInterviewsCompleted = 0,
  roadmapPercent = 0,
  dailyGoalDone = 0,
  dailyGoalTarget = 2,
  streak = 0,
  profilePercent = 0,
  resumePercent = 0
}) {
  const practiceRatio = Math.min(1, distinctSolved / 10);
  const interviewRatio = Math.min(1, mockInterviewsCompleted / 3);
  const roadmapRatio = Math.min(1, Math.max(0, roadmapPercent) / 100);
  const goalRatio = dailyGoalTarget > 0 ? Math.min(1, dailyGoalDone / dailyGoalTarget) : 0;
  const consistencyRatio = Math.min(1, goalRatio * 0.5 + Math.min(1, streak / 7) * 0.5);
  const profileResumeRatio = Math.min(1, ((profilePercent + resumePercent) / 2) / 100);

  const breakdown = [
    {
      id: "practice",
      label: "Practice Progress",
      weight: 30,
      score: Math.round(practiceRatio * 30),
      detail: `${Math.min(distinctSolved, 10)} / 10 distinct problems solved`
    },
    {
      id: "roadmap",
      label: "Roadmap Progress",
      weight: 25,
      score: Math.round(roadmapRatio * 25),
      detail: `${Math.round(roadmapPercent)}% best roadmap progress`
    },
    {
      id: "interviews",
      label: "Mock Interviews",
      weight: 20,
      score: Math.round(interviewRatio * 20),
      detail: `${Math.min(mockInterviewsCompleted, 3)} / 3 mock interviews completed`
    },
    {
      id: "consistency",
      label: "Daily Goal & Streak",
      weight: 15,
      score: Math.round(consistencyRatio * 15),
      detail: `${streak}-day streak · ${dailyGoalDone}/${dailyGoalTarget} today`
    },
    {
      id: "profileResume",
      label: "Profile & Resume",
      weight: 10,
      score: Math.round(profileResumeRatio * 10),
      detail: `Profile ${profilePercent}% · Resume ${resumePercent}%`
    }
  ];

  const totalScore = Math.min(
    100,
    breakdown.reduce((sum, item) => sum + item.score, 0)
  );

  const suggestions = [];
  if (distinctSolved < 10) {
    suggestions.push("Solve more coding problems in Practice Library to strengthen DSA fundamentals.");
  }
  if (roadmapPercent < 50) {
    suggestions.push("Complete core topics in your Career Roadmap to build structured skills.");
  }
  if (mockInterviewsCompleted < 2) {
    suggestions.push("Complete a timed Mock Interview simulation to practice explaining answers.");
  }
  if (dailyGoalDone < dailyGoalTarget) {
    suggestions.push("Finish today's daily practice target to maintain consistency.");
  }
  if (profilePercent < 80 || resumePercent < 80) {
    suggestions.push("Complete your Profile links and Resume Builder sections for placement readiness.");
  }

  return {
    score: totalScore,
    breakdown,
    suggestions
  };
}

/**
 * Aggregates all Dashboard analytics directly from real stored user data.
 */
export function calculateDashboardStats(currentUser, dailyGoal = null, todaySeconds = 0) {
  const userSubs = Array.isArray(currentUser?.submissions) ? currentUser.submissions : [];
  const solvedSubs = userSubs.filter(isPracticeSubmissionSuccessful);
  const distinctSolved = new Set(
    solvedSubs.map((s) => s.questionId || s.questionTitle).filter(Boolean)
  ).size;
  const practiceAccuracy = calculatePracticeAccuracy(userSubs);

  const interviewSubmissions = getSubmissions(currentUser, "interview");
  const mockInterviewsCompleted = interviewSubmissions.length;

  const objectiveInterviews = interviewSubmissions.filter(
    (item) => typeof item?.objectiveScore === "number"
  );
  const averageInterviewScore =
    objectiveInterviews.length > 0
      ? Math.round(
          objectiveInterviews.reduce((sum, item) => sum + item.objectiveScore, 0) /
            objectiveInterviews.length
        )
      : null;

  const interviewTrend = interviewSubmissions
    .slice(0, 8)
    .reverse()
    .map((item, idx) => ({
      id: item.id || `int_${idx}`,
      label: item.category || `Session ${idx + 1}`,
      value:
        typeof item.objectiveScore === "number"
          ? item.objectiveScore
          : Number(item.completionPercentage) || 0,
      metricType: typeof item.objectiveScore === "number" ? "Objective Score" : "Completion"
    }));

  const crossStats = readCrossModuleStats(currentUser);
  const streak = calculateStreak(currentUser?.activeDates || []);

  const activityMap = buildActivityCountMap(currentUser, interviewSubmissions);
  const weeklyActivity = getActivitySeries(activityMap, 7);
  const monthlyActivity = getActivitySeries(activityMap, 30);
  const heatmapDays = buildHeatmapDays(activityMap, 84);
  const streakInsights = calculateStreakInsights(currentUser?.activeDates || [], activityMap);
  const topicAccuracy = calculateTopicAccuracy(userSubs);

  // Weekly interviews completed in last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const sevenDayCutoff = getLocalDateString(sevenDaysAgo);
  const weeklyInterviewsDone = interviewSubmissions.filter((item) => {
    const key = extractDateKey(item?.completedAt || item?.submittedAt || item?.date);
    return key && key >= sevenDayCutoff;
  }).length;

  const profilePercent = calculateProfileCompletion(currentUser).percentage;
  const resumeResolved = resolveResumeForPreview(
    normalizeResumeData(currentUser?.resume, currentUser),
    currentUser
  );
  const resumePercent = calculateResumeScore(resumeResolved).score;

  const todayKey = getLocalDateString();
  const todayPracticeDone = userSubs.filter(
    (s) => extractDateKey(s?.submittedAt) === todayKey && isPracticeSubmissionSuccessful(s)
  ).length;
  const effectiveDailyDone = Math.max(dailyGoal?.done || 0, todayPracticeDone);
  const dailyTarget = dailyGoal?.target || 2;

  const preparationProgress = calculatePreparationProgress({
    distinctSolved,
    mockInterviewsCompleted,
    roadmapPercent: crossStats.bestRoadmapPercent,
    dailyGoalDone: effectiveDailyDone,
    dailyGoalTarget: dailyTarget,
    streak,
    profilePercent,
    resumePercent
  });

  return {
    totalAttempted: userSubs.length,
    distinctSolved,
    practiceAccuracy,
    mockInterviewsCompleted,
    averageInterviewScore,
    roadmapCompletionPercent: crossStats.bestRoadmapPercent,
    streak,
    streakInsights,
    weeklyActivity,
    monthlyActivity,
    heatmapDays,
    topicAccuracy,
    interviewTrend,
    weeklyInterviewsDone,
    todayPracticeDone,
    effectiveDailyDone,
    todayMinutes: Math.floor((todaySeconds || 0) / 60),
    profilePercent,
    resumePercent,
    preparationProgress
  };
}
