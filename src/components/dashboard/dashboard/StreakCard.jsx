import React from "react";

const StreakCard = React.memo(function StreakCard({
  streak = 0,
  activeDaysCount = 0,
  streakInsights = null
}) {
  const longestStreak = Math.max(streak, streakInsights?.longestStreak || 0);
  const totalDays = Math.max(activeDaysCount, streakInsights?.totalActiveDays || 0);
  const thisWeekActions = streakInsights?.thisWeekActions ?? 0;
  const activeDaysThisWeek = streakInsights?.activeDaysThisWeek ?? 0;
  const consistencyPct = streakInsights?.weeklyConsistencyPercent ?? 0;
  const last7Days = Array.isArray(streakInsights?.last7Days) ? streakInsights.last7Days : [];

  return (
    <div className="dashboard-panel-card streak-enhanced-card">
      <div className="panel-header-row" style={{ marginBottom: 10 }}>
        <div className="panel-title-group">
          <h3>Consistency &amp; Learning Streak</h3>
          <p>Real daily momentum derived from recorded coding &amp; interview sessions</p>
        </div>
        <span className="tag-pill" style={{ color: streak >= 7 ? "#10b981" : "var(--cyan)" }}>
          {streak >= 7 ? "7+ Day Streak" : `${consistencyPct}% Weekly`}
        </span>
      </div>

      <div className="streak-metrics-grid">
        <div className="streak-metric-tile">
          <span className="streak-tile-label">Current Streak</span>
          <strong className="streak-tile-val">
            {streak} {streak === 1 ? "day" : "days"}
          </strong>
        </div>
        <div className="streak-metric-tile">
          <span className="streak-tile-label">Longest Streak</span>
          <strong className="streak-tile-val">
            {longestStreak} {longestStreak === 1 ? "day" : "days"}
          </strong>
        </div>
        <div className="streak-metric-tile">
          <span className="streak-tile-label">This Week</span>
          <strong className="streak-tile-val">
            {thisWeekActions} {thisWeekActions === 1 ? "action" : "actions"}
          </strong>
        </div>
      </div>

      <div className="streak-footer-meta">
        <span>{totalDays} total active {totalDays === 1 ? "day" : "days"} logged</span>
        <span>{activeDaysThisWeek} / 7 days active this week</span>
      </div>

      {last7Days.length > 0 && (
        <div className="streak-week-tracker" aria-label="Last 7 days activity tracker">
          {last7Days.map((day) => (
            <div
              key={day.key}
              className={`streak-day-chip ${day.count > 0 ? "active" : ""}`}
              title={`${day.label}: ${day.count} ${day.count === 1 ? "activity" : "activities"}`}
            >
              <span className="streak-day-dot" aria-hidden="true">
                {day.count > 0 ? "✓" : ""}
              </span>
              <span className="streak-day-label">{day.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default StreakCard;
