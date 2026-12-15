import React, { Suspense, useMemo, useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { dailyChallenge } from "./data";
import { topics } from "./data/topics";
import { useTimeTracker } from "./hooks";
import DailyAdviceWidget from "./components/DailyAdviceWidget";
import ProfessionalLinksBar from "./components/ProfessionalLinksBar";
import StatsCard from "./components/dashboard/StatsCard";
import DailyGoalCard from "./components/dashboard/DailyGoalCard";
import ActivityHeatmap from "./components/dashboard/ActivityHeatmap";
import StreakCard from "./components/dashboard/StreakCard";
import PreparationProgressCard from "./components/dashboard/PreparationProgressCard";
import { isPracticeSubmissionSuccessful } from "./utils/dashboardUtils";
import { getActiveRoadmap } from "./utils/roadmapUtils";
import { hydrateGoalsForUser } from "./store/slices/goalsSlice";
import { syncProgressFromUser, setTodayFocusSeconds } from "./store/slices/progressSlice";
import {
  selectGoalsState,
  selectDailyGoalProgress,
  selectDailyFocusGoalProgress,
  selectWeeklyGoalProgress,
  selectDashboardAnalytics
} from "./store/selectors/progressSelectors";

const ActivityChart = React.lazy(() => import("./components/dashboard/ActivityChart"));

export default function Dashboard({ currentUser }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userKey = currentUser?.id || currentUser?.email || "guest";
  const { todaySeconds, totalFormattedShort } = useTimeTracker(userKey);

  useEffect(() => {
    dispatch(hydrateGoalsForUser({ user: currentUser }));
    dispatch(syncProgressFromUser({ user: currentUser, todaySeconds }));
  }, [currentUser, dispatch]);

  useEffect(() => {
    dispatch(setTodayFocusSeconds(todaySeconds));
  }, [todaySeconds, dispatch]);

  const goalsState = useSelector(selectGoalsState);
  const dailyPracticeGoal = useSelector(selectDailyGoalProgress);
  const focusGoal = useSelector(selectDailyFocusGoalProgress);
  const weeklyGoal = useSelector(selectWeeklyGoalProgress);
  const stats = useSelector(selectDashboardAnalytics);

  const [recentlyViewed, setRecentlyViewed] = useState([]);
  useEffect(() => {
    const storageKey = `nextoffer_recently_viewed_${userKey}`;
    try {
      setRecentlyViewed(JSON.parse(localStorage.getItem(storageKey) || "[]"));
    } catch {
      setRecentlyViewed([]);
    }
  }, [userKey]);

  const userName = currentUser?.profile?.name || currentUser?.name || "Student";
  const firstName = userName.split(" ")[0];
  const submissions = useMemo(() => currentUser?.submissions || [], [currentUser?.submissions]);
  const profile = currentUser?.profile || {};
  const links = profile.links || {};
  const activeRoadmap = getActiveRoadmap(currentUser);

  const continueLearningItems = useMemo(() => {
    const solvedSet = new Set(
      submissions
        .filter(isPracticeSubmissionSuccessful)
        .flatMap((s) => [s.questionId, s.questionTitle?.toLowerCase()])
        .filter(Boolean)
    );

    return topics.slice(0, 3).map((t) => {
      const qs = t.questions || [];
      const doneCount = qs.filter(
        (q) => solvedSet.has(q.id) || solvedSet.has(q.title?.toLowerCase())
      ).length;
      const pct = qs.length > 0 ? Math.round((doneCount / qs.length) * 100) : 0;
      return {
        id: t.id,
        title: t.title,
        icon: t.type === "DSA" ? "🌲" : t.type === "React" ? "⚛️" : "⚡",
        progress: pct,
        doneCount,
        totalCount: qs.length
      };
    });
  }, [submissions]);

  const handleNavigate = useCallback((path) => navigate(path), [navigate]);

  return (
    <section className="dashboard-page">
      {/* Compact Welcome Header */}
      <header className="dashboard-top-banner">
        <div className="dashboard-top-copy">
          <h1>Welcome back, {firstName}</h1>
          <p>
            Track your coding practice, interview readiness, roadmap milestones, and daily learning goals.
          </p>
        </div>

        <div className="dashboard-top-actions">
          <ProfessionalLinksBar links={links} />
          <div className="hero-btn-group">
            <button
              type="button"
              className="btn-primary-gradient"
              onClick={() => navigate("/topics")}
            >
              Start Coding →
            </button>
            <button
              type="button"
              className="btn-secondary-dark"
              onClick={() => navigate("/roadmap")}
            >
              Roadmap
            </button>
          </div>
        </div>
      </header>

      {/* Core Statistics Grid */}
      <div className="dashboard-stats-grid">
        <StatsCard
          label="Questions Attempted"
          value={stats.totalAttempted}
          hint="Total practice runs"
          icon="🧪"
        />
        <StatsCard
          label="Questions Solved"
          value={stats.distinctSolved}
          hint="Distinct solved"
          icon="✅"
        />
        <StatsCard
          label="Practice Accuracy"
          value={stats.totalAttempted > 0 ? `${stats.practiceAccuracy}%` : "0%"}
          hint={stats.totalAttempted > 0 ? "Execution results" : "No attempts yet"}
          icon="🎯"
        />
        <StatsCard
          label="Mock Interviews"
          value={stats.mockInterviewsCompleted}
          hint={
            stats.averageInterviewScore !== null
              ? `Avg objective: ${stats.averageInterviewScore}%`
              : "Pending assessment"
          }
          icon="🎤"
        />
        <StatsCard
          label="Roadmap Progress"
          value={`${stats.roadmapCompletionPercent}%`}
          hint={activeRoadmap ? `Target: ${activeRoadmap}` : "No active career target"}
          icon="🗺️"
        />
        <StatsCard
          label="Learning Time"
          value={totalFormattedShort}
          hint={`${stats.todayMinutes} min focused today`}
          icon="⏱️"
        />
      </div>

      {/* Goals (Read-Only + Manage Link) & Lazy Analytics Chart */}
      <div className="dashboard-two-col goal-activity-grid">
        <DailyGoalCard
          dailyPracticeGoal={dailyPracticeGoal}
          focusGoal={focusGoal}
          weeklyGoal={weeklyGoal}
          remindersEnabled={goalsState.remindersEnabled}
        />

        <Suspense
          fallback={
            <div className="dashboard-panel-card" style={{ padding: 24, textAlign: "center" }}>
              <p style={{ margin: 0, color: "var(--text-muted)" }}>Loading analytics charts...</p>
            </div>
          }
        >
          <ActivityChart
            weeklyActivity={stats.weeklyActivity}
            monthlyActivity={stats.monthlyActivity}
            topicAccuracy={stats.topicAccuracy}
            interviewTrend={stats.interviewTrend}
            streak={stats.streak}
          />
        </Suspense>
      </div>

      {/* Compact Heatmap, Streak & Preparation Progress */}
      <div className="dashboard-two-col dashboard-secondary-grid">
        <div className="dashboard-left-stack">
          <ActivityHeatmap heatmapDays={stats.heatmapDays} />
          <StreakCard
            streak={stats.streak}
            activeDaysCount={
              stats.streakInsights?.totalActiveDays ?? (currentUser?.activeDates || []).length
            }
            streakInsights={stats.streakInsights}
          />
        </div>

        <PreparationProgressCard
          preparationProgress={stats.preparationProgress}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Compact Profile Completion Prompt when incomplete */}
      {stats.profilePercent < 100 && (
        <div className="dashboard-compact-nudge">
          <div>
            <strong>Profile Completion: {stats.profilePercent}%</strong>
            <span>Add missing links or project details to complete your developer profile.</span>
          </div>
          <Link to="/profile" className="btn-secondary-dark" style={{ textDecoration: "none", fontSize: 12 }}>
            Complete Profile →
          </Link>
        </div>
      )}

      {/* Coding Focus: Daily Challenge + Continue Learning */}
      <div className="dashboard-two-col">
        <div className="dashboard-panel-card">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <h3>Daily Coding Challenge</h3>
              <p>Solve a curated problem to extend your streak</p>
            </div>
            <Link to="/topics" className="panel-link-text">
              View all →
            </Link>
          </div>

          <div className="daily-challenge-box">
            <div className="challenge-details">
              <div className="challenge-tags-top">
                <span className="difficulty-badge-easy">{dailyChallenge.difficulty}</span>
                <span className="challenge-sub-tag">DSA Spotlight</span>
              </div>
              <h4>{dailyChallenge.title}</h4>
              <p>{dailyChallenge.description}</p>
              <div className="tag-pills-row">
                {dailyChallenge.tags.slice(0, 3).map((tag) => (
                  <span className="tag-pill" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="challenge-action-circle"
              onClick={() => navigate("/topics/arrays")}
              title="Solve Problem"
              aria-label={`Solve ${dailyChallenge.title}`}
            >
              ➔
            </button>
          </div>
        </div>

        <div className="dashboard-panel-card">
          <div className="panel-header-row">
            <div className="panel-title-group">
              <h3>Continue Learning</h3>
              <p>Topic progress from your coding submissions</p>
            </div>
            <Link to="/topics" className="panel-link-text">
              Library →
            </Link>
          </div>

          <div className="continue-learning-list">
            {continueLearningItems.map((item) => (
              <div
                className="continue-learning-item"
                key={item.id}
                onClick={() => navigate(`/topics/${item.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/topics/${item.id}`);
                  }
                }}
              >
                <span className="cl-icon">{item.icon}</span>
                <div className="cl-progress-info">
                  <div className="cl-title-row">
                    <strong>{item.title}</strong>
                    <span>
                      {item.doneCount}/{item.totalCount} ({item.progress}%)
                    </span>
                  </div>
                  <div className="progress-bar-track">
                    <div className="progress-bar-fill" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
                <span className="cl-arrow">➔</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Recent Activity & Submissions */}
      <div className="dashboard-panel-card" style={{ marginTop: 16 }}>
        <div className="panel-header-row">
          <div className="panel-title-group">
            <h3>Recent Activity</h3>
            <p>Latest practice submissions and recently opened topics</p>
          </div>
          <Link to="/submissions" className="panel-link-text">
            View Submissions ({submissions.length}) →
          </Link>
        </div>

        {submissions.length === 0 && recentlyViewed.length === 0 ? (
          <p className="dashboard-empty-copy">
            No activity recorded yet. Solve your first challenge in the Practice Library to populate recent activity.
          </p>
        ) : (
          <div className="dashboard-recent-grid">
            {submissions.slice(-3).reverse().map((sub) => (
              <div key={sub.id} className="dashboard-recent-card">
                <div className="dashboard-recent-meta">
                  <span className="tag-pill">{sub.topicTitle || "DSA"}</span>
                  <span
                    className={
                      isPracticeSubmissionSuccessful(sub) ? "status-badge-accepted" : "tag-pill"
                    }
                  >
                    {sub.status}
                  </span>
                </div>
                <h4>{sub.questionTitle}</h4>
                <div className="dashboard-recent-footer">
                  <span>{sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : ""}</span>
                  <Link to="/submissions" className="panel-link-text">
                    Inspect →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <DailyAdviceWidget />
    </section>
  );
}
