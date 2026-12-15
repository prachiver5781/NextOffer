import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import ProjectsManager from "./components/projects/ProjectsManager";
import ResumeForm from "./components/resume/ResumeForm";
import ResumePreview from "./components/resume/ResumePreview";
import ResumeScore from "./components/resume/ResumeScore";
import ResumeSuggestions from "./components/resume/ResumeSuggestions";
import TemplateSelector from "./components/resume/TemplateSelector";
import { normalizeSkills } from "./utils/profileUtils";
import {
  normalizeResumeData,
  syncResumeFromProfile,
  resolveResumeForPreview,
  calculateResumeScore
} from "./utils/resumeUtils";

export default function Resume({ currentUser, updateUser }) {
  const location = useLocation();
  const previewRef = useRef(null);

  const [mainMode, setMainMode] = useState(() =>
    location.pathname.includes("/projects") ? "projects" : "builder"
  );
  const [mobilePane, setMobilePane] = useState("editor");
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toastState, setToastState] = useState({ message: "", type: "success" });
  const [errorBanner, setErrorBanner] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    if (location.pathname.includes("/projects")) {
      setMainMode("projects");
    } else if (location.pathname.includes("/resume")) {
      setMainMode("builder");
    }
  }, [location.pathname]);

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

  const profile = currentUser?.profile || {};
  const projects = useMemo(() => currentUser?.projects || [], [currentUser?.projects]);

  const resumeData = useMemo(
    () => normalizeResumeData(currentUser?.resume, currentUser),
    [currentUser]
  );

  const resolvedResume = useMemo(
    () => resolveResumeForPreview(resumeData, currentUser),
    [resumeData, currentUser]
  );

  const scoreData = useMemo(
    () => calculateResumeScore(resolvedResume),
    [resolvedResume]
  );

  const handleUpdateResume = useCallback(
    (nextResume) => {
      const nextResolved = resolveResumeForPreview(nextResume, currentUser);
      const nextScore = calculateResumeScore(nextResolved).score;
      updateUser({
        ...currentUser,
        resume: {
          ...nextResume,
          cachedScore: nextScore,
          updatedAt: new Date().toISOString()
        }
      });
    },
    [currentUser, updateUser]
  );

  const handleSelectTemplate = useCallback(
    (templateId) => {
      handleUpdateResume({
        ...resumeData,
        template: templateId
      });
      showToast(`Switched to ${templateId === "modern" ? "Modern" : "Classic"} template.`);
    },
    [resumeData, handleUpdateResume, showToast]
  );

  const handleSyncFromProfile = useCallback(() => {
    const result = syncResumeFromProfile(resumeData, currentUser);
    handleUpdateResume(result.resume);

    if (result.syncedFields.length > 0 && result.preservedFields.length > 0) {
      showToast(
        `Synced ${result.syncedFields.join(", ")} from Profile (preserved manual edits in ${result.preservedFields.join(", ")}).`
      );
    } else if (result.syncedFields.length > 0) {
      showToast(`Synced ${result.syncedFields.join(", ")} from Profile.`);
    } else if (result.preservedFields.length > 0) {
      showToast("Profile is up to date. Manual resume edits were preserved.");
    } else {
      showToast("Resume is already synchronized with your Profile.");
    }
  }, [resumeData, currentUser, handleUpdateResume, showToast]);

  const handleToggleProfileSkill = useCallback(
    (skillId) => {
      const normalized = normalizeSkills(profile.skills || []);
      const updatedSkills = normalized.map((s) =>
        s.id === skillId ? { ...s, syncToResume: s.syncToResume === false } : s
      );
      updateUser({
        ...currentUser,
        profile: {
          ...profile,
          skills: updatedSkills
        }
      });
    },
    [currentUser, profile, updateUser]
  );

  const handleUpdateProjects = useCallback(
    (updatedProjects, message) => {
      updateUser({
        ...currentUser,
        projects: updatedProjects,
        profile: {
          ...profile,
          stats: {
            ...profile.stats,
            projects: updatedProjects.length
          }
        }
      });
      if (message) showToast(message);
    },
    [currentUser, profile, updateUser, showToast]
  );

  const handleToggleProjectInclusion = useCallback(
    (projectId) => {
      const updated = projects.map((p) =>
        p.id === projectId ? { ...p, includeInResume: p.includeInResume === false } : p
      );
      handleUpdateProjects(updated, "Updated project selection for Resume.");
    },
    [projects, handleUpdateProjects]
  );

  const handleGoToProjects = useCallback(() => {
    setMainMode("projects");
  }, []);

  const handleDownloadPdf = async () => {
    setErrorBanner("");
    const needsPaneSwitch = mainMode !== "builder" || mobilePane !== "preview";
    if (mainMode !== "builder") {
      setMainMode("builder");
    }
    if (mobilePane !== "preview") {
      setMobilePane("preview");
    }

    setIsExportingPdf(true);
    try {
      if (needsPaneSwitch) {
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      const { exportResumeElementToPdf } = await import("./utils/pdfExport");
      const rawName = (resolvedResume.personal?.name || "Student").trim().replace(/\s+/g, "_");
      await exportResumeElementToPdf(previewRef.current, `${rawName}_Resume.pdf`);
      showToast(`Downloaded ${rawName}_Resume.pdf`);
    } catch (err) {
      setErrorBanner(err?.message || "Failed to generate PDF. You can try again or use browser Print.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      ...resolvedResume,
      completenessScore: scoreData.score,
      exportedAt: new Date().toISOString()
    };
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
    const anchor = document.createElement("a");
    anchor.setAttribute("href", dataStr);
    anchor.setAttribute(
      "download",
      `${(resolvedResume.personal?.name || "Student").replace(/\s+/g, "_")}_Resume.json`
    );
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast("Resume JSON exported successfully.");
  };

  return (
    <section>
      {/* Top Header & Actions */}
      <div className="resume-page-header">
        <div>
          <div className="badge-tag-purple">📁 RESUME BUILDER & PROJECTS</div>
          <h1 style={{ fontSize: "26px", fontWeight: 800, color: "var(--text-main)", margin: "0 0 6px" }}>
            Resume Builder & Portfolio Projects
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", margin: 0 }}>
            Edit your resume on the left, preview Classic or Modern templates live on the right, and manage your project portfolio.
          </p>
        </div>

        <div className="resume-actions-toolbar">
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
          >
            {isExportingPdf ? "Generating PDF..." : "⬇ Download Resume as PDF"}
          </button>
          <button
            type="button"
            className="btn-secondary-dark"
            onClick={handleExportJson}
          >
            💾 Export JSON
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="form-error-banner" role="alert" style={{ marginBottom: "16px" }}>
          ⚠️ {errorBanner}
        </div>
      )}

      {/* Primary Workspace Mode Switcher */}
      <nav className="resume-tabs-nav" aria-label="Resume and Projects sections">
        <button
          type="button"
          className={`resume-tab-btn ${mainMode === "builder" ? "active" : ""}`}
          onClick={() => setMainMode("builder")}
        >
          📄 Interactive Resume Builder
        </button>
        <button
          type="button"
          className={`resume-tab-btn ${mainMode === "projects" ? "active" : ""}`}
          onClick={() => setMainMode("projects")}
        >
          💻 Projects Management ({projects.length})
        </button>
      </nav>

      {/* MODE 1: SPLIT-SCREEN INTERACTIVE RESUME BUILDER */}
      {mainMode === "builder" && (
        <div>
          {/* Score & Suggestions Row */}
          <div className="resume-insights-grid">
            <ResumeScore scoreData={scoreData} />
            <ResumeSuggestions suggestions={scoreData.suggestions} />
          </div>

          {/* Template Selector */}
          <TemplateSelector
            selectedTemplate={resumeData.template}
            onSelect={handleSelectTemplate}
          />

          {/* Mobile / Tablet Pane Toggle */}
          <div className="resume-mobile-pane-toggle">
            <button
              type="button"
              className={`badges-toggle-btn ${mobilePane === "editor" ? "active" : ""}`}
              onClick={() => setMobilePane("editor")}
            >
              ✏️ Edit Resume
            </button>
            <button
              type="button"
              className={`badges-toggle-btn ${mobilePane === "preview" ? "active" : ""}`}
              onClick={() => setMobilePane("preview")}
            >
              👁️ Live Preview
            </button>
          </div>

          {/* Split-Screen Editor + Preview */}
          <div className={`resume-split-layout pane-${mobilePane}`}>
            <div className="resume-split-left">
              <ResumeForm
                resumeData={resumeData}
                profile={profile}
                projects={projects}
                onUpdateResume={handleUpdateResume}
                onToggleProfileSkill={handleToggleProfileSkill}
                onToggleProjectInclusion={handleToggleProjectInclusion}
                onSyncFromProfile={handleSyncFromProfile}
                onGoToProjects={handleGoToProjects}
              />
            </div>

            <div className="resume-split-right">
              <ResumePreview ref={previewRef} resume={resolvedResume} />
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: PROJECTS MANAGEMENT */}
      {mainMode === "projects" && (
        <ProjectsManager
          projects={projects}
          onUpdateProjects={handleUpdateProjects}
        />
      )}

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
