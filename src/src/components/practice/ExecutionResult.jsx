import React from "react";

const ExecutionResult = React.memo(function ExecutionResult({ result, onRetry }) {
  if (!result) return null;

  const isSuccess = result.state === "success";
  const isRunning = result.state === "running";
  const isWrongAnswer = result.state === "wrong-answer";
  const isServiceError = result.state === "service-error" || result.state === "timeout";

  const title = isSuccess
    ? "Execution completed"
    : isRunning
    ? "Executing code…"
    : isWrongAnswer
    ? "Wrong Answer on sample test case"
    : result.state === "compile-error"
    ? "Compilation failed"
    : result.state === "runtime-error"
    ? "Runtime error"
    : result.state === "timeout"
    ? "Request timed out"
    : "Execution service unavailable";

  const borderColor = isSuccess
    ? "rgba(16,185,129,.35)"
    : isRunning
    ? "rgba(99,102,241,.35)"
    : "rgba(239,68,68,.35)";

  const bgColor = isSuccess
    ? "rgba(16,185,129,.10)"
    : isRunning
    ? "rgba(99,102,241,.10)"
    : "rgba(239,68,68,.10)";

  return (
    <div
      role="status"
      style={{
        marginTop: 12,
        padding: 12,
        borderRadius: 8,
        background: bgColor,
        border: `1px solid ${borderColor}`,
        color: "var(--text-main)",
        fontSize: 13
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <strong>{title}</strong>
        {isServiceError && onRetry && (
          <button
            type="button"
            className="btn-secondary-dark"
            style={{ fontSize: 11.5, padding: "4px 10px" }}
            onClick={onRetry}
          >
            ↻ Retry Execution
          </button>
        )}
      </div>

      <pre
        style={{
          whiteSpace: "pre-wrap",
          overflowX: "auto",
          marginTop: 8,
          marginBottom: 0,
          fontFamily: "var(--font-mono)",
          fontSize: 12.5
        }}
      >
        {result.output}
      </pre>
    </div>
  );
});

export default ExecutionResult;
