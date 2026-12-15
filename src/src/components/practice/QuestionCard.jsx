import React from "react";

const QuestionCard = React.memo(function QuestionCard({
  question,
  attemptStatus = "Unsolved",
  isFavourited = false,
  onToggleFavourite,
  onSolveProblem
}) {
  const renderPlatformBadge = (plat) => {
    switch (plat) {
      case "LeetCode":
        return <span className="platform-badge platform-badge-leetcode">🟠 LeetCode</span>;
      case "Codeforces":
        return <span className="platform-badge platform-badge-codeforces">🔵 Codeforces</span>;
      case "GeeksforGeeks":
        return <span className="platform-badge platform-badge-gfg">🟢 GeeksforGeeks</span>;
      default:
        return <span className="tag-pill">{plat || "NextOffer"}</span>;
    }
  };

  const renderDifficultyBadge = (diff) => {
    switch (diff) {
      case "Easy":
        return <span className="difficulty-badge-easy">Easy</span>;
      case "Medium":
        return <span className="difficulty-badge-medium">Medium</span>;
      case "Hard":
        return <span className="difficulty-badge-hard">Hard</span>;
      default:
        return <span className="tag-pill">{diff}</span>;
    }
  };

  return (
    <article className="question-card-api">
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 10
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {renderPlatformBadge(question.platform)}
            {renderDifficultyBadge(question.difficulty)}
            <span className="tag-pill" style={{ fontSize: 10.5 }}>
              {question.primaryTopic}
            </span>
          </div>

          <button
            type="button"
            className="favourite-star-btn"
            onClick={() => onToggleFavourite(question.id)}
            title={isFavourited ? "Remove from favourites" : "Save to favourites"}
            aria-label={isFavourited ? `Remove ${question.name} from favourites` : `Save ${question.name} to favourites`}
            style={{ color: isFavourited ? "#f59e0b" : "var(--text-muted)" }}
          >
            {isFavourited ? "★" : "☆"}
          </button>
        </div>

        <h3
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: "var(--text-main)",
            marginBottom: 6,
            lineHeight: 1.35
          }}
        >
          {question.name}
        </h3>

        <p
          style={{
            fontSize: 12.5,
            color: "var(--text-muted)",
            lineHeight: 1.5,
            marginBottom: 12,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden"
          }}
        >
          {question.prompt || "Solve this algorithmic challenge to sharpen your problem solving skills."}
        </p>

        <div
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            marginBottom: 12,
            alignItems: "center"
          }}
        >
          {(question.tags || []).slice(0, 3).map((tag, idx) => (
            <span key={`${question.id}_tag_${idx}`} style={{ fontSize: 11, color: "var(--text-muted)" }}>
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingTop: 12,
          borderTop: "1px solid var(--border-subtle)",
          flexWrap: "wrap"
        }}
      >
        <div>
          {attemptStatus === "Solved" ? (
            <span
              style={{
                color: "#10b981",
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 4
              }}
            >
              ✓ Solved
            </span>
          ) : attemptStatus === "Attempted" ? (
            <span style={{ color: "#f59e0b", fontSize: 12, fontWeight: 700 }}>
              ● Attempted
            </span>
          ) : (
            <span style={{ color: "var(--text-subtle)", fontSize: 11.5 }}>
              Unsolved
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {question.url && (
            <a
              href={question.url}
              target="_blank"
              rel="noreferrer"
              className="view-code-btn"
              style={{ fontSize: 12, textDecoration: "none", padding: "5px 10px" }}
            >
              Details ↗
            </a>
          )}
          <button
            type="button"
            className="btn-primary-gradient"
            style={{ fontSize: 12, padding: "5px 12px", borderRadius: "6px" }}
            onClick={() => onSolveProblem(question)}
          >
            Solve Problem →
          </button>
        </div>
      </div>
    </article>
  );
});

export default QuestionCard;
