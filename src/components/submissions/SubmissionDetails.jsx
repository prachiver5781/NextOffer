import React from "react";
import { normalizeSubmissionStatus } from "../../utils/practiceUtils";

const SubmissionDetails = React.memo(function SubmissionDetails({
  submission,
  previousAttempts = [],
  onRetry,
  onClose
}) {
  if (!submission) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Submission Details">
      <div className="modal-dialog-card wide">
        <div className="modal-header-row">
          <div>
            <span className="badge-tag-purple">{submission.topicTitle || "Practice"}</span>
            <h3 style={{ marginTop: "4px" }}>{submission.questionTitle}</h3>
          </div>
          <button type="button" className="close-modal-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div style={{ marginBottom: "16px", fontSize: "13px", color: "var(--text-muted)" }}>
          Submitted on{" "}
          <strong>
            {submission.submittedAt && !Number.isNaN(Date.parse(submission.submittedAt))
              ? new Date(submission.submittedAt).toLocaleString()
              : submission.submittedAt || "—"}
          </strong>{" "}
          • Language: <strong>{submission.language || "JavaScript"}</strong> • Status:{" "}
          <strong>{normalizeSubmissionStatus(submission.status)}</strong>
          {typeof submission.passedCases === "number" && typeof submission.totalCases === "number" && (
            <span>
              {" "}
              ({submission.passedCases}/{submission.totalCases} cases)
            </span>
          )}
          {submission.problemUrl && (
            <span style={{ marginLeft: 12 }}>
              •{" "}
              <a
                href={submission.problemUrl}
                target="_blank"
                rel="noreferrer"
                style={{ color: "var(--cyan)", textDecoration: "underline" }}
              >
                View Original Problem ↗
              </a>
            </span>
          )}
        </div>

        {submission.sampleTest && (
          <div style={{ padding: "12px", marginBottom: "12px", borderRadius: "8px", border: "1px solid var(--border-main)", fontSize: "13px" }}>
            <strong>Sample test case</strong>
            <p style={{ marginTop: "6px", color: "var(--text-muted)", marginBottom: 0 }}>{submission.sampleTest}</p>
          </div>
        )}

        {submission.output !== undefined && (
          <div style={{ padding: "12px", marginBottom: "12px", borderRadius: "8px", border: "1px solid var(--border-main)", fontSize: "13px" }}>
            <strong>Execution output</strong>
            <pre style={{ whiteSpace: "pre-wrap", overflowX: "auto", marginTop: "6px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
              {submission.output || "No output captured."}
            </pre>
          </div>
        )}

        <div style={{ background: "#0a0e1a", padding: "16px", borderRadius: "10px", border: "1px solid var(--border-main)", overflowX: "auto" }}>
          <pre style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "#c7d2fe", lineHeight: "1.6", margin: 0 }}>
            {submission.code || "// No code captured"}
          </pre>
        </div>

        {previousAttempts.length > 1 && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 8, border: "1px solid var(--border-main)", fontSize: 12.5 }}>
            <strong>Attempt History for this Problem ({previousAttempts.length} attempts)</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--text-muted)" }}>
              {previousAttempts.slice(0, 5).map((att) => (
                <li key={att.id}>
                  {normalizeSubmissionStatus(att.status)} · {att.language} ·{" "}
                  {att.submittedAt ? new Date(att.submittedAt).toLocaleString() : "Recently"}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: "20px" }}>
          {onRetry && (
            <button
              type="button"
              className="btn-secondary-dark"
              onClick={() => onRetry(submission)}
            >
              ↻ Retry Problem
            </button>
          )}
          <button type="button" className="btn-primary-gradient" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
});

export default SubmissionDetails;
