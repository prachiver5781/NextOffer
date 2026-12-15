import React, { useMemo, useState } from "react";

const ActivityHeatmap = React.memo(function ActivityHeatmap({ heatmapDays = [] }) {
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, activeTotal, activeDaysCount } = useMemo(() => {
    const safeDays = Array.isArray(heatmapDays) ? heatmapDays : [];
    const total = safeDays.reduce((sum, d) => sum + (d.count || 0), 0);
    const activeCount = safeDays.filter((d) => (d.count || 0) > 0).length;

    const groupedWeeks = [];
    for (let i = 0; i < safeDays.length; i += 7) {
      const slice = safeDays.slice(i, i + 7);
      const first = slice[0];
      const month =
        first?.formattedDate?.split(" ")[0] ||
        (first?.key ? new Date(`${first.key}T00:00:00`).toLocaleDateString("en-US", { month: "short" }) : "");
      const prevMonth = groupedWeeks.length > 0 ? groupedWeeks[groupedWeeks.length - 1].month : "";
      groupedWeeks.push({
        id: first?.key || `wk_${i}`,
        month,
        showMonthLabel: month && month !== prevMonth,
        days: slice
      });
    }

    return {
      weeks: groupedWeeks,
      activeTotal: total,
      activeDaysCount: activeCount
    };
  }, [heatmapDays]);

  return (
    <div className="dashboard-panel-card heatmap-compact-card">
      <div className="panel-header-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <div className="panel-title-group">
          <h3>Learning Activity Heatmap</h3>
          <p>
            Last {heatmapDays.length || 84} days · {activeTotal} actions across {activeDaysCount}{" "}
            {activeDaysCount === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="heatmap-legend" aria-label="Activity intensity legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className={`heatmap-cell level-${lvl}`} aria-hidden="true" />
          ))}
          <span>More</span>
        </div>
      </div>

      {heatmapDays.length === 0 ? (
        <div className="empty-state-box" style={{ marginTop: 10 }}>
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>
            No recorded activity history yet.
          </p>
        </div>
      ) : (
        <div className="heatmap-body-layout">
          <div className="heatmap-scroll-container">
            <div className="heatmap-months-row" aria-hidden="true">
              {weeks.map((wk) => (
                <span key={`lbl_${wk.id}`} className="heatmap-month-cell">
                  {wk.showMonthLabel ? wk.month : ""}
                </span>
              ))}
            </div>
            <div className="heatmap-weeks-grid" role="grid" aria-label="Learning activity heatmap">
              {weeks.map((wk) => (
                <div key={wk.id} className="heatmap-week-column" role="row">
                  {wk.days.map((day) => (
                    <button
                      key={day.key}
                      type="button"
                      className={`heatmap-cell level-${day.level} ${
                        selectedDay?.key === day.key ? "selected" : ""
                      }`}
                      onClick={() => setSelectedDay(day)}
                      onMouseEnter={() => setSelectedDay(day)}
                      aria-label={`${day.formattedDate}: ${day.count} ${
                        day.count === 1 ? "activity" : "activities"
                      }`}
                      title={`${day.formattedDate}: ${day.count} ${
                        day.count === 1 ? "activity" : "activities"
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <aside className="heatmap-compact-summary" role="status">
            <div className="heatmap-summary-metrics">
              <div>
                <span className="heatmap-summary-label">Total actions</span>
                <strong className="heatmap-summary-val">{activeTotal}</strong>
              </div>
              <div>
                <span className="heatmap-summary-label">Active days</span>
                <strong className="heatmap-summary-val">{activeDaysCount}</strong>
              </div>
            </div>
            <div className="heatmap-selection-readout">
              {selectedDay ? (
                <span>
                  <strong>{selectedDay.formattedDate}</strong>: {selectedDay.count}{" "}
                  {selectedDay.count === 1 ? "recorded activity" : "recorded activities"}
                </span>
              ) : (
                <span>Select or hover a cell to inspect that day&apos;s activity.</span>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
});

export default ActivityHeatmap;
