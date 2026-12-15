import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { calculateProfileCompletion } from "../utils/profileUtils";

const ProfileCompletionCard = React.memo(function ProfileCompletionCard({
  currentUser,
  onOpenEdit
}) {
  const navigate = useNavigate();
  const [showAllMissing, setShowAllMissing] = useState(false);

  const {
    percentage,
    completedCount,
    totalCount,
    missingSections
  } = useMemo(() => calculateProfileCompletion(currentUser), [currentUser]);

  const status = useMemo(() => {
    if (percentage === 100) return { text: "Profile Complete", className: "status-complete" };
    if (percentage >= 80) return { text: "Strong Profile", className: "status-strong" };
    if (percentage >= 50) return { text: "In Progress", className: "status-progress" };
    return { text: "Needs Attention", className: "status-attention" };
  }, [percentage]);

  const contextualMessage = useMemo(() => {
    if (percentage === 100) {
      return "All core profile sections are ready for resume sync and placement applications.";
    }
    if (percentage >= 70) {
      return "Almost there—complete a few remaining details to reach 100%.";
    }
    return "Fill in your career goals, skills, and links so your resume and stats stay up to date.";
  }, [percentage]);

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const ringStroke = percentage >= 80 ? "#10b981" : percentage >= 50 ? "#6366f1" : "#f59e0b";

  const visibleMissing = showAllMissing ? missingSections : missingSections.slice(0, 3);
  const hiddenCount = Math.max(0, missingSections.length - 3);

  const handleActionClick = (itemId) => {
    if (itemId === "portfolioOrProject") {
      navigate("/projects");
    } else if (onOpenEdit) {
      onOpenEdit();
    }
  };

  return (
    <div className="dashboard-panel-card profile-completion-compact">
      <div className="completion-compact-top">
        <div className="completion-ring-group">
          <div className="completion-svg-ring" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke="var(--border-main)"
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={radius}
                fill="none"
                stroke={ringStroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 28 28)"
              />
            </svg>
            <span data-testid="profile-completion-percentage" className="completion-ring-value">
              {percentage}%
            </span>
          </div>

          <div className="completion-copy-block">
            <div className="completion-title-row">
              <h3>Profile Completion</h3>
              <span className={`completion-status-badge ${status.className}`}>{status.text}</span>
            </div>
            <p className="completion-subtext">
              {completedCount} of {totalCount} core items completed · {contextualMessage}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary-gradient completion-cta-btn"
          onClick={onOpenEdit}
        >
          {percentage === 100 ? "Update Profile" : "Complete Profile →"}
        </button>
      </div>

      {missingSections.length > 0 && (
        <div className="completion-missing-bar">
          <div className="completion-missing-chips">
            <span className="completion-missing-label">Next items:</span>
            {visibleMissing.map((item) => (
              <button
                key={item.id}
                type="button"
                className="completion-missing-chip"
                onClick={() => handleActionClick(item.id)}
              >
                + {item.label}
              </button>
            ))}
          </div>

          {hiddenCount > 0 && (
            <button
              type="button"
              className="panel-link-text completion-view-all-btn"
              onClick={() => setShowAllMissing((prev) => !prev)}
            >
              {showAllMissing ? "Show Less" : `View All (${missingSections.length})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
});

export default ProfileCompletionCard;
