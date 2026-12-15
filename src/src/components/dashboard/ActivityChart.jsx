import React, { useState } from "react";

const ActivityChart = React.memo(function ActivityChart({
  weeklyActivity = [],
  monthlyActivity = [],
  topicAccuracy = [],
  interviewTrend = [],
  streak = 0
}) {
  const [range, setRange] = useState("weekly");
  const [metricView, setMetricView] = useState("activity");

  const activeSeries = range === "monthly" ? monthlyActivity : weeklyActivity;
  const maxCount = Math.max(1, ...activeSeries.map((d) => d.count || 0));

  return (
    <div className="dashboard-panel-card activity-card">
      <div className="panel-header-row" style={{ flexWrap: "wrap", gap: 10 }}>
        <div className="panel-title-group">
          <h3>📈 Learning &amp; Performance Analytics</h3>
          <p>
            {metricView === "activity"
              ? range === "weekly"
                ? "Your last 7 days of recorded activity"
                : "Your last 30 days of recorded activity"
              : metricView === "topics"
              ? "Topic-wise practice accuracy from your submissions"
              : "Recent mock interview performance trend"}
          </p>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span className="activity-streak">🔥 {streak} day streak</span>
        </div>
      </div>

      <div className="dashboard-chart-controls">
        <div className="dashboard-pill-group" role="tablist" aria-label="Analytics view">
          <button
            type="button"
            role="tab"
            aria-selected={metricView === "activity"}
            className={`topic-category-pill ${metricView === "activity" ? "active" : ""}`}
            onClick={() => setMetricView("activity")}
          >
            Activity
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={metricView === "topics"}
            className={`topic-category-pill ${metricView === "topics" ? "active" : ""}`}
            onClick={() => setMetricView("topics")}
          >
            Topic Accuracy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={metricView === "interviews"}
            className={`topic-category-pill ${metricView === "interviews" ? "active" : ""}`}
            onClick={() => setMetricView("interviews")}
          >
            Interview Trend
          </button>
        </div>

        {metricView === "activity" && (
          <div className="dashboard-pill-group" role="group" aria-label="Time range">
            <button
              type="button"
              className={`topic-category-pill ${range === "weekly" ? "active" : ""}`}
              onClick={() => setRange("weekly")}
            >
              Weekly
            </button>
            <button
              type="button"
              className={`topic-category-pill ${range === "monthly" ? "active" : ""}`}
              onClick={() => setRange("monthly")}
            >
              Monthly
            </button>
          </div>
        )}
      </div>

      {metricView === "activity" && (
        <>
          {activeSeries.every((d) => d.count === 0) ? (
            <div className="empty-state-box" style={{ marginTop: 12 }}>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                No activity recorded in this {range} window yet. Solve a problem or complete an interview to populate your chart.
              </p>
            </div>
          ) : (
            <div
              className={`weekly-activity-chart ${range === "monthly" ? "monthly-mode" : ""}`}
              role="img"
              aria-label={`${range} learning activity chart`}
            >
              {activeSeries.map((day, idx) => {
                const heightPx = day.active
                  ? Math.max(22, Math.round((day.count / maxCount) * 86))
                  : 12;
                const showLabel = range === "weekly" || idx % 5 === 0 || idx === activeSeries.length - 1;
                return (
                  <div className="activity-day" key={day.key}>
                    <div
                      className={`activity-bar ${day.active ? "is-active" : ""}`}
                      style={{ height: `${heightPx}px` }}
                      title={`${day.key}: ${day.count} ${day.count === 1 ? "activity" : "activities"}`}
                    />
                    <span>{showLabel ? day.label : ""}</span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="activity-legend">
            <span className="legend-dot" /> Active day
            <span className="legend-dot legend-dot-muted" /> Rest day
          </div>
        </>
      )}

      {metricView === "topics" && (
        <div className="dashboard-bars-list">
          {topicAccuracy.length === 0 ? (
            <div className="empty-state-box">
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Submit coding solutions in the Practice Library to view topic-wise accuracy.
              </p>
            </div>
          ) : (
            topicAccuracy.slice(0, 6).map((item) => (
              <div key={item.topic} className="dashboard-bar-row">
                <div className="dashboard-bar-labels">
                  <strong>{item.topic}</strong>
                  <span>
                    {item.passed}/{item.total} ({item.accuracy}%)
                  </span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${item.accuracy}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {metricView === "interviews" && (
        <div className="dashboard-bars-list">
          {interviewTrend.length === 0 ? (
            <div className="empty-state-box">
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Complete mock interviews to visualize your interview performance trend.
              </p>
            </div>
          ) : (
            interviewTrend.map((item) => (
              <div key={item.id} className="dashboard-bar-row">
                <div className="dashboard-bar-labels">
                  <strong>{item.label}</strong>
                  <span>
                    {item.value}% ({item.metricType})
                  </span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
});

export default ActivityChart;
