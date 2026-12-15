import React from "react";
import { Link } from "react-router-dom";

function normalizeGoalItem({ title, current = 0, target = 0, unit = "items" }) {
  const safeTarget = Math.max(0, Number(target) || 0);
  const safeCurrent = Math.max(0, Number(current) || 0);
  const percent = safeTarget > 0 ? Math.min(100, Math.round((safeCurrent / safeTarget) * 100)) : 0;
  const remaining = Math.max(0, safeTarget - safeCurrent);

  return {
    title,
    current: safeCurrent,
    target: safeTarget,
    percent,
    remaining,
    unit
  };
}

const DailyGoalCard = React.memo(function DailyGoalCard({
  dailyGoal,
  dailyPracticeGoal,
  focusGoal,
  weeklyGoal,
  effectiveDone,
  todayMinutes = 0,
  weeklyInterviewsDone = 0,
  remindersEnabled = true
}) {
  const practiceMetric = dailyPracticeGoal || normalizeGoalItem({
    title: "Daily Practice Goal",
    current: effectiveDone ?? dailyGoal?.done ?? 0,
    target: dailyGoal?.target ?? 2,
    unit: (dailyGoal?.target ?? 2) === 1 ? "question" : "questions"
  });

  const timeMetric = focusGoal || normalizeGoalItem({
    title: "Daily Focus Time Goal",
    current: todayMinutes,
    target: dailyGoal?.timeTargetMinutes ?? 30,
    unit: "mins"
  });

  const interviewMetric = weeklyGoal || normalizeGoalItem({
    title: "Weekly Mock Interview Goal",
    current: weeklyInterviewsDone,
    target: dailyGoal?.weeklyInterviewTarget ?? 2,
    unit: (dailyGoal?.weeklyInterviewTarget ?? 2) === 1 ? "interview" : "interviews"
  });

  const goalItems = [practiceMetric, timeMetric, interviewMetric];

  return (
    <div className="dashboard-panel-card daily-goal-card">
      <div className="panel-header-row" style={{ marginBottom: 12 }}>
        <div className="panel-title-group">
          <h3>Daily &amp; Weekly Learning Goals</h3>
          <p>Live progress against your Settings targets</p>
        </div>
        <Link
          to="/settings#learning-preferences"
          className="panel-link-text"
          aria-label="Manage Goals in Settings"
        >
          ⚙ Manage Goals →
        </Link>
      </div>

      <div className="goals-readonly-list">
        {goalItems.map((goal) => (
          <div key={goal.title} className="goal-readonly-row">
            <div className="goal-readonly-top">
              <strong className="goal-readonly-title">{goal.title}</strong>
              <span className="goal-readonly-pct">{goal.percent}%</span>
            </div>

            <div
              className="goal-progress-track"
              role="progressbar"
              aria-label={goal.title}
              aria-valuenow={goal.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="goal-progress-fill" style={{ width: `${goal.percent}%` }} />
            </div>

            <div className="goal-readonly-meta">
              <span>
                {goal.current} / {goal.target} {goal.unit}
              </span>
              <span>
                {goal.target === 0
                  ? "Target not set"
                  : goal.remaining === 0
                  ? "Target completed ✓"
                  : `${goal.remaining} ${goal.unit} remaining`}
              </span>
            </div>
          </div>
        ))}
      </div>

      {remindersEnabled && practiceMetric.remaining > 0 && (
        <p className="goal-reminder">
          {practiceMetric.remaining} more {practiceMetric.remaining === 1 ? "question" : "questions"} today to stay on track.
        </p>
      )}
    </div>
  );
});

export default DailyGoalCard;
