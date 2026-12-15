import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import ProfileCompletionCard from "./components/ProfileCompletionCard";
import ProfessionalLinksBar from "./components/ProfessionalLinksBar";
import GitHubStatsFetcher from "./components/GitHubStatsFetcher";
import ProfileForm from "./components/profile/ProfileForm";
import SkillManager from "./components/profile/SkillManager";
import ProfileStatistics from "./components/profile/ProfileStatistics";
import Achievements from "./components/profile/Achievements";
import { normalizeSkills } from "./utils/profileUtils";
import { focusFirstInvalidField, validateEducationEntry } from "./utils/validationUtils";
import { normalizeProjectsList } from "./utils/projectUtils";
import {
  normalizeResumeData,
  resolveResumeForPreview,
  calculateResumeScore
} from "./utils/resumeUtils";
import { syncPersistedBadges } from "./utils/badgeUtils";
import { readCrossModuleStats } from "./utils/storageUtils";

const PROFILE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "skills", label: "Skills" },
  { id: "achievements", label: "Achievements" },
  { id: "github", label: "GitHub Activity" }
];

export default function Profile({ currentUser, updateUser }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [eduEditorOpen, setEduEditorOpen] = useState(false);
  const [editingEduId, setEditingEduId] = useState(null);
  const [eduForm, setEduForm] = useState({
    degree: "",
    specialization: "",
    institution: "",
    batch: "",
    year: "",
    score: ""
  });
  const [eduFormError, setEduFormError] = useState("");
  const [eduFieldErrors, setEduFieldErrors] = useState({});
  const [toastState, setToastState] = useState({ message: "", type: "success" });
  const [avatarError, setAvatarError] = useState(false);
  const toastTimerRef = useRef(null);

  const profile = useMemo(() => currentUser?.profile || {}, [currentUser?.profile]);
  const currentLinks = useMemo(() => profile.links || {}, [profile.links]);
  const projects = useMemo(
    () => normalizeProjectsList(currentUser?.projects || []),
    [currentUser?.projects]
  );
  const submissions = useMemo(() => currentUser?.submissions || [], [currentUser?.submissions]);
  const educationList = useMemo(() => profile.education || [], [profile.education]);
  const skillsList = useMemo(() => normalizeSkills(profile.skills), [profile.skills]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message, type = "success") => {
    setToastState({ message, type });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastState({ message: "", type: "success" });
    }, 3200);
  }, []);

  const crossStats = useMemo(
    () => readCrossModuleStats(currentUser),
    [currentUser]
  );

  const completionUser = useMemo(
    () => ({
      name: currentUser?.name,
      email: currentUser?.email,
      profile,
      projects
    }),
    [currentUser?.name, currentUser?.email, profile, projects]
  );

  const resumeScore = useMemo(() => {
    const resume = normalizeResumeData(currentUser?.resume, currentUser);
    const resolved = resolveResumeForPreview(resume, currentUser);
    return calculateResumeScore(resolved).score;
  }, [currentUser]);

  const badgeSync = useMemo(
    () => syncPersistedBadges(currentUser),
    [currentUser]
  );

  useEffect(() => {
    if (currentUser && badgeSync.hasNewUnlocks && updateUser) {
      updateUser({
        ...currentUser,
        unlockedBadges: badgeSync.nextPersisted
      });
    }
  }, [currentUser, badgeSync.hasNewUnlocks, badgeSync.nextPersisted, updateUser]);

  const badgesList = badgeSync.badges;
  const unlockedBadgesCount = useMemo(
    () => badgesList.filter((b) => b.isUnlocked).length,
    [badgesList]
  );

  const previewBadges = useMemo(() => {
    const priorityIds = ["profile_ready", "first_project", "resume_ready"];
    const prioritized = priorityIds
      .map((id) => badgesList.find((b) => b.id === id))
      .filter(Boolean);
    return prioritized.length > 0 ? prioritized : badgesList.slice(0, 3);
  }, [badgesList]);

  const userInitials = useMemo(() => {
    const name = profile.name || currentUser?.name || "SD";
    return (
      name
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "SD"
    );
  }, [profile.name, currentUser?.name]);

  const editInitialData = useMemo(() => {
    const primaryEdu = educationList[0] || {};
    return {
      name: profile.name || currentUser?.name || "",
      email: profile.email || currentUser?.email || "",
      phone: profile.phone || "",
      targetRole: profile.targetRole || profile.title || "",
      location: profile.location || "",
      avatarUrl: profile.avatarUrl || "",
      careerInterests: profile.careerInterests || "",
      about: profile.about || "",
      educationDegree: primaryEdu.degree || "",
      educationSpecialization: primaryEdu.specialization || "",
      educationInstitution: primaryEdu.institution || "",
      educationBatch: primaryEdu.batch || "",
      educationYear: primaryEdu.year || "",
      educationScore: primaryEdu.score || "",
      links: {
        github: currentLinks.github || "",
        linkedin: currentLinks.linkedin || "",
        leetcode: currentLinks.leetcode || "",
        hackerrank: currentLinks.hackerrank || "",
        portfolio: currentLinks.portfolio || ""
      }
    };
  }, [profile, currentUser?.name, currentUser?.email, currentLinks, educationList]);

  const handleOpenEdit = useCallback(() => {
    setIsEditOpen(true);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setIsEditOpen(false);
  }, []);

  const handleSaveProfile = useCallback(
    (formData) => {
      const trimmedName = formData.name.trim();
      const trimmedEmail = formData.email.trim();
      const trimmedRole = (formData.targetRole || "").trim();

      let nextEducation = [...educationList];
      if (formData.educationDegree?.trim() || formData.educationInstitution?.trim()) {
        const updatedPrimary = {
          id: nextEducation[0]?.id || `edu_${Date.now()}`,
          degree: (formData.educationDegree || "").trim() || "B.Tech in Computer Science",
          specialization: (formData.educationSpecialization || "").trim() || nextEducation[0]?.specialization || "",
          institution: (formData.educationInstitution || "").trim() || "University / College",
          batch: (formData.educationBatch || "").trim() || nextEducation[0]?.batch || "",
          year: (formData.educationYear || "").trim() || "2024 - 2028",
          score: (formData.educationScore || "").trim() || nextEducation[0]?.score || ""
        };
        if (nextEducation.length > 0) {
          nextEducation[0] = updatedPrimary;
        } else {
          nextEducation = [updatedPrimary];
        }
      }

      const updatedProfile = {
        ...profile,
        name: trimmedName,
        email: trimmedEmail,
        phone: (formData.phone || "").trim(),
        targetRole: trimmedRole,
        title: trimmedRole || profile.title || "Student Developer",
        location: (formData.location || "").trim(),
        avatarUrl: (formData.avatarUrl || "").trim(),
        careerInterests: (formData.careerInterests || "").trim(),
        about: (formData.about || "").trim(),
        education: nextEducation,
        links: {
          github: (formData.links?.github || "").trim(),
          linkedin: (formData.links?.linkedin || "").trim(),
          leetcode: (formData.links?.leetcode || "").trim(),
          hackerrank: (formData.links?.hackerrank || "").trim(),
          portfolio: (formData.links?.portfolio || "").trim()
        },
        stats: {
          ...profile.stats,
          problems: crossStats.practiceSolvedCount,
          projects: projects.length
        }
      };

      setAvatarError(false);
      updateUser({
        ...currentUser,
        name: trimmedName,
        email: trimmedEmail,
        profile: updatedProfile,
        ...(currentUser?.resume && !currentUser.resume?.editedFields?.education
          ? { resume: { ...currentUser.resume, education: nextEducation } }
          : {})
      });

      setIsEditOpen(false);
      showToast("Profile information saved successfully.");
    },
    [profile, currentUser, educationList, crossStats.practiceSolvedCount, projects.length, updateUser, showToast]
  );

  const openAddEducation = useCallback(() => {
    setEditingEduId(null);
    setEduForm({
      degree: "",
      specialization: "",
      institution: "",
      batch: "",
      year: "",
      score: ""
    });
    setEduFormError("");
    setEduFieldErrors({});
    setEduEditorOpen(true);
  }, []);

  const openEditEducation = useCallback((edu) => {
    setEditingEduId(edu.id);
    setEduForm({
      degree: edu.degree || "",
      specialization: edu.specialization || "",
      institution: edu.institution || "",
      batch: edu.batch || "",
      year: edu.year || "",
      score: edu.score || ""
    });
    setEduFormError("");
    setEduFieldErrors({});
    setEduEditorOpen(true);
  }, []);

  const handleSaveEducationEntry = useCallback(
    (event) => {
      event.preventDefault();
      const validation = validateEducationEntry(eduForm, { requireCore: true });
      if (!validation.isValid) {
        setEduFieldErrors(validation.errors);
        setEduFormError("Please fix the highlighted education fields.");
        focusFirstInvalidField(validation.errors, {
          institution: "inline-edu-inst",
          degree: "inline-edu-degree",
          batch: "inline-edu-batch",
          year: "inline-edu-year",
          score: "inline-edu-score"
        });
        return;
      }

      setEduFieldErrors({});
      setEduFormError("");

      const nextEntry = {
        id: editingEduId || `edu_${Date.now()}`,
        degree: eduForm.degree.trim(),
        specialization: eduForm.specialization.trim(),
        institution: eduForm.institution.trim(),
        batch: eduForm.batch.trim(),
        year: eduForm.year.trim(),
        score: eduForm.score.trim()
      };

      const nextEducation = editingEduId
        ? educationList.map((item) => (item.id === editingEduId ? nextEntry : item))
        : [...educationList, nextEntry];

      updateUser({
        ...currentUser,
        profile: { ...profile, education: nextEducation },
        ...(currentUser?.resume && !currentUser.resume?.editedFields?.education
          ? { resume: { ...currentUser.resume, education: nextEducation } }
          : {})
      });

      setEduEditorOpen(false);
      setEditingEduId(null);
      setEduFormError("");
      showToast(editingEduId ? "Education entry updated." : "Education entry added.");
    },
    [eduForm, editingEduId, educationList, currentUser, profile, updateUser, showToast]
  );

  const handleDeleteEducationEntry = useCallback(
    (eduId) => {
      const nextEducation = educationList.filter((item) => item.id !== eduId);
      updateUser({
        ...currentUser,
        profile: { ...profile, education: nextEducation },
        ...(currentUser?.resume && !currentUser.resume?.editedFields?.education
          ? { resume: { ...currentUser.resume, education: nextEducation } }
          : {})
      });
      if (editingEduId === eduId) {
        setEduEditorOpen(false);
        setEditingEduId(null);
      }
      showToast("Education entry removed.");
    },
    [educationList, currentUser, profile, updateUser, editingEduId, showToast]
  );

  const handleUpdateSkills = useCallback(
    (nextSkills, message) => {
      updateUser({
        ...currentUser,
        profile: {
          ...profile,
          skills: nextSkills
        }
      });
      if (message) showToast(message);
    },
    [currentUser, profile, updateUser, showToast]
  );

  const handleSyncGitHubBio = useCallback(
    (githubData) => {
      const updates = { ...profile };
      let changed = false;
      if (githubData.bio) {
        updates.about = githubData.bio;
        changed = true;
      }
      if (githubData.avatarUrl) {
        updates.avatarUrl = githubData.avatarUrl;
        setAvatarError(false);
        changed = true;
      }
      if (changed) {
        updateUser({
          ...currentUser,
          profile: updates
        });
        showToast("Synced GitHub bio and avatar to your profile.");
      }
    },
    [profile, currentUser, updateUser, showToast]
  );

  const milestonesList = useMemo(() => {
    const solved = crossStats.practiceSolvedCount;
    const mockCount = crossStats.mockInterviewsCompleted;
    return [
      {
        id: "m_1",
        level: "Level 1",
        title: "Placement Starter",
        description: "Solve 2 challenges to begin your technical placement preparation.",
        progress: Math.min(100, Math.round((Math.min(solved, 2) / 2) * 100)),
        metricText: `${Math.min(solved, 2)} of 2 challenges solved`,
        isComplete: solved >= 2
      },
      {
        id: "m_2",
        level: "Level 2",
        title: "Portfolio Ready Aspirant",
        description: "Solve 5 challenges and add at least 1 project to your portfolio.",
        progress: Math.min(100, Math.round((Math.min(solved, 5) / 5) * 60 + (projects.length >= 1 ? 40 : 0))),
        metricText: `${Math.min(solved, 5)}/5 problems · ${projects.length >= 1 ? "Project added" : "0/1 project"}`,
        isComplete: solved >= 5 && projects.length >= 1
      },
      {
        id: "m_3",
        level: "Level 3",
        title: "Interview Ready Candidate",
        description: "Solve 10 challenges and complete 1 mock interview simulation.",
        progress: Math.min(100, Math.round((Math.min(solved, 10) / 10) * 60 + (mockCount >= 1 ? 40 : 0))),
        metricText: `${Math.min(solved, 10)}/10 problems · ${mockCount >= 1 ? "Interview completed" : "0/1 interview"}`,
        isComplete: solved >= 10 && mockCount >= 1
      }
    ];
  }, [crossStats.practiceSolvedCount, crossStats.mockInterviewsCompleted, projects.length]);

  const completedProjectsCount = useMemo(
    () => projects.filter((p) => p.status === "Completed").length,
    [projects]
  );

  const profileStatsData = useMemo(
    () => ({
      totalProjects: projects.length,
      completedProjects: completedProjectsCount,
      totalSkills: skillsList.length,
      resumeCompletion: resumeScore,
      practiceSolved: crossStats.practiceSolvedCount,
      mockInterviews: crossStats.mockInterviewsCompleted,
      roadmapProgress: crossStats.bestRoadmapPercent,
      unlockedBadges: unlockedBadgesCount,
      totalBadges: badgesList.length
    }),
    [
      projects.length,
      completedProjectsCount,
      skillsList.length,
      resumeScore,
      crossStats.practiceSolvedCount,
      crossStats.mockInterviewsCompleted,
      crossStats.bestRoadmapPercent,
      unlockedBadgesCount,
      badgesList.length
    ]
  );

  const compactLinks = useMemo(
    () => ({
      github: currentLinks.github || "",
      linkedin: currentLinks.linkedin || "",
      portfolio: currentLinks.portfolio || ""
    }),
    [currentLinks]
  );

  return (
    <section className="profile-page-redesign">
      {/* Compact Profile Header */}
      <header className="profile-compact-header">
        <div className="profile-compact-identity">
          {profile.avatarUrl && !avatarError ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name || currentUser?.name || "Profile avatar"}
              className="profile-compact-avatar-img"
              onError={() => setAvatarError(true)}
            />
          ) : (
            <div className="profile-compact-avatar">{userInitials}</div>
          )}

          <div className="profile-compact-info">
            <div className="profile-compact-name-row">
              <h1>{profile.name || currentUser?.name || "Student Developer"}</h1>
              <span className="verified-badge" title="Active Student">✓</span>
            </div>
            <p className="profile-compact-role">
              {profile.targetRole || profile.title || "Student Developer"}
              {profile.location ? ` · ${profile.location}` : ""}
            </p>
            <p className="profile-compact-bio">
              {profile.about ||
                "Add a short bio via Edit Profile to highlight your technical focus and placement goals."}
            </p>
            <div className="profile-compact-links">
              <ProfessionalLinksBar links={compactLinks} onEditClick={handleOpenEdit} />
            </div>
          </div>
        </div>

        <div className="profile-compact-actions">
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={handleOpenEdit}
          >
            Edit Profile
          </button>
          <Link to="/projects" className="btn-secondary-dark" style={{ textDecoration: "none" }}>
            Resume &amp; Projects
          </Link>
        </div>
      </header>

      {/* Responsive Scrollable Tabs */}
      <nav className="profile-tabs-bar" role="tablist" aria-label="Profile sections">
        {PROFILE_TABS.map((tab) => {
          const badgeCount =
            tab.id === "skills"
              ? ` (${skillsList.length})`
              : tab.id === "achievements"
              ? ` (${unlockedBadgesCount}/${badgesList.length})`
              : "";
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`profile-tab-btn ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {badgeCount}
            </button>
          );
        })}
      </nav>

      {/* Tab Panel: Overview (Default) */}
      {activeTab === "overview" && (
        <div className="profile-tab-panel" role="tabpanel" aria-label="Overview">
          <ProfileCompletionCard currentUser={completionUser} onOpenEdit={handleOpenEdit} />

          <ProfileStatistics stats={profileStatsData} />

          <div className="profile-overview-grid">
            <div className="profile-overview-main">
              {/* Personal Details Card */}
              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 12 }}>
                  <div className="panel-title-group">
                    <h3 style={{ margin: 0, fontSize: 15.5 }}>Personal Details</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 12 }}>
                      Contact information and target placement focus
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="btn-secondary-dark profile-card-action-btn"
                  >
                    Edit Details
                  </button>
                </div>

                {(() => {
                  const detailItems = [
                    { icon: "📧", label: "Email Address", value: profile.email || currentUser?.email || "" },
                    { icon: "📱", label: "Phone Number", value: profile.phone || "" },
                    { icon: "📍", label: "Location", value: profile.location || "" },
                    { icon: "🎯", label: "Target Role", value: profile.targetRole || profile.title || "" },
                    { icon: "🧭", label: "Career Interests", value: profile.careerInterests || "", wide: true }
                  ].filter((item) => item.value && String(item.value).trim());

                  if (detailItems.length === 0) {
                    return (
                      <div className="empty-state-box">
                        <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px" }}>
                          No personal details added yet.
                        </p>
                        <button type="button" className="btn-secondary-dark" onClick={handleOpenEdit}>
                          Add Details
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="profile-details-grid">
                      {detailItems.map((item) => (
                        <div
                          key={item.label}
                          className={`profile-detail-tile ${item.wide ? "wide" : ""}`}
                        >
                          <span className="profile-detail-label">
                            <span aria-hidden="true">{item.icon}</span>
                            <span>{item.label}</span>
                          </span>
                          <span className="profile-detail-value">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Education Timeline Card */}
              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 12 }}>
                  <div className="panel-title-group">
                    <h3 style={{ margin: 0, fontSize: 15.5 }}>Education</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 12 }}>
                      Synced with Projects &amp; Resume Builder
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddEducation}
                    className="btn-secondary-dark profile-card-action-btn"
                  >
                    + Add Education
                  </button>
                </div>

                {eduEditorOpen && (
                  <form onSubmit={handleSaveEducationEntry} className="profile-inline-edu-form" noValidate>
                    <div className="profile-form-grid-2">
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-inst">Institution *</label>
                        <input
                          id="inline-edu-inst"
                          type="text"
                          className={`custom-input ${eduFieldErrors.institution ? "invalid" : ""}`}
                          value={eduForm.institution}
                          onChange={(e) => {
                            const next = { ...eduForm, institution: e.target.value };
                            setEduForm(next);
                            if (eduFieldErrors.institution) {
                              const check = validateEducationEntry(next, { requireCore: true });
                              setEduFieldErrors((prev) => ({ ...prev, institution: check.errors.institution || "" }));
                            }
                            if (eduFormError) setEduFormError("");
                          }}
                          placeholder="e.g. ABC Institute of Technology"
                        />
                        {eduFieldErrors.institution && (
                          <span className="field-validation-msg error" role="alert">{eduFieldErrors.institution}</span>
                        )}
                      </div>
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-degree">Degree *</label>
                        <input
                          id="inline-edu-degree"
                          type="text"
                          className={`custom-input ${eduFieldErrors.degree ? "invalid" : ""}`}
                          value={eduForm.degree}
                          onChange={(e) => {
                            const next = { ...eduForm, degree: e.target.value };
                            setEduForm(next);
                            if (eduFieldErrors.degree) {
                              const check = validateEducationEntry(next, { requireCore: true });
                              setEduFieldErrors((prev) => ({ ...prev, degree: check.errors.degree || "" }));
                            }
                            if (eduFormError) setEduFormError("");
                          }}
                          placeholder="e.g. B.Tech in Computer Science"
                        />
                        {eduFieldErrors.degree && (
                          <span className="field-validation-msg error" role="alert">{eduFieldErrors.degree}</span>
                        )}
                      </div>
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-spec">Specialization</label>
                        <input
                          id="inline-edu-spec"
                          type="text"
                          className="custom-input"
                          value={eduForm.specialization}
                          onChange={(e) =>
                            setEduForm((prev) => ({ ...prev, specialization: e.target.value }))
                          }
                          placeholder="e.g. AI & Machine Learning"
                        />
                      </div>
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-batch">Batch / Duration</label>
                        <input
                          id="inline-edu-batch"
                          type="text"
                          className={`custom-input ${eduFieldErrors.batch ? "invalid" : ""}`}
                          value={eduForm.batch}
                          onChange={(e) => {
                            const next = { ...eduForm, batch: e.target.value };
                            setEduForm(next);
                            const check = validateEducationEntry(next, { requireCore: true });
                            setEduFieldErrors((prev) => ({ ...prev, batch: check.errors.batch || "" }));
                          }}
                          placeholder="e.g. 2024 - 2028"
                        />
                        {eduFieldErrors.batch && (
                          <span className="field-validation-msg error" role="alert">{eduFieldErrors.batch}</span>
                        )}
                      </div>
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-year">Graduation Year</label>
                        <input
                          id="inline-edu-year"
                          type="text"
                          className={`custom-input ${eduFieldErrors.year ? "invalid" : ""}`}
                          value={eduForm.year}
                          onChange={(e) => {
                            const next = { ...eduForm, year: e.target.value };
                            setEduForm(next);
                            const check = validateEducationEntry(next, { requireCore: true });
                            setEduFieldErrors((prev) => ({ ...prev, year: check.errors.year || "" }));
                          }}
                          placeholder="e.g. 2028"
                        />
                        {eduFieldErrors.year && (
                          <span className="field-validation-msg error" role="alert">{eduFieldErrors.year}</span>
                        )}
                      </div>
                      <div className="form-field-group">
                        <label htmlFor="inline-edu-score">CGPA / Score</label>
                        <input
                          id="inline-edu-score"
                          type="text"
                          className={`custom-input ${eduFieldErrors.score ? "invalid" : ""}`}
                          value={eduForm.score}
                          onChange={(e) => {
                            const next = { ...eduForm, score: e.target.value };
                            setEduForm(next);
                            const check = validateEducationEntry(next, { requireCore: true });
                            setEduFieldErrors((prev) => ({ ...prev, score: check.errors.score || "" }));
                          }}
                          placeholder="e.g. 8.9 CGPA"
                        />
                        {eduFieldErrors.score && (
                          <span className="field-validation-msg error" role="alert">{eduFieldErrors.score}</span>
                        )}
                      </div>
                    </div>

                    {eduFormError && (
                      <span className="field-validation-msg error" role="alert">
                        {eduFormError}
                      </span>
                    )}

                    <div className="profile-inline-edu-actions">
                      <button
                        type="button"
                        className="btn-secondary-dark profile-card-action-btn"
                        onClick={() => {
                          setEduEditorOpen(false);
                          setEditingEduId(null);
                          setEduFormError("");
                          setEduFieldErrors({});
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-primary-gradient profile-card-action-btn">
                        {editingEduId ? "Update Education" : "Save Education"}
                      </button>
                    </div>
                  </form>
                )}

                {educationList.length === 0 ? (
                  <div className="empty-state-box">
                    <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px" }}>
                      No education details added yet.
                    </p>
                    {!eduEditorOpen && (
                      <button type="button" className="btn-secondary-dark" onClick={openAddEducation}>
                        + Add Education
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="profile-edu-timeline">
                    {educationList.map((edu) => (
                      <div key={edu.id} className="profile-edu-node">
                        <div className="profile-edu-dot" aria-hidden="true" />
                        <div className="profile-edu-card">
                          <div className="profile-edu-top">
                            <div>
                              <h4 className="profile-edu-institution">{edu.institution}</h4>
                              <p className="profile-edu-degree">
                                {edu.degree}
                                {edu.specialization ? ` · ${edu.specialization}` : ""}
                              </p>
                            </div>
                            <div className="profile-edu-actions">
                              <button
                                type="button"
                                className="view-code-btn"
                                onClick={() => openEditEducation(edu)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="view-code-btn"
                                style={{ color: "var(--danger)" }}
                                onClick={() => handleDeleteEducationEntry(edu.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>

                          {(edu.batch || edu.year || edu.score) && (
                            <div className="profile-edu-meta-row">
                              {edu.batch && <span className="tag-pill">Batch: {edu.batch}</span>}
                              {edu.year && <span className="tag-pill">Grad: {edu.year}</span>}
                              {edu.score && <span className="tag-pill">{edu.score}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Preview: Skills, Achievements & Projects */}
            <div className="profile-overview-side">
              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>Top Skills ({skillsList.length})</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("skills")}
                    className="panel-link-text"
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                  >
                    Manage Skills →
                  </button>
                </div>
                {skillsList.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                    No skills added yet.
                  </p>
                ) : (
                  <div className="skills-chips-wrap">
                    {skillsList.slice(0, 8).map((s) => (
                      <span key={s.id} className="skill-preview-chip">
                        {s.name}
                      </span>
                    ))}
                    {skillsList.length > 8 && (
                      <span className="skill-preview-more">+{skillsList.length - 8} more</span>
                    )}
                  </div>
                )}
              </div>

              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>
                    Achievements ({unlockedBadgesCount}/{badgesList.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("achievements")}
                    className="panel-link-text"
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                  >
                    View Gallery →
                  </button>
                </div>
                <div className="profile-badge-preview-list">
                  {previewBadges.map((b) => (
                    <div
                      key={b.id}
                      data-testid={`badge-${b.id}`}
                      className={`badge-preview-pill ${b.isUnlocked ? "unlocked" : "locked"}`}
                    >
                      <span>{b.icon}</span>
                      <span className="badge-preview-name">{b.name}</span>
                      <span className="badge-preview-state">
                        {b.isUnlocked ? "✓" : "🔒"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>Projects ({projects.length})</h3>
                  <Link to="/projects" className="panel-link-text">
                    Manage →
                  </Link>
                </div>
                {projects.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                    Add portfolio projects in Resume &amp; Projects.
                  </p>
                ) : (
                  <div className="profile-projects-compact-list">
                    {projects.slice(0, 3).map((p) => (
                      <div key={p.id} className="profile-project-mini-row">
                        <div>
                          <strong>{p.name}</strong>
                          <small>{p.technologies}</small>
                        </div>
                        <span className="tag-pill">{p.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="dashboard-panel-card">
                <div className="panel-header-row" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5 }}>Recent Activity</h3>
                  <Link to="/submissions" className="panel-link-text">
                    View All →
                  </Link>
                </div>
                {submissions.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                    No coding submissions yet.{" "}
                    <Link to="/topics" className="panel-link-text">
                      Start practicing →
                    </Link>
                  </p>
                ) : (
                  <div className="profile-activity-list">
                    {submissions.slice(-3).reverse().map((sub) => (
                      <div key={sub.id} className="profile-activity-item">
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: 13, color: "var(--text-main)" }}>
                            {sub.questionTitle}
                          </strong>
                          <small style={{ color: "var(--text-muted)" }}>
                            {sub.topicTitle || "DSA"} · {sub.language || "JavaScript"}
                          </small>
                        </div>
                        <Link to="/submissions" className="panel-link-text">
                          View →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Panel: Skills */}
      {activeTab === "skills" && (
        <div className="profile-tab-panel" role="tabpanel" aria-label="Skills">
          <SkillManager skills={skillsList} onUpdateSkills={handleUpdateSkills} />
        </div>
      )}

      {/* Tab Panel: Achievements */}
      {activeTab === "achievements" && (
        <div className="profile-tab-panel" role="tabpanel" aria-label="Achievements">
          <Achievements badges={badgesList} milestones={milestonesList} />
        </div>
      )}

      {/* Tab Panel: GitHub Activity */}
      {activeTab === "github" && (
        <div className="profile-tab-panel" role="tabpanel" aria-label="GitHub Activity">
          <div className="dashboard-panel-card">
            <div className="panel-header-row" style={{ marginBottom: 8 }}>
              <div className="panel-title-group">
                <h3>GitHub Activity</h3>
                <p>Live public repositories, followers, following, and top languages.</p>
              </div>
            </div>
            <GitHubStatsFetcher
              githubUrl={currentLinks.github}
              onSyncWithProfile={handleSyncGitHubBio}
            />
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      <ProfileForm
        isOpen={isEditOpen}
        initialData={editInitialData}
        onSave={handleSaveProfile}
        onCancel={handleCancelEdit}
      />

      {toastState.message && (
        <div
          className={`toast-popup ${toastState.type === "error" ? "error" : ""}`}
          role={toastState.type === "error" ? "alert" : "status"}
        >
          {toastState.type === "error" ? "⚠️" : "✓"} {toastState.message}
        </div>
      )}
    </section>
  );
}
