import React from "react";
import { Link } from "react-router-dom";

const RoadmapCard = React.memo(function RoadmapCard({
  career,
  progressPercent = 0,
  isTarget = false,
  onSetTarget,
  onRemoveTarget
}) {
  const externalRoadmapUrl = career.roadmap?.startsWith("http")
    ? career.roadmap
    : career.roadmap?.startsWith("/")
    ? `https://roadmap.sh${career.roadmap}`
    : "";

  return (
    <article className={`career-card ${isTarget ? "is-target-roadmap" : ""}`}>
      <div className="career-icon" aria-hidden="true">{career.icon}</div>

      <h2>{career.title}</h2>
      <p>{career.description}</p>

      <div className="career-skills">
        <strong>Skills to explore</strong>
        <p>{career.skills}</p>
      </div>

      <div style={{ margin: "10px 0 12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
          <span style={{ color: "var(--text-muted)" }}>Your progress</span>
          <strong style={{ color: "var(--cyan)" }}>{progressPercent}%</strong>
        </div>
        <div className="progress-bar-track" style={{ height: 6 }}>
          <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="career-actions">
        <Link
          to={`/careers/${encodeURIComponent(career.title)}`}
          className="roadmap-button"
        >
          Start Learning →
        </Link>

        {isTarget && onRemoveTarget ? (
          <button
            type="button"
            className="target-roadmap-btn remove"
            onClick={() => onRemoveTarget(career.title)}
            aria-label={`Remove ${career.title} target`}
          >
            <span>Remove Target</span>
            <span aria-hidden="true">×</span>
          </button>
        ) : (
          onSetTarget && (
            <button
              type="button"
              className="target-roadmap-btn"
              onClick={() => onSetTarget(career.title)}
              aria-label={`Set ${career.title} as target`}
            >
              <span>Set as Target</span>
              <span aria-hidden="true">◎</span>
            </button>
          )
        )}

        {career.projects && (
          <a
            href={career.projects}
            target="_blank"
            rel="noopener noreferrer"
            className="project-link"
          >
            <span>Explore Projects</span>
            <span aria-hidden="true">↗</span>
          </a>
        )}

        {externalRoadmapUrl && (
          <a
            href={externalRoadmapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="roadmap-button"
          >
            External Roadmap ↗
          </a>
        )}
      </div>
    </article>
  );
});

export default RoadmapCard;
