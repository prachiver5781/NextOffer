import React from "react";

const StatsCard = React.memo(function StatsCard({
  label,
  value,
  hint,
  icon = "📊",
  accent = "default",
  loading = false
}) {
  return (
    <div className={`dashboard-stat-card accent-${accent}`}>
      <div className="dashboard-stat-top">
        <span className="dashboard-stat-label">{label}</span>
        <span aria-hidden="true" className="dashboard-stat-icon">
          {icon}
        </span>
      </div>
      <strong className="dashboard-stat-value">
        {loading ? "…" : value}
      </strong>
      {hint && <span className="dashboard-stat-hint">{hint}</span>}
    </div>
  );
});

export default StatsCard;
