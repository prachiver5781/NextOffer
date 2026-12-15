import React from "react";

const CodeEditor = React.memo(function CodeEditor({
  questionTitle,
  language,
  code,
  isDirty,
  isRunning,
  onChangeCode,
  onResetCode,
  onRunCode,
  onSubmitCode
}) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 8
        }}
      >
        <span style={{ fontSize: 12, color: isDirty ? "#f59e0b" : "var(--text-muted)" }}>
          {isDirty ? "● Unsaved draft edits (auto-saved locally per user)" : "Draft saved for this question & language"}
        </span>
        <button className="view-code-btn" type="button" onClick={onResetCode}>
          ↺ Reset code
        </button>
      </div>

      <textarea
        aria-label={`${language} code editor for ${questionTitle}`}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        style={{
          width: "100%",
          minHeight: 240,
          resize: "vertical",
          fontFamily: "var(--font-mono)",
          fontSize: 13,
          background: "#0a0e1a",
          color: "#a5b4fc",
          padding: 14,
          borderRadius: 8,
          border: "1px solid var(--border-main)",
          outline: "none",
          lineHeight: 1.6,
          tabSize: 2
        }}
        value={code}
        onChange={(e) => onChangeCode(e.target.value)}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginTop: 12
        }}
      >
        <span style={{ color: "var(--text-subtle)", fontSize: 12 }}>
          Run Code tests sample/custom input without counting as a submission. Submit Code grades sample test cases and saves to history.
        </span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="view-code-btn"
            type="button"
            disabled={isRunning}
            onClick={onRunCode}
          >
            {isRunning ? "Running…" : "▶ Run Code"}
          </button>
          <button
            className="btn-primary-gradient"
            type="button"
            disabled={isRunning}
            onClick={onSubmitCode}
          >
            {isRunning ? "Submitting…" : "Submit Code ✓"}
          </button>
        </div>
      </div>
    </div>
  );
});

export default CodeEditor;
