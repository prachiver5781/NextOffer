import React, { useState, useEffect } from "react";
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  validateProjectForm
} from "../../utils/projectUtils";
import { focusFirstInvalidField } from "../../utils/validationUtils";

const EMPTY_FORM = {
  name: "",
  technologies: "",
  category: "Full Stack",
  status: "Completed",
  shortDescription: "",
  detailedDescription: "",
  githubUrl: "",
  liveUrl: "",
  startDate: "",
  completionDate: "",
  keyFeatures: "",
  learningOutcomes: "",
  includeInResume: true
};

export default function ProjectForm({ initialProject, onSave, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialProject) {
      setForm({
        ...EMPTY_FORM,
        ...initialProject,
        name: initialProject.name || initialProject.title || "",
        shortDescription: initialProject.shortDescription || initialProject.description || "",
        includeInResume: initialProject.includeInResume !== false
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [initialProject]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateProjectForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      focusFirstInvalidField(validation.errors, {
        name: "project-title-input",
        technologies: "project-tech-input",
        shortDescription: "project-short-desc-input",
        completionDate: "project-completion-date",
        githubUrl: "project-github-input",
        liveUrl: "project-live-input"
      });
      return;
    }
    onSave(form);
    if (!initialProject) {
      setForm(EMPTY_FORM);
    }
  };

  const isEditing = Boolean(initialProject);

  return (
    <div className="dashboard-panel-card" style={{ marginBottom: "20px" }}>
      <div className="panel-header-row" style={{ marginBottom: "12px" }}>
        <div className="panel-title-group">
          <h3>{isEditing ? "✏️ Edit Project" : "+ Add New Project"}</h3>
          <p>Document your technical projects, stack, status, and links for your portfolio and resume.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="custom-form" noValidate>
        <div className="profile-form-grid-2">
          <div className="form-field-group">
            <label htmlFor="project-title-input">Project Title *</label>
            <input
              id="project-title-input"
              type="text"
              className={`custom-input ${errors.name ? "invalid" : ""}`}
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="e.g. NextOffer Placement Platform"
            />
            {errors.name && <span className="field-validation-msg error" role="alert">{errors.name}</span>}
          </div>

          <div className="form-field-group">
            <label htmlFor="project-tech-input">Technologies Used * (comma-separated)</label>
            <input
              id="project-tech-input"
              type="text"
              className={`custom-input ${errors.technologies ? "invalid" : ""}`}
              value={form.technologies}
              onChange={(e) => handleChange("technologies", e.target.value)}
              placeholder="e.g. React, JavaScript, Node.js, MongoDB"
            />
            {errors.technologies && <span className="field-validation-msg error" role="alert">{errors.technologies}</span>}
          </div>
        </div>

        <div className="profile-form-grid-2">
          <div className="form-field-group">
            <label htmlFor="project-category-select">Category</label>
            <select
              id="project-category-select"
              className="custom-input"
              value={form.category}
              onChange={(e) => handleChange("category", e.target.value)}
            >
              {PROJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-field-group">
            <label htmlFor="project-status-select">Project Status</label>
            <select
              id="project-status-select"
              className="custom-input"
              value={form.status}
              onChange={(e) => handleChange("status", e.target.value)}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field-group">
          <label htmlFor="project-short-desc-input">Short Description *</label>
          <textarea
            id="project-short-desc-input"
            rows={2}
            className={`custom-textarea ${errors.shortDescription ? "invalid" : ""}`}
            value={form.shortDescription}
            onChange={(e) => handleChange("shortDescription", e.target.value)}
            placeholder="Concise summary of what the project does and its outcome..."
          />
          {errors.shortDescription && (
            <span className="field-validation-msg error" role="alert">{errors.shortDescription}</span>
          )}
        </div>

        <div className="form-field-group">
          <label htmlFor="project-detailed-desc-input">Detailed Description (Optional)</label>
          <textarea
            id="project-detailed-desc-input"
            rows={2}
            className="custom-textarea"
            value={form.detailedDescription}
            onChange={(e) => handleChange("detailedDescription", e.target.value)}
            placeholder="Architecture notes, problem solved, or implementation details..."
          />
        </div>

        <div className="profile-form-grid-2">
          <div className="form-field-group">
            <label htmlFor="project-features-input">Key Features (Optional)</label>
            <input
              id="project-features-input"
              type="text"
              className="custom-input"
              value={form.keyFeatures}
              onChange={(e) => handleChange("keyFeatures", e.target.value)}
              placeholder="e.g. Role-based auth, live preview, PDF export"
            />
          </div>

          <div className="form-field-group">
            <label htmlFor="project-outcomes-input">Learning Outcomes (Optional)</label>
            <input
              id="project-outcomes-input"
              type="text"
              className="custom-input"
              value={form.learningOutcomes}
              onChange={(e) => handleChange("learningOutcomes", e.target.value)}
              placeholder="e.g. Learned React Context, memoization, Jest testing"
            />
          </div>
        </div>

        <div className="profile-form-grid-2">
          <div className="form-field-group">
            <label htmlFor="project-start-date">Start Date</label>
            <input
              id="project-start-date"
              type="date"
              className="custom-input"
              value={form.startDate}
              onChange={(e) => handleChange("startDate", e.target.value)}
            />
          </div>

          <div className="form-field-group">
            <label htmlFor="project-completion-date">Completion Date</label>
            <input
              id="project-completion-date"
              type="date"
              className={`custom-input ${errors.completionDate ? "invalid" : ""}`}
              value={form.completionDate}
              onChange={(e) => handleChange("completionDate", e.target.value)}
            />
            {errors.completionDate && (
              <span className="field-validation-msg error" role="alert">{errors.completionDate}</span>
            )}
          </div>
        </div>

        <div className="profile-form-grid-2">
          <div className="form-field-group">
            <label htmlFor="project-github-input">GitHub Repository URL</label>
            <input
              id="project-github-input"
              type="url"
              className={`custom-input ${errors.githubUrl ? "invalid" : ""}`}
              value={form.githubUrl}
              onChange={(e) => handleChange("githubUrl", e.target.value)}
              placeholder="https://github.com/username/project"
            />
            {errors.githubUrl && <span className="field-validation-msg error" role="alert">{errors.githubUrl}</span>}
          </div>

          <div className="form-field-group">
            <label htmlFor="project-live-input">Live Demo URL</label>
            <input
              id="project-live-input"
              type="url"
              className={`custom-input ${errors.liveUrl ? "invalid" : ""}`}
              value={form.liveUrl}
              onChange={(e) => handleChange("liveUrl", e.target.value)}
              placeholder="https://my-project.vercel.app"
            />
            {errors.liveUrl && <span className="field-validation-msg error" role="alert">{errors.liveUrl}</span>}
          </div>
        </div>

        <label className="skill-sync-checkbox">
          <input
            type="checkbox"
            checked={form.includeInResume}
            onChange={(e) => handleChange("includeInResume", e.target.checked)}
          />
          <span>Include this project in Resume Builder</span>
        </label>

        {Object.keys(errors).length > 0 && (
          <div className="form-error-banner" role="alert">
            ⚠️ Please fix the highlighted project validation errors before saving.
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
          {(isEditing || onCancel) && (
            <button type="button" className="btn-secondary-dark" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary-gradient">
            {isEditing ? "Update Project" : "Save Project"}
          </button>
        </div>
      </form>
    </div>
  );
}
