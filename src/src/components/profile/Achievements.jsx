import React, { useState, useMemo, useEffect } from "react";
import BadgeCard from "./BadgeCard";

const BADGES_PER_PAGE = 6;

const Achievements = React.memo(function Achievements({ badges = [], milestones = [] }) {
  const [badgeView, setBadgeView] = useState("badges");
  const [filterMode, setFilterMode] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const unlockedCount = useMemo(
    () => badges.filter((b) => b.isUnlocked).length,
    [badges]
  );

  const visibleBadges = useMemo(() => {
    if (filterMode === "unlocked") return badges.filter((b) => b.isUnlocked);
    if (filterMode === "locked") return badges.filter((b) => !b.isUnlocked);
    return badges;
  }, [badges, filterMode]);

  const totalPages = Math.max(1, Math.ceil(visibleBadges.length / BADGES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterMode, badges.length]);

  const paginatedBadges = useMemo(() => {
    const start = (safePage - 1) * BADGES_PER_PAGE;
    return visibleBadges.slice(start, start + BADGES_PER_PAGE);
  }, [visibleBadges, safePage]);

  return (
    <div className="dashboard-panel-card" style={{ marginBottom: 20 }}>
      <div className="panel-header-row" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <div className="panel-title-group">
          <h3>Achievements &amp; Badges</h3>
          <p>Automatically unlocked from your profile, coding submissions, projects, and interviews.</p>
        </div>
        <span className="tag-pill" style={{ color: "#10b981", borderColor: "rgba(16, 185, 129, 0.3)" }}>
          {unlockedCount} / {badges.length} Unlocked
        </span>
      </div>

      <div className="badges-toggle-nav">
        <button
          type="button"
          className={`badges-toggle-btn ${badgeView === "badges" ? "active" : ""}`}
          onClick={() => setBadgeView("badges")}
        >
          Badges ({unlockedCount}/{badges.length})
        </button>
        <button
          type="button"
          className={`badges-toggle-btn ${badgeView === "milestones" ? "active" : ""}`}
          onClick={() => setBadgeView("milestones")}
        >
          Milestones ({milestones.filter((m) => m.isComplete).length}/{milestones.length})
        </button>
      </div>

      {badgeView === "badges" ? (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
            {["all", "unlocked", "locked"].map((mode) => (
              <button
                key={mode}
                type="button"
                className={`topic-category-pill ${filterMode === mode ? "active" : ""}`}
                onClick={() => {
                  setFilterMode(mode);
                  setCurrentPage(1);
                }}
              >
                {mode === "all"
                  ? `All (${badges.length})`
                  : mode === "unlocked"
                  ? `Unlocked (${unlockedCount})`
                  : `Locked (${badges.length - unlockedCount})`}
              </button>
            ))}
          </div>

          {visibleBadges.length === 0 ? (
            <div className="empty-state-box">
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                No badges match this filter yet.
              </p>
            </div>
          ) : (
            <>
              <div className="badges-grid">
                {paginatedBadges.map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="pagination-controls badge-pagination" aria-label="Badge pagination">
                  <button
                    type="button"
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                  >
                    ← Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`pagination-page-btn ${safePage === pageNum ? "active" : ""}`}
                      onClick={() => setCurrentPage(pageNum)}
                      aria-current={safePage === pageNum ? "page" : undefined}
                      aria-label={`Page ${pageNum}`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </>
      ) : (
        <div className="milestones-list">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`milestone-item-card ${m.isComplete ? "completed" : ""}`}
            >
              <div className="milestone-header-row">
                <div>
                  <span className="badge-tag-purple" style={{ fontSize: 10, padding: "2px 8px", marginBottom: 4 }}>
                    {m.level}
                  </span>
                  <h4 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-main)", marginTop: 2 }}>
                    {m.title}
                  </h4>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: m.isComplete ? "#10b981" : "var(--cyan)" }}>
                  {m.isComplete ? "Completed ✓" : `${m.progress}%`}
                </span>
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                {m.description}
              </p>
              <div className="milestone-track">
                <div
                  className="milestone-fill"
                  style={{
                    width: `${m.progress}%`,
                    background: m.isComplete
                      ? "linear-gradient(90deg, #10b981, #06b6d4)"
                      : "linear-gradient(90deg, #6366f1, #3b82f6)"
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-subtle)", marginTop: 4 }}>
                <span>{m.metricText}</span>
                <span>{m.isComplete ? "Target reached" : `${100 - m.progress}% remaining`}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default Achievements;
