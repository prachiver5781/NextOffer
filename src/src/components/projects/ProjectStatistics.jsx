import React from "react";

const ProjectStatistics = React.memo(function ProjectStatistics({ stats }) {
  const items = [
    { label: "Total Projects", value: stats.total, tone: "default" },
    { label: "Completed", value: stats.completed, tone: "success" },
    { label: "In Progress", value: stats.inProgress, tone: "info" },
    { label: "Planned", value: stats.planned, tone: "warning" },
    { label: "Selected for Resume", value: stats.includedInResume, tone: "accent" }
  ];

  return (
    <div className="project-stats-row">
      {items.map((item) => (
        <div key={item.label} className={`project-stat-pill tone-${item.tone}`}>
          <span className="project-stat-label">{item.label}</span>
          <strong className="project-stat-count">{item.value}</strong>
        </div>
      ))}
    </div>
  );
});

export default ProjectStatistics;
