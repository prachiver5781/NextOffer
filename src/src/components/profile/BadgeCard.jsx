import React, { useState } from "react";

const BadgeCard = React.memo(function BadgeCard({ badge }) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div
      className={`badge-card compact-badge-card ${badge.isUnlocked ? "unlocked" : "locked"}`}
      data-testid={`badge-${badge.id}`}
      title={`${badge.conditionText} (${badge.progressText})`}
    >
      <div className="badge-card-top">
        <div className="badge-card-icon">
          <span aria-hidden="true">{badge.icon}</span>
          {badge.isUnlocked ? (
            <span className="badge-status-pill unlocked">✓ Unlocked</span>
          ) : (
            <span className="badge-status-pill locked">🔒 Locked</span>
          )}
        </div>
        <div className="badge-card-title">{badge.name}</div>
        <div className="badge-card-desc">{badge.description}</div>
      </div>

      <div className="badge-card-footer">
        <button
          type="button"
          className="badge-detail-toggle"
          onClick={() => setShowDetail((v) => !v)}
          aria-expanded={showDetail}
        >
          {showDetail ? "Hide criteria" : "View criteria"}
        </button>

        {showDetail && (
          <div className="badge-detail-drawer">
            <div>{badge.conditionText}</div>
            <div className="badge-detail-progress">
              <span>{badge.progressText}</span>
              {badge.isUnlocked && badge.unlockedAt && (
                <span>
                  {new Date(badge.unlockedAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric"
                  })}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default BadgeCard;
