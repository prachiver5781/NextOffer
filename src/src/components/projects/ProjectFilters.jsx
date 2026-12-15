import React from "react";
import { PROJECT_STATUSES } from "../../utils/projectUtils";

const ProjectFilters = React.memo(function ProjectFilters({
  searchQuery,
  onSearchChange,
  selectedTech,
  onTechChange,
  technologies = [],
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
  onResetFilters
}) {
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedTech !== "All" ||
    selectedStatus !== "All" ||
    sortBy !== "newest";

  return (
    <div className="project-filters-card">
      <div className="project-filters-grid">
        <div className="form-field-group">
          <label htmlFor="project-search-input">Search Projects</label>
          <input
            id="project-search-input"
            type="search"
            className="custom-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by project title..."
          />
        </div>

        <div className="form-field-group">
          <label htmlFor="project-tech-filter">Filter by Technology</label>
          <select
            id="project-tech-filter"
            className="custom-input"
            value={selectedTech}
            onChange={(e) => onTechChange(e.target.value)}
          >
            <option value="All">All Technologies</option>
            {technologies.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field-group">
          <label htmlFor="project-status-filter">Filter by Status</label>
          <select
            id="project-status-filter"
            className="custom-input"
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field-group">
          <label htmlFor="project-sort-select">Sort by Date / Name</label>
          <select
            id="project-sort-select"
            className="custom-input"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div style={{ marginTop: "10px", display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="view-code-btn"
            style={{ fontSize: "12px" }}
            onClick={onResetFilters}
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
});

export default ProjectFilters;
