import { createSlice } from "@reduxjs/toolkit";
import { getSubmissions } from "../../submissionUtils";
import { getUserIdentity, readCrossModuleStats } from "../../utils/storageUtils";
import { calculateProfileCompletion } from "../../utils/profileUtils";
import { normalizeResumeData, resolveResumeForPreview, calculateResumeScore } from "../../utils/resumeUtils";

const initialState = {
  activeUserId: "guest",
  practiceSubmissions: [],
  interviewSubmissions: [],
  activeDates: [],
  roadmapCompletionPercent: 0,
  todaySeconds: 0,
  profilePercent: 0,
  resumePercent: 0,
  lastSyncedAt: null
};

const progressSlice = createSlice({
  name: "progress",
  initialState,
  reducers: {
    syncProgressFromUser(state, action) {
      const payload = action.payload || {};
      const user = payload.user ?? payload.currentUser ?? null;

      if (!user) {
        return {
          ...initialState,
          todaySeconds: Number(payload.todaySeconds) || 0
        };
      }

      const identity = getUserIdentity(user);
      const practiceSubmissions = Array.isArray(user.submissions) ? user.submissions : [];
      const interviewSubmissions = Array.isArray(payload.interviewSubmissions)
        ? payload.interviewSubmissions
        : getSubmissions(user, "interview");
      const activeDates = Array.isArray(user.activeDates) ? user.activeDates : [];

      const crossStats = payload.crossStats || readCrossModuleStats(user);
      const profilePercent =
        typeof payload.profilePercent === "number"
          ? payload.profilePercent
          : calculateProfileCompletion(user).percentage;

      let resumePercent = payload.resumePercent;
      if (typeof resumePercent !== "number") {
        const resolved = resolveResumeForPreview(normalizeResumeData(user.resume, user), user);
        resumePercent = calculateResumeScore(resolved).score;
      }

      state.activeUserId = identity;
      state.practiceSubmissions = practiceSubmissions;
      state.interviewSubmissions = interviewSubmissions;
      state.activeDates = activeDates;
      state.roadmapCompletionPercent = Number(crossStats.bestRoadmapPercent) || 0;
      state.todaySeconds = Number(payload.todaySeconds ?? state.todaySeconds) || 0;
      state.profilePercent = Number(profilePercent) || 0;
      state.resumePercent = Number(resumePercent) || 0;
      state.lastSyncedAt = new Date().toISOString();
    },
    setTodayFocusSeconds(state, action) {
      state.todaySeconds = Math.max(0, Number(action.payload) || 0);
    },
    recordPracticeSubmissionInStore(state, action) {
      const sub = action.payload?.submission || action.payload;
      if (!sub || typeof sub !== "object") return;
      const exists = sub.id && state.practiceSubmissions.some((item) => item.id === sub.id);
      if (!exists) {
        state.practiceSubmissions.push(sub);
      }
      if (action.payload?.todayDate && !state.activeDates.includes(action.payload.todayDate)) {
        state.activeDates.push(action.payload.todayDate);
      }
      state.lastSyncedAt = new Date().toISOString();
    },
    recordInterviewSubmissionInStore(state, action) {
      const attempt = action.payload?.submission || action.payload;
      if (!attempt || typeof attempt !== "object") return;
      const exists = attempt.id && state.interviewSubmissions.some((item) => item.id === attempt.id);
      if (!exists) {
        state.interviewSubmissions.unshift(attempt);
      }
      if (action.payload?.todayDate && !state.activeDates.includes(action.payload.todayDate)) {
        state.activeDates.push(action.payload.todayDate);
      }
      state.lastSyncedAt = new Date().toISOString();
    },
    updateRoadmapProgressPercent(state, action) {
      state.roadmapCompletionPercent = Math.min(100, Math.max(0, Number(action.payload) || 0));
      state.lastSyncedAt = new Date().toISOString();
    },
    resetProgressState() {
      return { ...initialState };
    }
  }
});

export const {
  syncProgressFromUser,
  setTodayFocusSeconds,
  recordPracticeSubmissionInStore,
  recordInterviewSubmissionInStore,
  updateRoadmapProgressPercent,
  resetProgressState
} = progressSlice.actions;

export default progressSlice.reducer;
