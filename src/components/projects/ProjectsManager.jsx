import React, { useState, useMemo, useCallback } from "react";
import ProjectStatistics from "./ProjectStatistics";
import ProjectFilters from "./ProjectFilters";
import ProjectForm from "./ProjectForm";
import ProjectCard from "./ProjectCard";
import {
  normalizeProject,
  normalizeProjectsList,
  getAllProjectTechnologies,
  filterAndSortProjects,
  calculateProjectStatistics
} from "../../utils/projectUtils";

export default function ProjectsManager({ projects = [], onUpdateProjects }) {
  const normalizedProjects = useMemo(() => normalizeProjectsList(projects), [projects]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTech, setSelectedTech] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const stats = useMemo(
    () => calculateProjectStatistics(normalizedProjects),
    [normalizedProjects]
  );

  const availableTechnologies = useMemo(
    () => getAllProjectTechnologies(normalizedProjects),
    [normalizedProjects]
  );

  const visibleProjects = useMemo(
    () =>
      filterAndSortProjects(normalizedProjects, {
        search: searchQuery,
        technology: selectedTech,
        status: selectedStatus,
        sortBy
      }),
    [normalizedProjects, searchQuery, selectedTech, selectedStatus, sortBy]
  );

  const handleOpenAdd = useCallback(() => {
    setEditingProject(null);
    setIsFormOpen(true);
  }, []);

  const handleStartEdit = useCallback((project) => {
    setEditingProject(project);
    setIsFormOpen(true);
  }, []);

  const handleCancelForm = useCallback(() => {
    setEditingProject(null);
    setIsFormOpen(false);
  }, []);

  const handleSaveProject = useCallback(
    (formData) => {
      if (editingProject) {
        const updated = normalizedProjects.map((p) =>
          p.id === editingProject.id ? normalizeProject({ ...p, ...formData, id: p.id }) : p
        );
        onUpdateProjects(updated, `Updated project "${formData.name.trim()}".`);
      } else {
        const created = normalizeProject({
          ...formData,
          id: Date.now(),
          createdAt: new Date().toISOString().slice(0, 10)
        });
        onUpdateProjects([created, ...normalizedProjects], `Added project "${created.name}".`);
      }
      setEditingProject(null);
      setIsFormOpen(false);
    },
    [editingProject, normalizedProjects, onUpdateProjects]
  );

  const handleDeleteProject = useCallback(
    (projectId) => {
      const target = normalizedProjects.find((p) => p.id === projectId);
      const updated = normalizedProjects.filter((p) => p.id !== projectId);
      setEditingProject((prev) => {
        if (prev?.id === projectId) {
          setIsFormOpen(false);
          return null;
        }
        return prev;
      });
      onUpdateProjects(
        updated,
        target ? `Deleted project "${target.name}".` : "Project deleted."
      );
    },
    [normalizedProjects, onUpdateProjects]
  );

  const handleToggleResume = useCallback(
    (projectId) => {
      const updated = normalizedProjects.map((p) =>
        p.id === projectId ? { ...p, includeInResume: !p.includeInResume } : p
      );
      onUpdateProjects(updated, "Updated Resume project selection.");
    },
    [normalizedProjects, onUpdateProjects]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedTech("All");
    setSelectedStatus("All");
    setSortBy("newest");
  }, []);

  return (
    <div className="projects-manager-wrapper">
      {/* Header & Add Button */}
      <div className="dashboard-panel-card" style={{ marginBottom: "18px" }}>
        <div className="panel-header-row" style={{ flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
          <div className="panel-title-group">
            <h3>Projects & Portfolio Management</h3>
            <p>Track project statuses, filter by technology, and choose which projects appear on your resume.</p>
          </div>
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={isFormOpen && !editingProject ? handleCancelForm : handleOpenAdd}
          >
            {isFormOpen && !editingProject ? "Close Form" : "+ Add Project"}
          </button>
        </div>

        <ProjectStatistics stats={stats} />
      </div>

      {/* Add / Edit Project Form */}
      {isFormOpen && (
        <ProjectForm
          initialProject={editingProject}
          onSave={handleSaveProject}
          onCancel={handleCancelForm}
        />
      )}

      {/* Search, Filter & Sort */}
      <ProjectFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTech={selectedTech}
        onTechChange={setSelectedTech}
        technologies={availableTechnologies}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onResetFilters={handleResetFilters}
      />

      {/* Project List / Empty States */}
      {normalizedProjects.length === 0 ? (
        <div className="empty-state-box">
          <span style={{ fontSize: "32px", display: "block", marginBottom: "8px" }}>📁</span>
          <p style={{ margin: 0, fontWeight: 700, color: "var(--text-main)" }}>
            No projects added yet
          </p>
          <p style={{ margin: "6px 0 14px", fontSize: "13px", color: "var(--text-muted)" }}>
            Click "+ Add Project" above to document your builds, tech stack, and repository links.
          </p>
          {!isFormOpen && (
            <button type="button" className="btn-primary-gradient" onClick={handleOpenAdd}>
              + Add Your First Project
            </button>
          )}
        </div>
      ) : visibleProjects.length === 0 ? (
        <div className="empty-state-box">
          <p style={{ margin: 0, fontWeight: 700, color: "var(--text-main)" }}>
            No matching projects found
          </p>
          <p style={{ margin: "6px 0 14px", fontSize: "13px", color: "var(--text-muted)" }}>
            Try adjusting your search term, status filter, or technology filter.
          </p>
          <button type="button" className="btn-secondary-dark" onClick={handleResetFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "10px", fontWeight: 600 }}>
            Showing {visibleProjects.length} of {normalizedProjects.length} projects
          </div>
          {visibleProjects.map((proj) => (
            <ProjectCard
              key={proj.id}
              project={proj}
              onEdit={handleStartEdit}
              onDelete={handleDeleteProject}
              onToggleResume={handleToggleResume}
            />
          ))}
        </div>
      )}
    </div>
  );
}
