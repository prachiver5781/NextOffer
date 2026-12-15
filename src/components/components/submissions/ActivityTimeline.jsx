import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { isAcceptedSubmissionStatus, normalizeSubmissionStatus } from "../../utils/practiceUtils";

const ACTIVITY_TYPES = [
  { id: "all", label: "All Activity" },
  { id: "coding", label: "Coding" },
  { id: "interview", label: "Interviews" },
  { id: "roadmap", label: "Roadmap" }
];

const ActivityTimeline = React.memo(function ActivityTimeline({
  practiceSubmissions = [],
  interviewSubmissions = [],
  roadmapActivities = []
}) {
  const [typeFilter, setTypeFilter] = useState("all");

  const timelineGroups = useMemo(() => {
    const events = [];

    for (const sub of practiceSubmissions) {
      const accepted = isAcceptedSubmissionStatus(sub.status);
      const statusLabel = normalizeSubmissionStatus(sub.status);
      const ts = Date.parse(sub.submittedAt || 0) || 0;
      const dateKey = ts
        ? new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
        : "Recorded Activity";

      events.push({
        id: `coding_${sub.id || sub.questionTitle}_${ts}`,
        type: "coding",
        timestamp: ts,
        dateKey,
        title: accepted
          ? `Completed ${sub.topicTitle || "coding"} question: ${sub.questionTitle}`
          : `Attempted ${sub.topicTitle || "coding"} question: ${sub.questionTitle}`,
        meta: `${sub.language || "JavaScript"} · ${statusLabel}`,
        actionLink: "/topics",
        actionLabel: "Practice",
        positive: accepted
      });
    }

    for (const item of interviewSubmissions) {
      const rawDate = item.completedAt || item.submittedAt || item.date;
      const ts = Date.parse(rawDate || 0) || 0;
      const dateKey = ts
        ? new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
        : "Recorded Activity";
      const scoreText =
        typeof item.objectiveScore === "number"
          ? `Score: ${item.objectiveScore}%`
          : `Completion: ${item.completionPercentage ?? 0}%`;

      events.push({
        id: `int_${item.id || item.category}_${ts}`,
        type: "interview",
        timestamp: ts,
        dateKey,
        title: `Completed ${item.category || "Technical"} mock interview`,
        meta: `${item.difficulty || "Standard"} · ${scoreText}`,
        actionLink: "/mock-interview",
        actionLabel: "Retry",
        positive: true
      });
    }

    for (const rm of roadmapActivities) {
      events.push({
        id: `rm_${rm.id}`,
        type: "roadmap",
        timestamp: rm.timestamp || 0,
        dateKey: rm.dateKey || "Roadmap Progress",
        title: rm.title,
        meta: rm.meta,
        actionLink: rm.actionLink || "/roadmap",
        actionLabel: "Open Track",
        positive: rm.positive
      });
    }

    const filtered =
      typeFilter === "all" ? events : events.filter((ev) => ev.type === typeFilter);

    const sorted = [...filtered].sort((a, b) => b.timestamp - a.timestamp);
    const groupsMap = new Map();
    for (const ev of sorted) {
      if (!groupsMap.has(ev.dateKey)) {
        groupsMap.set(ev.dateKey, []);
      }
      groupsMap.get(ev.dateKey).push(ev);
    }

    return Array.from(groupsMap.entries());
  }, [practiceSubmissions, interviewSubmissions, roadmapActivities, typeFilter]);

  return (
    <div className="dashboard-panel-card progress-timeline-panel">
      <div className="panel-header-row" style={{ marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
        <div className="panel-title-group">
          <h3>Activity Timeline</h3>
          <p>Chronological log of your coding attempts, mock interviews, and roadmap milestones.</p>
        </div>

        <div className="progress-filter-pills" role="group" aria-label="Filter timeline activity">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`topic-category-pill ${typeFilter === t.id ? "active" : ""}`}
              onClick={() => setTypeFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {timelineGroups.length === 0 ? (
        <div className="empty-state-box">
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-main)", fontWeight: 600 }}>
            No recorded activity for this filter yet
          </p>
          <p style={{ margin: "6px 0 14px", fontSize: 12.5, color: "var(--text-muted)" }}>
            Solve a practice problem, complete a mock interview, or finish a roadmap topic to see your timeline.
          </p>
          <Link to="/topics" className="btn-primary-gradient" style={{ textDecoration: "none" }}>
            Start Coding →
          </Link>
        </div>
      ) : (
        <div className="timeline-groups-list">
          {timelineGroups.map(([dateLabel, items]) => (
            <div key={dateLabel} className="timeline-date-group">
              <div className="timeline-date-heading">{dateLabel}</div>
              <div className="timeline-items-stack">
                {items.map((item) => (
                  <div key={item.id} className="timeline-compact-item">
                    <span className={`timeline-dot ${item.type}`} aria-hidden="true" />
                    <div className="timeline-item-copy">
                      <strong>{item.title}</strong>
                      <span>{item.meta}</span>
                    </div>
                    <Link to={item.actionLink} className="panel-link-text">
                      {item.actionLabel} →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default ActivityTimeline;
