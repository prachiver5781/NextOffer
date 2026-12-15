import { createSelector } from "@reduxjs/toolkit";
import { calculateStreak } from "../../hooks";
import { getLocalDateString } from "../../utils/storageUtils";
import {
  isPracticeSubmissionSuccessful,
  calculatePracticeAccuracy,
  extractDateKey,
  buildActivityCountMap,
  getActivitySeries,
  buildHeatmapDays,
  calculateStreakInsights,
  calculateTopicAccuracy,
  calculatePreparationProgress
} from "../../utils/dashboardUtils";

export const selectGoalsState = (state) => state?.goals || {};
export const selectProgressState = (state) => state?.progress || {};

export const selectTodayPracticeCount = createSelector([selectProgressState], (progress) => {
  const todayKey = getLocalDateString();
  const subs = Array.isArray(progress.practiceSubmissions) ? progress.practiceSubmissions : [];
  return subs.filter(
    (s) => extractDateKey(s?.submittedAt) === todayKey && isPracticeSubmissionSuccessful(s)
  ).length;
});

export const selectWeeklyInterviewsCount = createSelector([selectProgressState], (progress) => {
  const interviews = Array.isArray(progress.interviewSubmissions)
    ? progress.interviewSubmissions
    : [];
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 6);
  const sevenDayCutoff = getLocalDateString(cutoffDate);

  return interviews.filter((item) => {
    const key = extractDateKey(item?.completedAt || item?.submittedAt || item?.date);
    return key && key >= sevenDayCutoff;
  }).length;
});

export const selectDailyGoalProgress = createSelector(
  [selectGoalsState, selectTodayPracticeCount],
  (goals, todayDone) => {
    const target = Math.max(0, Number(goals.dailyPracticeGoal) || 0);
    const current = Math.max(0, Number(todayDone) || 0);
    const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const remaining = Math.max(0, target - current);
    return {
      title: "Daily Practice Goal",
      current,
      target,
      percent,
      remaining,
      unit: target === 1 ? "question" : "questions"
    };
  }
);

export const selectDailyFocusGoalProgress = createSelector(
  [selectGoalsState, selectProgressState],
  (goals, progress) => {
    const target = Math.max(0, Number(goals.dailyTimeTargetMinutes) || 0);
    const current = Math.floor((Number(progress.todaySeconds) || 0) / 60);
    const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const remaining = Math.max(0, target - current);
    return {
      title: "Daily Focus Time Goal",
      current,
      target,
      percent,
      remaining,
      unit: "mins"
    };
  }
);

export const selectWeeklyGoalProgress = createSelector(
  [selectGoalsState, selectWeeklyInterviewsCount],
  (goals, weeklyInterviewsDone) => {
    const target = Math.max(0, Number(goals.weeklyInterviewGoal) || 0);
    const current = Math.max(0, Number(weeklyInterviewsDone) || 0);
    const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const remaining = Math.max(0, target - current);
    return {
      title: "Weekly Mock Interview Goal",
      current,
      target,
      percent,
      remaining,
      unit: target === 1 ? "interview" : "interviews"
    };
  }
);

export const selectDashboardAnalytics = createSelector(
  [
    selectGoalsState,
    selectProgressState,
    selectTodayPracticeCount,
    selectWeeklyInterviewsCount
  ],
  (goals, progress, todayPracticeDone, weeklyInterviewsDone) => {
    const subs = Array.isArray(progress.practiceSubmissions) ? progress.practiceSubmissions : [];
    const interviews = Array.isArray(progress.interviewSubmissions)
      ? progress.interviewSubmissions
      : [];
    const activeDates = Array.isArray(progress.activeDates) ? progress.activeDates : [];

    const solvedSubs = subs.filter(isPracticeSubmissionSuccessful);
    const distinctSolved = new Set(
      solvedSubs.map((s) => s.questionId || s.questionTitle).filter(Boolean)
    ).size;
    const practiceAccuracy = calculatePracticeAccuracy(subs);

    const objectiveInterviews = interviews.filter(
      (item) => typeof item?.objectiveScore === "number"
    );
    const averageInterviewScore =
      objectiveInterviews.length > 0
        ? Math.round(
            objectiveInterviews.reduce((sum, item) => sum + item.objectiveScore, 0) /
              objectiveInterviews.length
          )
        : null;

    const interviewTrend = interviews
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

    const streak = calculateStreak(activeDates);
    const pseudoUser = { activeDates, submissions: subs };
    const activityMap = buildActivityCountMap(pseudoUser, interviews);
    const weeklyActivity = getActivitySeries(activityMap, 7);
    const monthlyActivity = getActivitySeries(activityMap, 30);
    const heatmapDays = buildHeatmapDays(activityMap, 84);
    const streakInsights = calculateStreakInsights(activeDates, activityMap);
    const topicAccuracy = calculateTopicAccuracy(subs);

    const dailyTarget = Number(goals.dailyPracticeGoal) || 0;
    const todayMinutes = Math.floor((Number(progress.todaySeconds) || 0) / 60);
    const roadmapCompletionPercent = Number(progress.roadmapCompletionPercent) || 0;
    const profilePercent = Number(progress.profilePercent) || 0;
    const resumePercent = Number(progress.resumePercent) || 0;

    const preparationProgress = calculatePreparationProgress({
      distinctSolved,
      mockInterviewsCompleted: interviews.length,
      roadmapPercent: roadmapCompletionPercent,
      dailyGoalDone: todayPracticeDone,
      dailyGoalTarget: dailyTarget,
      streak,
      profilePercent,
      resumePercent
    });

    return {
      totalAttempted: subs.length,
      distinctSolved,
      practiceAccuracy,
      mockInterviewsCompleted: interviews.length,
      averageInterviewScore,
      roadmapCompletionPercent,
      streak,
      streakInsights,
      weeklyActivity,
      monthlyActivity,
      heatmapDays,
      topicAccuracy,
      interviewTrend,
      weeklyInterviewsDone,
      todayPracticeDone,
      todayMinutes,
      profilePercent,
      resumePercent,
      preparationProgress
    };
  }
);
