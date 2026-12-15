import React from "react";

const ProfileStatistics = React.memo(function ProfileStatistics({ stats }) {
  const cards = [
    { label: "Total Projects", value: stats.totalProjects, hint: "Portfolio projects" },
    { label: "Completed Projects", value: stats.completedProjects, hint: "Shipped & finished" },
    { label: "Technical Skills", value: stats.totalSkills, hint: "Self-listed skills" },
    { label: "Resume Completion", value: `${stats.resumeCompletion}%`, hint: "Completeness score" },
    { label: "Practice Solved", value: stats.practiceSolved, hint: "Unique coding problems" },
    { label: "Mock Interviews", value: stats.mockInterviews, hint: "Completed sessions" },
    { label: "Best Roadmap", value: `${stats.roadmapProgress}%`, hint: "Career track progress" },
    { label: "Unlocked Badges", value: `${stats.unlockedBadges}/${stats.totalBadges}`, hint: "Earned milestones" }
  ];

  return (
    <div className="dashboard-panel-card" style={{ marginBottom: "24px" }}>
      <div className="panel-header-row" style={{ marginBottom: "14px" }}>
        <div className="panel-title-group">
          <h3>Activity & Readiness Statistics</h3>
          <p>Live metrics calculated directly from your profile, projects, resume, and practice activity.</p>
        </div>
      </div>

      <div className="profile-stats-grid">
        {cards.map((item) => (
          <div key={item.label} className="profile-stat-card">
            <span className="profile-stat-label">{item.label}</span>
            <strong className="profile-stat-value">{item.value}</strong>
            <span className="profile-stat-hint">{item.hint}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

export default ProfileStatistics;
