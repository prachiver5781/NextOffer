import React, { useState } from "react";
import { parseTechnologies } from "../../utils/projectUtils";
import { isValidHttpUrl, normalizeExternalUrl } from "../../utils/validationUtils";

const ProjectCard = React.memo(function ProjectCard({
  project,
  onEdit,
  onDelete,
  onToggleResume
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const techList = parseTechnologies(project.technologies);

  const statusSlug = (project.status || "Completed").toLowerCase().replace(/\s+/g, "-");
  const dateLabel = [project.startDate, project.completionDate]
    .filter(Boolean)
    .join(" → ");

  const hasValidGithub = project.githubUrl && isValidHttpUrl(project.githubUrl);
  const hasValidLive = project.liveUrl && isValidHttpUrl(project.liveUrl);

  return (
    <article className="resume-item-card project-card-enhanced">
      <div className="resume-item-card-header">
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
            <h4 className="resume-item-title" style={{ margin: 0 }}>{project.name}</h4>
            <span className={`project-status-badge status-${statusSlug}`}>
              {project.status}
            </span>
            {project.category && (
              <span className="tag-pill" style={{ fontSize: "11px" }}>
                {project.category}
              </span>
            )}
          </div>

          {dateLabel && (
            <div className="resume-item-meta" style={{ marginBottom: "6px" }}>
              📅 {dateLabel}
            </div>
          )}

          <p className="resume-item-desc" style={{ margin: "4px 0 8px" }}>
            {project.shortDescription || project.description}
          </p>

          {project.detailedDescription && (
            <p className="resume-item-meta" style={{ marginBottom: "6px", lineHeight: 1.5 }}>
              {project.detailedDescription}
            </p>
          )}

          {project.keyFeatures && (
            <p className="resume-item-meta" style={{ marginBottom: "4px" }}>
              <strong>Features:</strong> {project.keyFeatures}
            </p>
          )}

          {project.learningOutcomes && (
            <p className="resume-item-meta" style={{ marginBottom: "8px" }}>
              <strong>Outcomes:</strong> {project.learningOutcomes}
            </p>
          )}

          {techList.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
              {techList.map((tech, idx) => (
                <span key={`${project.id}_tech_${idx}`} className="project-tech-tag">
                  {tech}
                </span>
              ))}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "12px", flexWrap: "wrap" }}>
            {hasValidGithub && (
              <a
                href={normalizeExternalUrl(project.githubUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="project-ext-link"
              >
                🐙 GitHub Repo ↗
              </a>
            )}
            {hasValidLive && (
              <a
                href={normalizeExternalUrl(project.liveUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="project-ext-link live"
              >
                🌐 Live Demo ↗
              </a>
            )}

            <label className="skill-sync-checkbox" style={{ marginLeft: "auto" }}>
              <input
                type="checkbox"
                checked={project.includeInResume !== false}
                onChange={() => onToggleResume(project.id)}
              />
              <span>Include in Resume</span>
            </label>
          </div>
        </div>

        <div className="resume-item-actions" style={{ flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="view-code-btn"
              onClick={() => {
                setConfirmingDelete(false);
                onEdit(project);
              }}
              aria-label={`Edit ${project.name}`}
            >
              ✏️ Edit
            </button>
            <button
              type="button"
              className="view-code-btn"
              style={{ color: "#f87171" }}
              onClick={() => setConfirmingDelete(true)}
              aria-label={`Delete ${project.name}`}
            >
              🗑️ Delete
            </button>
          </div>

          {confirmingDelete && (
            <div className="project-delete-confirm" role="alertdialog" aria-label={`Confirm delete ${project.name}`}>
              <span>Delete this project?</span>
              <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                <button
                  type="button"
                  className="view-code-btn"
                  style={{ fontSize: "11px", padding: "3px 8px" }}
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="project-confirm-delete-btn"
                  onClick={() => {
                    setConfirmingDelete(false);
                    onDelete(project.id);
                  }}
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
});

export default ProjectCard;
