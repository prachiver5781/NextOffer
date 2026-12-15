import React, { useEffect, useState, useMemo, useCallback, useContext } from "react";
import { Link, useParams } from "react-router-dom";
import { ReactReduxContext } from "react-redux";
import { roadmapData } from "./data/roadmapData";
import { AuthContext } from "./context/AuthContext";
import RoadmapTopic from "./components/roadmap/RoadmapTopic";
import RoadmapProgress from "./components/roadmap/RoadmapProgress";
import LearningResources from "./components/roadmap/LearningResources";
import {
  getActiveRoadmap,
  setActiveRoadmap,
  loadUserRoadmapProgress,
  saveUserRoadmapProgress,
  resetUserRoadmapProgress,
  calculateRoadmapStats,
  getPersonalizedRoadmapSuggestions
} from "./utils/roadmapUtils";
import { updateRoadmapProgressPercent } from "./store/slices/progressSlice";
import "./styles/CareerDetails.css";

export default function CareerDetails({ currentUser: propsUser }) {
  const { title } = useParams();
  const careerName = title || "";
  const auth = useContext(AuthContext);
  const reduxCtx = useContext(ReactReduxContext);
  const currentUser = propsUser || auth?.currentUser || null;
  const userKey = currentUser?.id || currentUser?.email || "guest";

  const career = roadmapData.roleDescriptions[careerName];
  const specialization = roadmapData.specializations[careerName];

  const [progressData, setProgressData] = useState(() =>
    loadUserRoadmapProgress(currentUser, careerName)
  );
  const [activeCareer, setActiveCareer] = useState(() => getActiveRoadmap(currentUser));
  const [expandedStages, setExpandedStages] = useState({ 1: true, 2: true, 5: true });
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    setProgressData(loadUserRoadmapProgress(currentUser, careerName));
    setActiveCareer(getActiveRoadmap(currentUser));
  }, [userKey, careerName]);

  const stats = useMemo(
    () => calculateRoadmapStats(careerName, progressData),
    [careerName, progressData]
  );

  useEffect(() => {
    if (!careerName) return;
    saveUserRoadmapProgress(currentUser, careerName, progressData);
    if (reduxCtx?.store) {
      reduxCtx.store.dispatch(updateRoadmapProgressPercent(stats.overallPercent));
    }
  }, [currentUser, careerName, progressData, stats.overallPercent, reduxCtx]);

  const handleStatusChange = useCallback((topicId, nextStatus) => {
    setProgressData((prev) => ({
      ...prev,
      topicStatuses: {
        ...(prev.topicStatuses || {}),
        [topicId]: nextStatus
      }
    }));
  }, []);

  const toggleTask = useCallback((id) => {
    setProgressData((prev) => {
      const current = Array.isArray(prev.checklist) ? prev.checklist : [];
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return { ...prev, checklist: next };
    });
  }, []);

  const handleConfirmReset = useCallback(() => {
    const empty = resetUserRoadmapProgress(currentUser, careerName);
    setProgressData(empty);
    setShowResetConfirm(false);
  }, [currentUser, careerName]);

  const handleSetAsActive = useCallback(() => {
    setActiveRoadmap(currentUser, careerName);
    setActiveCareer(careerName);
  }, [currentUser, careerName]);

  const handleRemoveActive = useCallback(() => {
    setActiveRoadmap(currentUser, "");
    setActiveCareer("");
  }, [currentUser]);

  const toggleStage = useCallback((semester) => {
    setExpandedStages((prev) => ({
      ...prev,
      [semester]: prev[semester] === undefined ? false : !prev[semester]
    }));
  }, []);

  const handleContinueLearning = useCallback((nextTopic) => {
    if (!nextTopic) return;
    setExpandedStages((prev) => ({
      ...prev,
      [nextTopic.semester]: true
    }));
    const topicId = nextTopic.id;
    requestAnimationFrame(() => {
      const el = document.getElementById(`topic-${topicId}`);
      if (el) {
        if (typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        el.focus({ preventScroll: true });
      }
    });
  }, []);

  const suggestions = useMemo(
    () => getPersonalizedRoadmapSuggestions(careerName, progressData, currentUser),
    [careerName, progressData, currentUser]
  );

  if (!career || !specialization) {
    return (
      <main className="career-details">
        <div className="career-not-found">
          <h1>Career not found</h1>
          <p>Please select a career from the roadmap page.</p>
          <Link className="career-primary-button" to="/roadmap">
            Back to Career Roadmaps →
          </Link>
        </div>
      </main>
    );
  }

  const checklist = roadmapData.placementChecklist;
  const completedChecklist = progressData.checklist || [];
  const topicStatuses = progressData.topicStatuses || {};
  const isTargetCareer = activeCareer === careerName;

  const renderSemester = (item) => {
    const stageTopics = item.topics || [];
    const stageCompleted = stageTopics.filter(
      (t) => (topicStatuses[`${item.semester}-${t.name}`] || "Not Started") === "Completed"
    ).length;
    const stageTotal = stageTopics.length;
    const stagePercent = stageTotal > 0 ? Math.round((stageCompleted / stageTotal) * 100) : 0;
    const isExpanded = expandedStages[item.semester] ?? item.semester <= 2;

    return (
      <article className="semester-card stage-module-card" key={item.semester}>
        <div className="stage-module-header">
          <div className="stage-module-title-block">
            <div className="semester-card-header" style={{ marginBottom: 4 }}>
              <span className="semester-number">STAGE {item.semester}</span>
              <span className="stage-topic-count">
                {stageCompleted}/{stageTotal} topics completed ({stagePercent}%)
              </span>
            </div>
            <h4 className="semester-title" style={{ margin: 0 }}>{item.title}</h4>
          </div>

          <button
            type="button"
            className="secondary-button stage-collapse-btn"
            onClick={() => toggleStage(item.semester)}
            aria-expanded={isExpanded}
          >
            {isExpanded ? "Collapse ↑" : "Expand ↓"}
          </button>
        </div>

        <div className="progress-bar-track" style={{ height: 5, margin: "10px 0 8px" }}>
          <div className="progress-bar-fill" style={{ width: `${stagePercent}%` }} />
        </div>

        {isExpanded && (
          <div className="stage-module-body">
            <p className="semester-goal">{item.goal}</p>

            <div className="semester-prerequisite">
              <span className="info-icon">↗</span>
              <div>
                <strong>Prerequisites</strong>
                <p>{item.prerequisites}</p>
              </div>
            </div>

            <div className="topic-list">
              {stageTopics.map((topic, index) => {
                const topicId = `${item.semester}-${topic.name}`;
                return (
                  <RoadmapTopic
                    key={topicId}
                    topic={{ ...topic, id: topicId }}
                    index={index}
                    status={topicStatuses[topicId] || "Not Started"}
                    isNextRecommended={stats.nextTopic?.id === topicId}
                    onChangeStatus={handleStatusChange}
                  />
                );
              })}
            </div>

            <div className="semester-project">
              <div className="project-icon">✧</div>
              <div className="project-content">
                <span className="content-eyebrow">STAGE PROJECT</span>
                <h5>Semester project</h5>
                <p>{item.project}</p>
              </div>
            </div>

            <LearningResources resources={item.resources} />
          </div>
        )}
      </article>
    );
  };

  return (
    <main className="career-details">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <Link className="back-link" to="/roadmap">
          ← All Career Roadmaps
        </Link>

        <button
          type="button"
          className={isTargetCareer ? "btn-secondary-dark" : "btn-primary-gradient"}
          onClick={isTargetCareer ? handleRemoveActive : handleSetAsActive}
        >
          {isTargetCareer ? "Remove Target ×" : "Set as Target ◎"}
        </button>
      </div>

      <header className="career-details-header">
        <div className="header-glow" />
        <p className="career-eyebrow">
          <span className="eyebrow-dot" />
          NEXTOFFER CAREER PLANNER
        </p>

        <div className="career-title">
          <span className="career-icon-large">{career.icon}</span>
          <div>
            <p className="career-title-label">YOUR CAREER PATH</p>
            <h1>{careerName}</h1>
          </div>
        </div>

        <p className="career-summary">{career.summary}</p>

        <div className="career-fit">
          <span className="fit-icon">✦</span>
          <div>
            <strong>Is this career for you?</strong>
            <p>{career.fit}</p>
          </div>
        </div>

        <p className="career-skills-heading">SKILLS YOU&apos;LL BUILD</p>
        <div className="skill-chips">
          {career.skills.map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      </header>

      <RoadmapProgress
        stats={stats}
        suggestions={suggestions}
        onContinueLearning={handleContinueLearning}
        onResetRequest={() => setShowResetConfirm(true)}
      />

      <section className="learning-section">
        <div className="section-heading">
          <div>
            <p className="career-eyebrow">STAGE-BY-STAGE MODULES</p>
            <h2>Structured Learning Stages</h2>
            <p className="section-description">
              Expand any learning stage to update topic statuses and access resources.
            </p>
          </div>
          <span className="journey-badge">✧ 8 Learning Stages</span>
        </div>

        <section className="roadmap-group">
          <div className="roadmap-group-heading">
            <div className="group-icon">01</div>
            <div className="group-heading-copy">
              <h3>Common Foundations</h3>
              <p>Stages 1–4 · Core computer science &amp; programming foundations</p>
            </div>
          </div>
          <div className="semester-list">
            {roadmapData.foundations.map(renderSemester)}
          </div>
        </section>

        <section className="roadmap-group specialization-section">
          <div className="roadmap-group-heading">
            <div className="group-icon">02</div>
            <div className="group-heading-copy">
              <h3>Career Specialization</h3>
              <p>Stages 5–8 · Role-focused depth for {careerName}</p>
            </div>
          </div>
          <div className="semester-list">
            {specialization.map(renderSemester)}
          </div>
        </section>
      </section>

      <section className="placement-section">
        <div className="placement-header">
          <div className="placement-icon">✓</div>
          <div>
            <p className="career-eyebrow">FINAL PREPARATION CHECKLIST</p>
            <h2>Placement Checklist</h2>
            <p>Track key readiness milestones toward internships and interviews.</p>
          </div>
        </div>

        <div className="checklist-progress">
          <div className="progress-label-row">
            <span>Checklist progress</span>
            <strong>{stats.checklistPercent}%</strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={stats.checklistPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Placement checklist progress"
          >
            <div className="progress-fill" style={{ width: `${stats.checklistPercent}%` }} />
          </div>
          <p className="progress-caption">
            {completedChecklist.length} of {checklist.length} tasks completed
          </p>
        </div>

        <div className="placement-task-list">
          {checklist.map((task) => {
            const isCompleted = completedChecklist.includes(task.id);
            return (
              <label
                className={`placement-task ${isCompleted ? "is-completed" : ""}`}
                key={task.id}
              >
                <input
                  type="checkbox"
                  checked={isCompleted}
                  onChange={() => toggleTask(task.id)}
                />
                <span className="custom-checkbox">{isCompleted ? "✓" : ""}</span>
                <span className="placement-task-content">
                  <strong>{task.title}</strong>
                  <small>{task.detail}</small>
                </span>
                <span className="task-status">{isCompleted ? "Completed" : "To do"}</span>
              </label>
            );
          })}
        </div>
      </section>

      {showResetConfirm && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Roadmap Reset"
        >
          <div className="modal-dialog-card">
            <h3 style={{ margin: "0 0 8px" }}>Reset {careerName} Roadmap?</h3>
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.5 }}>
              This will clear all topic statuses and placement checklist progress for <strong>{careerName}</strong>.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn-secondary-dark"
                onClick={() => setShowResetConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary-gradient"
                onClick={handleConfirmReset}
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="career-details-footer">
        <div className="footer-brand-area">
          <span className="footer-brand">NextOffer</span>
          <p>Your next opportunity starts with what you learn today.</p>
        </div>
        <div className="footer-links">
          <Link to="/roadmap">← Explore another career</Link>
          <a className="external-roadmap-link" href="https://roadmap.sh/" target="_blank" rel="noopener noreferrer">
            Explore more roadmaps <span aria-hidden="true"> ↗</span>
          </a>
        </div>
      </footer>
    </main>
  );
}
