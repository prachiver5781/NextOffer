import React, { useState, useMemo, useEffect, useCallback } from "react";
import { getSubmissions, deleteSubmission, clearSubmissions } from "./submissionUtils";
import { calculatePracticeAnalytics } from "./utils/practiceUtils";
import { roadmapData } from "./data/roadmapData";
import { loadUserRoadmapProgress } from "./utils/roadmapUtils";
import ActivityTimeline from "./components/submissions/ActivityTimeline";
import PracticeSubmissions from "./components/submissions/PracticeSubmissions";
import InterviewSubmissions from "./components/submissions/InterviewSubmissions";
import ImprovementInsights from "./components/submissions/ImprovementInsights";
import "./styles/Submissions.css";

export default function Submissions({ currentUser }) {
  const userKey = currentUser?.id || currentUser?.email || "guest";
  const [activeTab, setActiveTab] = useState("timeline");
  const [storedSubmissions, setStoredSubmissions] = useState(() => getSubmissions(currentUser));

  useEffect(() => {
    setStoredSubmissions(getSubmissions(currentUser));
  }, [userKey, currentUser]);

  const practiceSubmissions = useMemo(() => {
    const fromUser = Array.isArray(currentUser?.submissions) ? currentUser.submissions : [];
    const ids = new Set(fromUser.map((s) => s.id));
    const merged = [...fromUser];

    for (const item of storedSubmissions) {
      if (item.recordType === "practice" && item.id && !ids.has(item.id)) {
        merged.push(item);
        ids.add(item.id);
      }
    }
    return merged;
  }, [currentUser?.submissions, storedSubmissions]);

  const interviewSubmissions = useMemo(
    () =>
      storedSubmissions.filter(
        (item) => item.recordType === "interview" || item.source === "Mock Interview"
      ),
    [storedSubmissions]
  );

  const roadmapActivities = useMemo(() => {
    const roleTitles = Object.keys(roadmapData?.roleDescriptions || {});
    const events = [];

    for (const careerTitle of roleTitles) {
      const saved = loadUserRoadmapProgress(currentUser, careerTitle);
      const statuses = saved?.topicStatuses || {};
      for (const [topicId, st] of Object.entries(statuses)) {
        if (st === "Completed") {
          const cleanName = topicId.includes("-") ? topicId.slice(topicId.indexOf("-") + 1) : topicId;
          events.push({
            id: `${careerTitle}_${topicId}`,
            title: `Completed roadmap topic: ${cleanName}`,
            meta: `${careerTitle} · Status: Completed`,
            actionLink: `/careers/${encodeURIComponent(careerTitle)}`,
            dateKey: `${careerTitle} Track`,
            timestamp: 1,
            positive: true
          });
        }
      }
    }
    return events;
  }, [currentUser, userKey]);

  const overviewStats = useMemo(() => {
    const practiceStats = calculatePracticeAnalytics(practiceSubmissions);
    const recentCount =
      practiceSubmissions.length + interviewSubmissions.length + roadmapActivities.length;
    return {
      totalAttempts: practiceStats.totalSubmissions,
      distinctSolved: practiceStats.distinctSolved,
      accuracy: practiceStats.accuracy,
      mockInterviews: interviewSubmissions.length,
      recentCount
    };
  }, [practiceSubmissions, interviewSubmissions.length, roadmapActivities.length]);

  const handleDeleteInterview = useCallback(
    (attemptId) => {
      const updated = deleteSubmission(attemptId, currentUser);
      setStoredSubmissions(updated);
    },
    [currentUser]
  );

  const handleClearInterviews = useCallback(() => {
    clearSubmissions(currentUser, "interview");
    setStoredSubmissions(getSubmissions(currentUser));
  }, [currentUser]);

  return (
    <section className="submissions-page">
      <header className="submissions-header">
        <div className="badge-tag-purple">SUBMISSIONS</div>
        <h1>My Submissions</h1>
        <p>
          Review your activity timeline, coding practice history, and mock interview reports in one place.
        </p>
      </header>

      {/* Compact Overview Summary */}
      <div className="submissions-overview-grid">
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Practice Attempts</span>
          <strong className="dashboard-stat-value">{overviewStats.totalAttempts}</strong>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Distinct Solved</span>
          <strong className="dashboard-stat-value" style={{ color: "#10b981" }}>
            {overviewStats.distinctSolved}
          </strong>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Practice Accuracy</span>
          <strong className="dashboard-stat-value" style={{ color: "var(--cyan)" }}>
            {overviewStats.accuracy}%
          </strong>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Mock Interviews</span>
          <strong className="dashboard-stat-value">{overviewStats.mockInterviews}</strong>
        </div>
        <div className="dashboard-stat-card">
          <span className="dashboard-stat-label">Recorded Events</span>
          <strong className="dashboard-stat-value">{overviewStats.recentCount}</strong>
        </div>
      </div>

      {/* Three Organized Tabs */}
      <nav className="resume-tabs-nav submissions-tabs" role="tablist" aria-label="Submissions sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "timeline"}
          className={`resume-tab-btn ${activeTab === "timeline" ? "active" : ""}`}
          onClick={() => setActiveTab("timeline")}
        >
          Activity Timeline ({overviewStats.recentCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "coding"}
          className={`resume-tab-btn ${activeTab === "coding" ? "active" : ""}`}
          onClick={() => setActiveTab("coding")}
        >
          Coding History ({practiceSubmissions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "interview"}
          className={`resume-tab-btn ${activeTab === "interview" ? "active" : ""}`}
          onClick={() => setActiveTab("interview")}
        >
          Interview Reports ({interviewSubmissions.length})
        </button>
      </nav>

      {activeTab === "timeline" && (
        <ActivityTimeline
          practiceSubmissions={practiceSubmissions}
          interviewSubmissions={interviewSubmissions}
          roadmapActivities={roadmapActivities}
        />
      )}

      {activeTab === "coding" && (
        <PracticeSubmissions submissions={practiceSubmissions} />
      )}

      {activeTab === "interview" && (
        <InterviewSubmissions
          attempts={interviewSubmissions}
          onDeleteAttempt={handleDeleteInterview}
          onClearAll={handleClearInterviews}
        />
      )}

      <ImprovementInsights
        practiceSubmissions={practiceSubmissions}
        interviewSubmissions={interviewSubmissions}
        roadmapActivities={roadmapActivities}
      />
    </section>
  );
}
