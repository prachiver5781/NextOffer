import React from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAppStore } from "../../store/store";
import {
  hydrateGoalsForUser,
  updateLearningGoals,
  resetLearningGoals,
  clearGoalsState
} from "../../store/slices/goalsSlice";
import {
  syncProgressFromUser,
  recordPracticeSubmissionInStore,
  recordInterviewSubmissionInStore,
  updateRoadmapProgressPercent,
  resetProgressState
} from "../../store/slices/progressSlice";
import {
  selectDailyGoalProgress,
  selectDailyFocusGoalProgress,
  selectWeeklyGoalProgress,
  selectDashboardAnalytics
} from "../../store/selectors/progressSelectors";
import Settings from "../../Settings";
import Dashboard from "../../Dashboard";
import { createTestUser, renderWithProviders } from "../../testUtils/renderWithProviders";

describe("Redux Toolkit Goals, Progress Store & Selectors", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("handles goals reducers, progress slices, empty data, and zero goal values safely", () => {
    const store = createAppStore();
    const alice = createTestUser({ id: "redux_alice", name: "Alice" });
    const todayIso = new Date().toISOString();

    // Handle zero targets without NaN or division by zero
    store.dispatch(
      updateLearningGoals({
        user: alice,
        persist: false,
        preferences: {
          dailyPracticeGoal: 0,
          dailyTimeTargetMinutes: 0,
          weeklyInterviewGoal: 0
        }
      })
    );

    const zeroDaily = selectDailyGoalProgress(store.getState());
    const zeroTime = selectDailyFocusGoalProgress(store.getState());
    const zeroWeekly = selectWeeklyGoalProgress(store.getState());
    expect(zeroDaily.percent).toBe(0);
    expect(zeroTime.percent).toBe(0);
    expect(zeroWeekly.percent).toBe(0);

    // Update valid goals and sync activity records
    store.dispatch(
      updateLearningGoals({
        user: alice,
        preferences: {
          dailyPracticeGoal: 4,
          dailyTimeTargetMinutes: 30,
          weeklyInterviewGoal: 2
        }
      })
    );
    store.dispatch(syncProgressFromUser({ user: alice, todaySeconds: 900 }));
    store.dispatch(
      recordPracticeSubmissionInStore({
        submission: {
          id: "sub_rx_1",
          questionId: "q1",
          questionTitle: "Two Sum",
          topicTitle: "Arrays",
          status: "Accepted",
          submittedAt: todayIso
        },
        todayDate: todayIso.slice(0, 10)
      })
    );
    store.dispatch(
      recordInterviewSubmissionInStore({
        submission: {
          id: "int_rx_1",
          category: "React",
          objectiveScore: 85,
          completedAt: todayIso
        }
      })
    );
    store.dispatch(updateRoadmapProgressPercent(60));

    const daily = selectDailyGoalProgress(store.getState());
    const focus = selectDailyFocusGoalProgress(store.getState());
    const weekly = selectWeeklyGoalProgress(store.getState());
    const analytics = selectDashboardAnalytics(store.getState());

    expect(daily).toMatchObject({ current: 1, target: 4, percent: 25, remaining: 3 });
    expect(focus).toMatchObject({ current: 15, target: 30, percent: 50, remaining: 15 });
    expect(weekly).toMatchObject({ current: 1, target: 2, percent: 50, remaining: 1 });
    expect(analytics.distinctSolved).toBe(1);
    expect(analytics.mockInterviewsCompleted).toBe(1);
    expect(analytics.averageInterviewScore).toBe(85);
    expect(analytics.roadmapCompletionPercent).toBe(60);

    // Reset goals and progress cleanly
    store.dispatch(resetLearningGoals({ user: alice }));
    expect(store.getState().goals.dailyPracticeGoal).toBe(2);

    store.dispatch(clearGoalsState());
    store.dispatch(resetProgressState());
    expect(selectDashboardAnalytics(store.getState()).totalAttempted).toBe(0);
  });

  test("Settings preference update dispatches Redux goal action and Dashboard reflects it live", async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ slip: { advice: "Keep practicing." } })
    });

    const student = createTestUser({
      id: "redux_sync_user",
      email: "sync@college.edu",
      name: "Sync Student",
      submissions: [
        {
          id: "s1",
          questionId: "q1",
          questionTitle: "Two Sum",
          status: "Accepted",
          submittedAt: new Date().toISOString()
        }
      ]
    });

    const sharedStore = createAppStore();
    sharedStore.dispatch(hydrateGoalsForUser({ user: student }));

    const settingsRender = renderWithProviders(
      <Settings theme="dark" toggleTheme={jest.fn()} />,
      {
        withAuthProvider: true,
        users: [student],
        activeEmail: student.email,
        store: sharedStore
      }
    );

    const dailyInput = screen.getByLabelText(/daily practice question target/i);
    await user.clear(dailyInput);
    await user.type(dailyInput, "5");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));

    expect(sharedStore.getState().goals.dailyPracticeGoal).toBe(5);
    settingsRender.unmount();

    renderWithProviders(<Dashboard currentUser={student} />, {
      store: sharedStore,
      user: student
    });

    await waitFor(() => {
      expect(screen.getByText("1 / 5 questions")).toBeInTheDocument();
      expect(screen.getByText("4 questions remaining")).toBeInTheDocument();
    });

    jest.restoreAllMocks();
  });
});
