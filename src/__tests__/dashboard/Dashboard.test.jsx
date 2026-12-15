import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Dashboard from "../../Dashboard";
import StatsCard from "../../components/dashboard/StatsCard";
import DailyGoalCard from "../../components/dashboard/DailyGoalCard";
import ActivityChart from "../../components/dashboard/ActivityChart";
import ActivityHeatmap from "../../components/dashboard/ActivityHeatmap";
import ProgressCard from "../../components/dashboard/ProgressCard";
import StreakCard from "../../components/dashboard/StreakCard";
import PreparationProgressCard from "../../components/dashboard/PreparationProgressCard";
import {
  calculatePracticeAccuracy,
  calculateDashboardStats,
  calculatePreparationProgress,
  getActivitySeries,
  loadDailyGoalState
} from "../../utils/dashboardUtils";
import { calculateStreak } from "../../hooks";
import { Routes, Route } from "react-router-dom";
import { createTestUser, renderWithProviders } from "../../testUtils/renderWithProviders";
import { updateLearningGoals } from "../../store/slices/goalsSlice";

describe("Prachi Dashboard Utilities & Components", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("calculates practice accuracy, streak, weekly/monthly series, and preparation progress accurately", () => {
    const subs = [
      { id: "1", questionId: "q1", status: "Accepted", topicTitle: "Arrays" },
      { id: "2", questionId: "q2", status: "Wrong Answer", topicTitle: "Arrays" }
    ];
    expect(calculatePracticeAccuracy(subs)).toBe(50);
    expect(calculatePracticeAccuracy([])).toBe(0);

    const today = new Date().toISOString().split("T")[0];
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split("T")[0];
    expect(calculateStreak([yesterday, today])).toBe(2);

    const weekly = getActivitySeries({ [today]: 3 }, 7);
    const monthly = getActivitySeries({ [today]: 3 }, 30);
    expect(weekly).toHaveLength(7);
    expect(monthly).toHaveLength(30);
    expect(weekly[6].count).toBe(3);

    const prep = calculatePreparationProgress({
      distinctSolved: 5,
      mockInterviewsCompleted: 1,
      roadmapPercent: 50,
      dailyGoalDone: 2,
      dailyGoalTarget: 2,
      streak: 3,
      profilePercent: 80,
      resumePercent: 80
    });
    expect(prep.score).toBeGreaterThan(0);
    expect(prep.score).toBeLessThanOrEqual(100);
    expect(prep.breakdown).toHaveLength(5);
  });

  test("resets daily goal on new local date while preserving previous day history", () => {
    const user = createTestUser({ id: "u_goal" });
    localStorage.setItem(
      "nextoffer_daily_goal_u_goal",
      JSON.stringify({
        target: 4,
        done: 3,
        date: "2020-01-01",
        history: {}
      })
    );
    const resetGoal = loadDailyGoalState(user);
    expect(resetGoal.done).toBe(0);
    expect(resetGoal.target).toBe(4);
    expect(resetGoal.history["2020-01-01"]).toEqual({ done: 3, target: 4 });
  });

  test("renders tested Dashboard component set including empty, loading, and read-only goal states", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <div>
          <StatsCard label="Solved" value={5} loading />
          <StatsCard label="Accuracy" value="80%" hint="Real data" />
          <DailyGoalCard
            dailyGoal={{ target: 2, done: 1, timeTargetMinutes: 30, weeklyInterviewTarget: 2 }}
            effectiveDone={1}
            todayMinutes={10}
            weeklyInterviewsDone={1}
          />
          <ActivityChart
            weeklyActivity={[{ key: "2026-12-09", label: "Wed", count: 2, active: true }]}
            monthlyActivity={[{ key: "2026-12-09", label: "Dec 9", count: 2, active: true }]}
            topicAccuracy={[]}
            interviewTrend={[]}
            streak={2}
          />
          <ActivityHeatmap
            heatmapDays={[{ key: "2026-12-09", formattedDate: "Dec 9, 2026", count: 2, level: 2 }]}
          />
          <ProgressCard title="Roadmap" percentage={0} emptyMessage="Start a roadmap" />
          <StreakCard streak={4} activeDaysCount={6} />
          <PreparationProgressCard
            preparationProgress={calculatePreparationProgress({ distinctSolved: 0 })}
          />
        </div>
      </MemoryRouter>
    );

    expect(screen.getByText("…")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("Start a roadmap")).toBeInTheDocument();
    expect(screen.getByText(/6 total active days logged/i)).toBeInTheDocument();

    // Read-only goals display & Manage Goals navigation link without inline selects
    expect(screen.getByText("1 / 2 questions")).toBeInTheDocument();
    expect(screen.getByText("1 questions remaining")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /manage goals in settings/i })).toHaveAttribute(
      "href",
      "/settings#learning-preferences"
    );

    // Switch Weekly -> Monthly
    await user.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByRole("img", { name: /monthly learning activity chart/i })).toBeInTheDocument();

    // Switch to Topic Accuracy empty state
    await user.click(screen.getByRole("tab", { name: /topic accuracy/i }));
    expect(screen.getByText(/submit coding solutions/i)).toBeInTheDocument();

    // Heatmap cell interaction
    await user.click(screen.getByRole("button", { name: /dec 9, 2026: 2 activities/i }));
    expect(screen.getByText(/2 recorded activities/i)).toBeInTheDocument();
  });

  test("Dashboard reads Redux goals live, handles missing user data safely, and navigates via Manage Goals", async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ slip: { advice: "Practice daily." } })
    });

    const student = createTestUser({
      id: "u_dash",
      submissions: [
        {
          id: "s1",
          questionId: "arr-1",
          questionTitle: "Two Sum",
          topicTitle: "Arrays",
          status: "Accepted",
          submittedAt: new Date().toISOString()
        }
      ]
    });

    // Handles null user without crashing
    const nullRender = renderWithProviders(<Dashboard currentUser={null} />);
    expect(screen.getByText(/welcome back, student/i)).toBeInTheDocument();
    nullRender.unmount();

    const { store } = renderWithProviders(
      <Routes>
        <Route path="/dashboard" element={<Dashboard currentUser={student} />} />
        <Route path="/settings" element={<div>Settings Preferences Target</div>} />
      </Routes>,
      { route: "/dashboard", user: student }
    );

    await waitFor(() => {
      expect(screen.getByText("1 / 2 questions")).toBeInTheDocument();
    });

    // Redux update reflects live on Dashboard
    store.dispatch(
      updateLearningGoals({
        user: student,
        preferences: { dailyPracticeGoal: 4, weeklyInterviewGoal: 3 }
      })
    );
    await waitFor(() => {
      expect(screen.getByText("1 / 4 questions")).toBeInTheDocument();
      expect(screen.getByText("3 questions remaining")).toBeInTheDocument();
    });

    // Clicking Manage Goals link navigates to Settings
    await user.click(screen.getByRole("link", { name: /manage goals in settings/i }));
    expect(screen.getByText("Settings Preferences Target")).toBeInTheDocument();

    const stats = calculateDashboardStats(student);
    expect(stats.distinctSolved).toBe(1);
    jest.restoreAllMocks();
  });
});
