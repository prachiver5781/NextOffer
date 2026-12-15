import React from "react";
import { TOPIC_STATUSES } from "../../utils/roadmapUtils";

const RoadmapTopic = React.memo(function RoadmapTopic({
  topic,
  index,
  status = "Not Started",
  isNextRecommended = false,
  onChangeStatus
}) {
  const isCompleted = status === "Completed";
  const isInProgress = status === "In Progress";

  return (
    <article
      id={`topic-${topic.id}`}
      tabIndex={-1}
      className={`topic-item ${
        isCompleted ? "topic-completed" : isInProgress ? "topic-in-progress" : ""
      } ${isNextRecommended ? "topic-recommended-next" : ""}`}
    >
      <div className="topic-number">{String(index + 1).padStart(2, "0")}</div>

      <div className="topic-content">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h5 style={{ margin: 0 }}>{topic.name}</h5>
          {isNextRecommended && !isCompleted && (
            <span className="topic-next-indicator">Recommended Next</span>
          )}
        </div>
        <p className="topic-explanation">{topic.why}</p>
        <div className="practice-box">
          <span className="practice-label">✦ TRY IT</span>
          <p>{topic.practice}</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 }}>
        <select
          aria-label={`Status for ${topic.name}`}
          value={status}
          onChange={(e) => onChangeStatus(topic.id, e.target.value)}
          className="custom-input"
          style={{ fontSize: 12, padding: "5px 8px", minWidth: 125 }}
        >
          {TOPIC_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
});

export default RoadmapTopic;
