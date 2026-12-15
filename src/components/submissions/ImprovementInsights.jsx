import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { calculatePracticeAnalytics } from "../../utils/practiceUtils";
import { calculateInterviewAnalytics } from "../../utils/interviewUtils";

const ImprovementInsights = React.memo(function ImprovementInsights({
  practiceSubmissions = [],
  interviewSubmissions = [],
  roadmapActivities = []
}) {
  const insights = useMemo(() => {
    const totalRecords = practiceSubmissions.length + interviewSubmissions.length;
    if (totalRecords < 2 && roadmapActivities.length === 0) {
      return null;
    }

    const practiceStats = calculatePracticeAnalytics(practiceSubmissions);
    const interviewStats = calculateInterviewAnalytics(interviewSubmissions);
    const items = [];

    if (practiceStats.weakTopics.length > 0) {
      const weak = practiceStats.weakTopics[0];
      items.push({
        id: "weak_practice",
        label: "Needs More Practice",
        text: `${weak.topic} currently has ${weak.accuracy}% accuracy across ${weak.attempts} attempts.`,
        link: "/topics",
        cta: "Revise Topic"
      });
    }

    if (practiceStats.mostAttemptedTopics.length > 0) {
      const top = practiceStats.mostAttemptedTopics[0];
      items.push({
        id: "freq_topic",
        label: "Most Attempted Topic",
        text: `You have practiced ${top.topic} the most (${top.attempts} attempts, ${top.accuracy}% accuracy).`,
        link: "/topics",
        cta: "Continue"
      });
    }

    const strongTopic = (practiceStats.topicAccuracy || []).find(
      (t) => t.attempts >= 2 && t.accuracy >= 80
    );
    if (strongTopic) {
      items.push({
        id: "strong_area",
        label: "Strong Area",
        text: `Consistent accuracy in ${strongTopic.topic} (${strongTopic.accuracy}% across ${strongTopic.attempts} submissions).`,
        link: "/notes",
        cta: "Add Notes"
      });
    }

    if ((interviewStats.revisionTopics || []).length > 0) {
      items.push({
        id: "weak_interview",
        label: "Suggested for Revision",
        text: `Review ${interviewStats.revisionTopics.slice(0, 2).join(", ")} flagged during recent mock interviews.`,
        link: "/mock-interview",
        cta: "Practice Interview"
      });
    }

    return items;
  }, [practiceSubmissions, interviewSubmissions, roadmapActivities.length]);

  return (
    <section className="dashboard-panel-card progress-insights-card" aria-label="Improvement Insights">
      <div className="panel-header-row" style={{ marginBottom: 10 }}>
        <div className="panel-title-group">
          <h3>Improvement Insights</h3>
          <p>Reflection prompts generated strictly from your recorded attempts.</p>
        </div>
      </div>

      {!insights || insights.length === 0 ? (
        <div className="empty-state-box">
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
            Complete at least 2 coding attempts or mock interviews to unlock personalized improvement insights.
          </p>
        </div>
      ) : (
        <div className="insights-compact-grid">
          {insights.map((ins) => (
            <div key={ins.id} className="insight-compact-item">
              <span className="insight-tag">{ins.label}</span>
              <p>{ins.text}</p>
              <Link to={ins.link} className="panel-link-text">
                {ins.cta} →
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
});

export default ImprovementInsights;
