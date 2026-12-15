import React from "react";

const SkillCard = React.memo(function SkillCard({
  skill,
  onEdit,
  onDelete,
  onToggleResumeSync
}) {
  const isSynced = skill.syncToResume !== false;

  return (
    <div
      className={`skill-chip-item ${isSynced ? "synced" : ""}`}
      title={`${skill.category} · ${skill.level} (Self-assessed)`}
    >
      <span className="skill-chip-name">{skill.name}</span>
      {skill.level && (
        <span className={`skill-chip-level level-${skill.level.toLowerCase()}`}>
          {skill.level}
        </span>
      )}
      <button
        type="button"
        className={`skill-chip-sync ${isSynced ? "active" : ""}`}
        onClick={() => onToggleResumeSync(skill.id)}
        aria-label={`${isSynced ? "Included" : "Excluded"} ${skill.name} in Resume Builder`}
        title={isSynced ? "Synced to Resume Builder (click to toggle)" : "Excluded from Resume Builder"}
      >
        {isSynced ? "✓" : "○"}
      </button>
      <button
        type="button"
        className="skill-chip-icon-btn"
        onClick={() => onEdit(skill)}
        aria-label={`Edit ${skill.name}`}
        title={`Edit ${skill.name}`}
      >
        ✎
      </button>
      <button
        type="button"
        className="skill-chip-icon-btn danger"
        onClick={() => onDelete(skill.id)}
        aria-label={`Delete ${skill.name}`}
        title={`Remove ${skill.name}`}
      >
        ×
      </button>
    </div>
  );
});

export default SkillCard;
