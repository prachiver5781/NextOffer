import React, { useState, useMemo } from "react";
import { StrictPhoneInput } from "../../ValidationInputs";
import {
  validateResumePersonal,
  validateCertificationEntry
} from "../../utils/resumeUtils";
import { normalizeSkills } from "../../utils/profileUtils";
import { normalizeProjectsList } from "../../utils/projectUtils";
import {
  focusFirstInvalidField,
  validateEducationEntry,
  validatePhone
} from "../../utils/validationUtils";

const ResumeForm = React.memo(function ResumeForm({
  resumeData,
  profile,
  projects = [],
  onUpdateResume,
  onToggleProfileSkill,
  onToggleProjectInclusion,
  onSyncFromProfile,
  onGoToProjects
}) {
  const [activeSection, setActiveSection] = useState("personal");
  const [personalErrors, setPersonalErrors] = useState({});

  // Education sub-form state
  const [eduDegree, setEduDegree] = useState("");
  const [eduSpecialization, setEduSpecialization] = useState("");
  const [eduInst, setEduInst] = useState("");
  const [eduBatch, setEduBatch] = useState("");
  const [eduYear, setEduYear] = useState("");
  const [eduScore, setEduScore] = useState("");
  const [editingEduId, setEditingEduId] = useState(null);
  const [eduError, setEduError] = useState("");

  // Experience sub-form state
  const [expRole, setExpRole] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expDuration, setExpDuration] = useState("");
  const [expLocation, setExpLocation] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [editingExpId, setEditingExpId] = useState(null);
  const [expError, setExpError] = useState("");

  // Certification sub-form state
  const [certName, setCertName] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certYear, setCertYear] = useState("");
  const [certLink, setCertLink] = useState("");
  const [editingCertId, setEditingCertId] = useState(null);
  const [certErrors, setCertErrors] = useState({});

  // Achievement sub-form state
  const [achTitle, setAchTitle] = useState("");
  const [achOrg, setAchOrg] = useState("");
  const [achYear, setAchYear] = useState("");
  const [achDesc, setAchDesc] = useState("");
  const [editingAchId, setEditingAchId] = useState(null);
  const [achError, setAchError] = useState("");

  // Custom resume-only skill input
  const [customSkillInput, setCustomSkillInput] = useState("");
  const [skillError, setSkillError] = useState("");

  const profileSkills = useMemo(() => normalizeSkills(profile?.skills || []), [profile?.skills]);
  const normalizedProjects = useMemo(() => normalizeProjectsList(projects), [projects]);

  const personal = resumeData.personal || {};
  const links = resumeData.links || {};
  const education = resumeData.education || [];
  const experience = resumeData.experience || [];
  const certifications = resumeData.certifications || [];
  const achievements = resumeData.achievements || [];
  const customSkills = resumeData.customSkills || [];

  const handlePersonalChange = (field, value) => {
    const cleanValue = field === "email" ? value.replace(/\s/g, "") : value;
    const nextPersonal = { ...personal, [field]: cleanValue };
    const nextEdited = { ...(resumeData.editedFields || {}), [field]: true };
    const validation = validateResumePersonal(nextPersonal, links);
    setPersonalErrors(validation.errors);
    onUpdateResume({
      ...resumeData,
      personal: nextPersonal,
      editedFields: nextEdited
    });
  };

  const handleLinkChange = (platform, value) => {
    const nextLinks = { ...links, [platform]: value };
    const nextEdited = { ...(resumeData.editedFields || {}), links: true };
    const validation = validateResumePersonal(personal, nextLinks);
    setPersonalErrors(validation.errors);
    onUpdateResume({
      ...resumeData,
      links: nextLinks,
      editedFields: nextEdited
    });
  };

  // Education CRUD
  const handleSaveEducation = (e) => {
    e.preventDefault();
    const check = validateEducationEntry(
      {
        degree: eduDegree,
        institution: eduInst,
        specialization: eduSpecialization,
        batch: eduBatch,
        year: eduYear,
        score: eduScore
      },
      { requireCore: true }
    );
    if (!check.isValid) {
      setEduError(Object.values(check.errors)[0] || "Both Degree and Institution are required.");
      focusFirstInvalidField(check.errors, {
        degree: "resume-edu-degree",
        institution: "resume-edu-inst",
        batch: "resume-edu-batch",
        year: "resume-edu-year",
        score: "resume-edu-score"
      });
      return;
    }
    setEduError("");
    const nextList = editingEduId
      ? education.map((item) =>
          item.id === editingEduId
            ? {
                ...item,
                degree: eduDegree.trim(),
                specialization: eduSpecialization.trim(),
                institution: eduInst.trim(),
                batch: eduBatch.trim(),
                year: eduYear.trim(),
                score: eduScore.trim()
              }
            : item
        )
      : [
          ...education,
          {
            id: `edu_${Date.now()}`,
            degree: eduDegree.trim(),
            specialization: eduSpecialization.trim(),
            institution: eduInst.trim(),
            batch: eduBatch.trim(),
            year: eduYear.trim(),
            score: eduScore.trim()
          }
        ];

    onUpdateResume({
      ...resumeData,
      education: nextList,
      editedFields: { ...(resumeData.editedFields || {}), education: true }
    });
    setEditingEduId(null);
    setEduDegree("");
    setEduSpecialization("");
    setEduInst("");
    setEduBatch("");
    setEduYear("");
    setEduScore("");
  };

  const handleEditEdu = (item) => {
    setEditingEduId(item.id);
    setEduDegree(item.degree || "");
    setEduSpecialization(item.specialization || "");
    setEduInst(item.institution || "");
    setEduBatch(item.batch || "");
    setEduYear(item.year || "");
    setEduScore(item.score || "");
    setEduError("");
  };

  const handleDeleteEdu = (id) => {
    onUpdateResume({
      ...resumeData,
      education: education.filter((e) => e.id !== id),
      editedFields: { ...(resumeData.editedFields || {}), education: true }
    });
    if (editingEduId === id) setEditingEduId(null);
  };

  // Skills handlers
  const handleAddCustomSkill = (e) => {
    e.preventDefault();
    const clean = customSkillInput.trim();
    if (!clean) {
      setSkillError("Enter a skill name.");
      return;
    }
    const allNames = [...profileSkills.map((s) => s.name), ...customSkills].map((s) => s.toLowerCase());
    if (allNames.includes(clean.toLowerCase())) {
      setSkillError(`"${clean}" is already included.`);
      return;
    }
    setSkillError("");
    onUpdateResume({
      ...resumeData,
      customSkills: [...customSkills, clean]
    });
    setCustomSkillInput("");
  };

  const handleRemoveCustomSkill = (skillName) => {
    onUpdateResume({
      ...resumeData,
      customSkills: customSkills.filter((s) => s !== skillName)
    });
  };

  // Experience CRUD
  const handleSaveExperience = (e) => {
    e.preventDefault();
    if (!expRole.trim() || !expCompany.trim()) {
      setExpError("Both Role and Company / Organization are required.");
      document.getElementById(!expRole.trim() ? "resume-exp-role" : "resume-exp-company")?.focus();
      return;
    }
    setExpError("");
    const nextList = editingExpId
      ? experience.map((item) =>
          item.id === editingExpId
            ? {
                ...item,
                role: expRole.trim(),
                company: expCompany.trim(),
                duration: expDuration.trim(),
                location: expLocation.trim(),
                description: expDesc.trim()
              }
            : item
        )
      : [
          ...experience,
          {
            id: `exp_${Date.now()}`,
            role: expRole.trim(),
            company: expCompany.trim(),
            duration: expDuration.trim(),
            location: expLocation.trim(),
            description: expDesc.trim()
          }
        ];

    onUpdateResume({ ...resumeData, experience: nextList });
    setEditingExpId(null);
    setExpRole("");
    setExpCompany("");
    setExpDuration("");
    setExpLocation("");
    setExpDesc("");
  };

  // Certifications CRUD
  const handleSaveCertification = (e) => {
    e.preventDefault();
    const check = validateCertificationEntry({
      name: certName,
      issuer: certIssuer,
      link: certLink
    });
    if (!check.isValid) {
      setCertErrors(check.errors);
      focusFirstInvalidField(check.errors, {
        name: "resume-cert-name",
        issuer: "resume-cert-issuer",
        year: "resume-cert-year",
        link: "resume-cert-link"
      });
      return;
    }
    setCertErrors({});
    const nextList = editingCertId
      ? certifications.map((item) =>
          item.id === editingCertId
            ? {
                ...item,
                name: certName.trim(),
                issuer: certIssuer.trim(),
                year: certYear.trim(),
                link: certLink.trim()
              }
            : item
        )
      : [
          ...certifications,
          {
            id: `cert_${Date.now()}`,
            name: certName.trim(),
            issuer: certIssuer.trim(),
            year: certYear.trim(),
            link: certLink.trim()
          }
        ];
    onUpdateResume({ ...resumeData, certifications: nextList });
    setEditingCertId(null);
    setCertName("");
    setCertIssuer("");
    setCertYear("");
    setCertLink("");
  };

  // Achievements CRUD
  const handleSaveAchievement = (e) => {
    e.preventDefault();
    if (!achTitle.trim()) {
      setAchError("Achievement title is required.");
      document.getElementById("resume-ach-title")?.focus();
      return;
    }
    setAchError("");
    const nextList = editingAchId
      ? achievements.map((item) =>
          item.id === editingAchId
            ? {
                ...item,
                title: achTitle.trim(),
                organization: achOrg.trim(),
                year: achYear.trim(),
                description: achDesc.trim()
              }
            : item
        )
      : [
          ...achievements,
          {
            id: `ach_${Date.now()}`,
            title: achTitle.trim(),
            organization: achOrg.trim(),
            year: achYear.trim(),
            description: achDesc.trim(),
            includeInResume: true
          }
        ];
    onUpdateResume({ ...resumeData, achievements: nextList });
    setEditingAchId(null);
    setAchTitle("");
    setAchOrg("");
    setAchYear("");
    setAchDesc("");
  };

  const handleToggleAchievementInclusion = (achId) => {
    onUpdateResume({
      ...resumeData,
      achievements: achievements.map((a) =>
        a.id === achId ? { ...a, includeInResume: a.includeInResume === false } : a
      )
    });
  };

  const sections = [
    { id: "personal", label: "Personal & Links" },
    { id: "summary", label: "Summary" },
    { id: "education", label: `Education (${education.length})` },
    { id: "skills", label: "Skills" },
    { id: "projects", label: `Projects (${normalizedProjects.filter((p) => p.includeInResume).length})` },
    { id: "experience", label: `Experience (${experience.length})` },
    { id: "certifications", label: `Certifications (${certifications.length})` },
    { id: "achievements", label: `Achievements (${achievements.length})` }
  ];

  return (
    <div className="dashboard-panel-card resume-form-panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--text-main)" }}>
            Resume Content Editor
          </h3>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>
            Changes auto-save and update the live preview immediately.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary-dark"
          style={{ fontSize: "12px", padding: "6px 12px" }}
          onClick={onSyncFromProfile}
          title="Pull updates from your Profile without overwriting manual resume edits"
        >
          ↻ Sync from Profile
        </button>
      </div>

      {/* Section Pills */}
      <div className="resume-section-pills" role="tablist" aria-label="Resume form sections">
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            role="tab"
            aria-selected={activeSection === sec.id}
            className={`topic-category-pill ${activeSection === sec.id ? "active" : ""}`}
            onClick={() => setActiveSection(sec.id)}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* SECTION: PERSONAL & LINKS */}
      {activeSection === "personal" && (
        <div className="custom-form">
          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="resume-name">Full Name *</label>
              <input
                id="resume-name"
                type="text"
                className={`custom-input ${personalErrors.name ? "invalid" : ""}`}
                value={personal.name || ""}
                onChange={(e) => handlePersonalChange("name", e.target.value)}
                placeholder="e.g. Ruhani Sharma"
              />
              {personalErrors.name && <span className="field-validation-msg error">{personalErrors.name}</span>}
            </div>

            <div className="form-field-group">
              <label htmlFor="resume-headline">Target Role / Headline</label>
              <input
                id="resume-headline"
                type="text"
                className="custom-input"
                value={personal.headline || ""}
                onChange={(e) => handlePersonalChange("headline", e.target.value)}
                placeholder="e.g. Frontend Developer · B.Tech CSE"
              />
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="resume-email">Email Address *</label>
              <input
                id="resume-email"
                type="email"
                className={`custom-input ${personalErrors.email ? "invalid" : ""}`}
                value={personal.email || ""}
                onChange={(e) => handlePersonalChange("email", e.target.value)}
                placeholder="e.g. ruhani@college.edu"
              />
              {personalErrors.email && <span className="field-validation-msg error">{personalErrors.email}</span>}
            </div>

            <div className="form-field-group">
              <label htmlFor="resume-phone">
                <span>Phone Number</span>
                <span className="field-constraint-tag">10 digits (6–9 start)</span>
              </label>
              <StrictPhoneInput
                id="resume-phone"
                className={`custom-input ${
                  personalErrors.phone
                    ? "invalid"
                    : personal.phone && validatePhone(personal.phone).isValid
                    ? "valid"
                    : ""
                }`}
                value={personal.phone || ""}
                onChange={(val) => handlePersonalChange("phone", val)}
                ariaInvalid={Boolean(personalErrors.phone)}
                placeholder="e.g. 9876543210"
              />
              {personalErrors.phone ? (
                <span className="field-validation-msg error" role="alert">{personalErrors.phone}</span>
              ) : personal.phone && validatePhone(personal.phone).isValid ? (
                <span className="field-validation-msg success">✓ Valid 10-digit Indian mobile number</span>
              ) : null}
            </div>
          </div>

          <div className="form-field-group">
            <label htmlFor="resume-location">Location</label>
            <input
              id="resume-location"
              type="text"
              className="custom-input"
              value={personal.location || ""}
              onChange={(e) => handlePersonalChange("location", e.target.value)}
              placeholder="e.g. Delhi, India"
            />
          </div>

          <div style={{ borderTop: "1px solid var(--border-main)", paddingTop: "12px" }}>
            <h4 style={{ fontSize: "13.5px", fontWeight: 700, margin: "0 0 10px", color: "var(--text-main)" }}>
              Professional Links
            </h4>
            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="resume-github">GitHub URL</label>
                <input
                  id="resume-github"
                  type="text"
                  className={`custom-input ${personalErrors.github ? "invalid" : ""}`}
                  value={links.github || ""}
                  onChange={(e) => handleLinkChange("github", e.target.value)}
                  placeholder="https://github.com/username"
                />
                {personalErrors.github && <span className="field-validation-msg error">{personalErrors.github}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="resume-linkedin">LinkedIn URL</label>
                <input
                  id="resume-linkedin"
                  type="text"
                  className={`custom-input ${personalErrors.linkedin ? "invalid" : ""}`}
                  value={links.linkedin || ""}
                  onChange={(e) => handleLinkChange("linkedin", e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                />
                {personalErrors.linkedin && <span className="field-validation-msg error">{personalErrors.linkedin}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="resume-leetcode">LeetCode URL</label>
                <input
                  id="resume-leetcode"
                  type="text"
                  className={`custom-input ${personalErrors.leetcode ? "invalid" : ""}`}
                  value={links.leetcode || ""}
                  onChange={(e) => handleLinkChange("leetcode", e.target.value)}
                  placeholder="https://leetcode.com/u/username"
                />
                {personalErrors.leetcode && <span className="field-validation-msg error">{personalErrors.leetcode}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="resume-portfolio">Portfolio Website URL</label>
                <input
                  id="resume-portfolio"
                  type="text"
                  className={`custom-input ${personalErrors.portfolio ? "invalid" : ""}`}
                  value={links.portfolio || ""}
                  onChange={(e) => handleLinkChange("portfolio", e.target.value)}
                  placeholder="https://yourportfolio.dev"
                />
                {personalErrors.portfolio && <span className="field-validation-msg error">{personalErrors.portfolio}</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION: SUMMARY */}
      {activeSection === "summary" && (
        <div className="custom-form">
          <div className="form-field-group">
            <label htmlFor="resume-summary">Professional Summary</label>
            <textarea
              id="resume-summary"
              rows={5}
              className="custom-textarea"
              value={personal.summary || ""}
              onChange={(e) => handlePersonalChange("summary", e.target.value)}
              placeholder="Write a 2–3 sentence summary highlighting your degree, key technologies, projects, and career objective..."
            />
          </div>
        </div>
      )}

      {/* SECTION: EDUCATION */}
      {activeSection === "education" && (
        <div className="custom-form">
          <form onSubmit={handleSaveEducation} className="custom-form" noValidate>
            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="resume-edu-degree">Degree *</label>
                <input
                  id="resume-edu-degree"
                  className="custom-input"
                  value={eduDegree}
                  onChange={(e) => {
                    setEduDegree(e.target.value);
                    if (eduError) setEduError("");
                  }}
                  placeholder="e.g. B.Tech in Computer Science"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-edu-inst">Institution *</label>
                <input
                  id="resume-edu-inst"
                  className="custom-input"
                  value={eduInst}
                  onChange={(e) => {
                    setEduInst(e.target.value);
                    if (eduError) setEduError("");
                  }}
                  placeholder="e.g. XYZ Institute of Technology"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-edu-spec">Specialization</label>
                <input
                  id="resume-edu-spec"
                  className="custom-input"
                  value={eduSpecialization}
                  onChange={(e) => setEduSpecialization(e.target.value)}
                  placeholder="e.g. AI & Data Science"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-edu-batch">Batch</label>
                <input
                  id="resume-edu-batch"
                  className="custom-input"
                  value={eduBatch}
                  onChange={(e) => setEduBatch(e.target.value)}
                  placeholder="e.g. 2024 - 2028"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-edu-year">Graduation Year / Duration</label>
                <input
                  id="resume-edu-year"
                  className="custom-input"
                  value={eduYear}
                  onChange={(e) => setEduYear(e.target.value)}
                  placeholder="e.g. 2028"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-edu-score">CGPA / Score</label>
                <input
                  id="resume-edu-score"
                  className="custom-input"
                  value={eduScore}
                  onChange={(e) => setEduScore(e.target.value)}
                  placeholder="e.g. 8.9 CGPA"
                />
              </div>
            </div>
            {eduError && <span className="field-validation-msg error" role="alert">{eduError}</span>}
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {editingEduId && (
                <button
                  type="button"
                  className="btn-secondary-dark"
                  onClick={() => {
                    setEditingEduId(null);
                    setEduDegree("");
                    setEduSpecialization("");
                    setEduInst("");
                    setEduBatch("");
                    setEduYear("");
                    setEduScore("");
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary-gradient">
                {editingEduId ? "Update Education" : "+ Add Education"}
              </button>
            </div>
          </form>

          {education.map((item) => (
            <div key={item.id} className="resume-item-card">
              <div className="resume-item-card-header">
                <div>
                  <div className="resume-item-title">
                    {item.specialization ? `${item.degree} · ${item.specialization}` : item.degree}
                  </div>
                  <div className="resume-item-subtitle">{item.institution}</div>
                  <div className="resume-item-meta">
                    {[item.batch, item.year, item.score].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="resume-item-actions">
                  <button type="button" className="view-code-btn" onClick={() => handleEditEdu(item)}>Edit</button>
                  <button type="button" className="view-code-btn" style={{ color: "#f87171" }} onClick={() => handleDeleteEdu(item.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION: SKILLS */}
      {activeSection === "skills" && (
        <div className="custom-form">
          <div>
            <h4 style={{ fontSize: "13.5px", fontWeight: 700, margin: "0 0 8px", color: "var(--text-main)" }}>
              Synced Profile Skills (Toggle inclusion)
            </h4>
            {profileSkills.length === 0 ? (
              <p style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                No profile skills yet. Add skills on your Profile page or add resume-specific skills below.
              </p>
            ) : (
              <div className="resume-toggle-grid">
                {profileSkills.map((skill) => (
                  <label key={skill.id} className="resume-toggle-chip">
                    <input
                      type="checkbox"
                      checked={skill.syncToResume !== false}
                      onChange={() => onToggleProfileSkill(skill.id)}
                    />
                    <span>{skill.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAddCustomSkill} className="custom-form" style={{ marginTop: "8px" }}>
            <div className="form-field-group">
              <label htmlFor="resume-custom-skill">Add Extra Resume-Only Skill</label>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <input
                  id="resume-custom-skill"
                  type="text"
                  className="custom-input"
                  style={{ flex: "1 1 200px" }}
                  value={customSkillInput}
                  onChange={(e) => {
                    setCustomSkillInput(e.target.value);
                    if (skillError) setSkillError("");
                  }}
                  placeholder="Add extra resume-only skill (e.g. GraphQL)"
                />
                <button type="submit" className="btn-primary-gradient">+ Add Skill</button>
              </div>
            </div>
          </form>
          {skillError && <span className="field-validation-msg error" role="alert">{skillError}</span>}

          {customSkills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {customSkills.map((skill) => (
                <span key={skill} className="resume-skill-chip">
                  <span>{skill}</span>
                  <button
                    type="button"
                    className="resume-skill-delete-btn"
                    onClick={() => handleRemoveCustomSkill(skill)}
                    aria-label={`Remove ${skill}`}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION: PROJECTS SELECTION */}
      {activeSection === "projects" && (
        <div className="custom-form">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              Select which projects from your portfolio appear in this resume.
            </span>
            <button type="button" className="view-code-btn" onClick={onGoToProjects}>
              Manage Projects →
            </button>
          </div>

          {normalizedProjects.length === 0 ? (
            <div className="empty-state-box">
              <p style={{ margin: 0, fontSize: "13px" }}>No projects added yet.</p>
              <button type="button" className="btn-primary-gradient" style={{ marginTop: "10px" }} onClick={onGoToProjects}>
                + Go to Projects Tab
              </button>
            </div>
          ) : (
            normalizedProjects.map((proj) => (
              <label key={proj.id} className="resume-project-select-row">
                <input
                  type="checkbox"
                  checked={proj.includeInResume !== false}
                  onChange={() => onToggleProjectInclusion(proj.id)}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "13.5px", color: "var(--text-main)" }}>
                    {proj.name} <span className="tag-pill" style={{ fontSize: "10px", marginLeft: "6px" }}>{proj.status}</span>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{proj.technologies}</div>
                </div>
              </label>
            ))
          )}
        </div>
      )}

      {/* SECTION: EXPERIENCE */}
      {activeSection === "experience" && (
        <div className="custom-form">
          <form onSubmit={handleSaveExperience} className="custom-form" noValidate>
            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="resume-exp-role">Role / Title *</label>
                <input
                  id="resume-exp-role"
                  className="custom-input"
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="e.g. Frontend Developer Intern"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-exp-company">Company / Organization *</label>
                <input
                  id="resume-exp-company"
                  className="custom-input"
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="e.g. Acme Tech"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-exp-duration">Duration</label>
                <input
                  id="resume-exp-duration"
                  className="custom-input"
                  value={expDuration}
                  onChange={(e) => setExpDuration(e.target.value)}
                  placeholder="e.g. May 2025 – Jul 2025"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-exp-location">Location</label>
                <input
                  id="resume-exp-location"
                  className="custom-input"
                  value={expLocation}
                  onChange={(e) => setExpLocation(e.target.value)}
                  placeholder="e.g. Remote / Bengaluru"
                />
              </div>
            </div>
            <div className="form-field-group">
              <label htmlFor="resume-exp-desc">Contributions & Impact</label>
              <textarea
                id="resume-exp-desc"
                rows={2}
                className="custom-textarea"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Describe features built, tools used, and measurable improvements..."
              />
            </div>
            {expError && <span className="field-validation-msg error">{expError}</span>}
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {editingExpId && (
                <button
                  type="button"
                  className="btn-secondary-dark"
                  onClick={() => {
                    setEditingExpId(null);
                    setExpRole("");
                    setExpCompany("");
                    setExpDuration("");
                    setExpLocation("");
                    setExpDesc("");
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary-gradient">
                {editingExpId ? "Update Experience" : "+ Add Experience"}
              </button>
            </div>
          </form>

          {experience.map((item) => (
            <div key={item.id} className="resume-item-card">
              <div className="resume-item-card-header">
                <div>
                  <div className="resume-item-title">{item.role}</div>
                  <div className="resume-item-subtitle">{item.company}</div>
                  <div className="resume-item-meta">{[item.duration, item.location].filter(Boolean).join(" · ")}</div>
                </div>
                <div className="resume-item-actions">
                  <button
                    type="button"
                    className="view-code-btn"
                    onClick={() => {
                      setEditingExpId(item.id);
                      setExpRole(item.role);
                      setExpCompany(item.company);
                      setExpDuration(item.duration || "");
                      setExpLocation(item.location || "");
                      setExpDesc(item.description || "");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="view-code-btn"
                    style={{ color: "#f87171" }}
                    onClick={() =>
                      onUpdateResume({
                        ...resumeData,
                        experience: experience.filter((e) => e.id !== item.id)
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION: CERTIFICATIONS */}
      {activeSection === "certifications" && (
        <div className="custom-form">
          <form onSubmit={handleSaveCertification} className="custom-form" noValidate>
            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="resume-cert-name">Certification Title *</label>
                <input
                  id="resume-cert-name"
                  className={`custom-input ${certErrors.name ? "invalid" : ""}`}
                  value={certName}
                  onChange={(e) => {
                    setCertName(e.target.value);
                    if (certErrors.name) setCertErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. AWS Certified Cloud Practitioner"
                />
                {certErrors.name && <span className="field-validation-msg error" role="alert">{certErrors.name}</span>}
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-cert-issuer">Issuer *</label>
                <input
                  id="resume-cert-issuer"
                  className={`custom-input ${certErrors.issuer ? "invalid" : ""}`}
                  value={certIssuer}
                  onChange={(e) => {
                    setCertIssuer(e.target.value);
                    if (certErrors.issuer) setCertErrors((prev) => ({ ...prev, issuer: "" }));
                  }}
                  placeholder="e.g. Amazon Web Services"
                />
                {certErrors.issuer && <span className="field-validation-msg error" role="alert">{certErrors.issuer}</span>}
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-cert-year">Year</label>
                <input
                  id="resume-cert-year"
                  className={`custom-input ${certErrors.year ? "invalid" : ""}`}
                  value={certYear}
                  onChange={(e) => {
                    setCertYear(e.target.value);
                    if (certErrors.year) setCertErrors((prev) => ({ ...prev, year: "" }));
                  }}
                  placeholder="e.g. 2026"
                />
                {certErrors.year && <span className="field-validation-msg error" role="alert">{certErrors.year}</span>}
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-cert-link">Credential URL</label>
                <input
                  id="resume-cert-link"
                  className={`custom-input ${certErrors.link ? "invalid" : ""}`}
                  value={certLink}
                  onChange={(e) => {
                    setCertLink(e.target.value);
                    if (certErrors.link) setCertErrors((prev) => ({ ...prev, link: "" }));
                  }}
                  placeholder="https://credly.com/..."
                />
                {certErrors.link && <span className="field-validation-msg error" role="alert">{certErrors.link}</span>}
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {editingCertId && (
                <button
                  type="button"
                  className="btn-secondary-dark"
                  onClick={() => {
                    setEditingCertId(null);
                    setCertName("");
                    setCertIssuer("");
                    setCertYear("");
                    setCertLink("");
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary-gradient">
                {editingCertId ? "Update Certification" : "+ Add Certification"}
              </button>
            </div>
          </form>

          {certifications.map((item) => (
            <div key={item.id} className="resume-item-card">
              <div className="resume-item-card-header">
                <div>
                  <div className="resume-item-title">{item.name}</div>
                  <div className="resume-item-subtitle">{item.issuer}</div>
                  {item.year && <div className="resume-item-meta">{item.year}</div>}
                </div>
                <div className="resume-item-actions">
                  <button
                    type="button"
                    className="view-code-btn"
                    onClick={() => {
                      setEditingCertId(item.id);
                      setCertName(item.name);
                      setCertIssuer(item.issuer);
                      setCertYear(item.year || "");
                      setCertLink(item.link || "");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="view-code-btn"
                    style={{ color: "#f87171" }}
                    onClick={() =>
                      onUpdateResume({
                        ...resumeData,
                        certifications: certifications.filter((c) => c.id !== item.id)
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION: ACHIEVEMENTS */}
      {activeSection === "achievements" && (
        <div className="custom-form">
          <form onSubmit={handleSaveAchievement} className="custom-form" noValidate>
            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="resume-ach-title">Achievement Title *</label>
                <input
                  id="resume-ach-title"
                  className="custom-input"
                  value={achTitle}
                  onChange={(e) => setAchTitle(e.target.value)}
                  placeholder="e.g. Smart India Hackathon Finalist"
                />
              </div>
              <div className="form-field-group">
                <label htmlFor="resume-ach-year">Year</label>
                <input
                  id="resume-ach-year"
                  className="custom-input"
                  value={achYear}
                  onChange={(e) => setAchYear(e.target.value)}
                  placeholder="e.g. 2026"
                />
              </div>
            </div>
            <div className="form-field-group">
              <label htmlFor="resume-ach-org">Organization / Event</label>
              <input
                id="resume-ach-org"
                className="custom-input"
                value={achOrg}
                onChange={(e) => setAchOrg(e.target.value)}
                placeholder="e.g. Ministry of Education"
              />
            </div>
            <div className="form-field-group">
              <label htmlFor="resume-ach-desc">Highlight</label>
              <textarea
                id="resume-ach-desc"
                rows={2}
                className="custom-textarea"
                value={achDesc}
                onChange={(e) => setAchDesc(e.target.value)}
                placeholder="Brief details of your achievement..."
              />
            </div>
            {achError && <span className="field-validation-msg error">{achError}</span>}
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {editingAchId && (
                <button
                  type="button"
                  className="btn-secondary-dark"
                  onClick={() => {
                    setEditingAchId(null);
                    setAchTitle("");
                    setAchOrg("");
                    setAchYear("");
                    setAchDesc("");
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary-gradient">
                {editingAchId ? "Update Achievement" : "+ Add Achievement"}
              </button>
            </div>
          </form>

          {achievements.map((item) => (
            <div key={item.id} className="resume-item-card">
              <div className="resume-item-card-header">
                <div>
                  <div className="resume-item-title">{item.title}</div>
                  {item.organization && <div className="resume-item-subtitle">{item.organization}</div>}
                  <label className="skill-sync-checkbox" style={{ marginTop: "6px" }}>
                    <input
                      type="checkbox"
                      checked={item.includeInResume !== false}
                      onChange={() => handleToggleAchievementInclusion(item.id)}
                    />
                    <span>Show on Resume</span>
                  </label>
                </div>
                <div className="resume-item-actions">
                  <button
                    type="button"
                    className="view-code-btn"
                    onClick={() => {
                      setEditingAchId(item.id);
                      setAchTitle(item.title);
                      setAchOrg(item.organization || "");
                      setAchYear(item.year || "");
                      setAchDesc(item.description || "");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="view-code-btn"
                    style={{ color: "#f87171" }}
                    onClick={() =>
                      onUpdateResume({
                        ...resumeData,
                        achievements: achievements.filter((a) => a.id !== item.id)
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default ResumeForm;
