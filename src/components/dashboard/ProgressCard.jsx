import React from "react";

const ProgressCard = React.memo(function ProgressCard({
  title,
  subtitle,
  percentage = 0,
  actionLabel,
  onAction,
  emptyMessage
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));

  return (
    <div className="dashboard-panel-card">
      <div className="panel-header-row">
        <div className="panel-title-group">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <strong style={{ fontSize: 20, fontWeight: 800, color: "var(--cyan)" }}>
          {clamped}%
        </strong>
      </div>

      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={title}
        className="progress-bar-track"
        style={{ height: 9, margin: "12px 0" }}
      >
        <div className="progress-bar-fill" style={{ width: `${clamped}%` }} />
      </div>

      {clamped === 0 && emptyMessage && (
        <p style={{ fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 10px" }}>
          {emptyMessage}
        </p>
      )}

      {actionLabel && onAction && (
        <button type="button" className="btn-secondary-dark" onClick={onAction} style={{ fontSize: 12, padding: "6px 12px" }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
});

export default ProgressCard;
