import React from "react";

const TestCasePanel = React.memo(function TestCasePanel({
  question,
  customInput,
  onChangeCustomInput,
  testSummary
}) {
  const cases = Array.isArray(question?.testCases) ? question.testCases : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <div style={{ padding: 12, background: "var(--bg-app)", borderRadius: 8, border: "1px solid var(--border-main)" }}>
          <strong style={{ fontSize: 12 }}>Sample Input / Output</strong>
          <p style={{ fontSize: 12.5, marginTop: 6, whiteSpace: "pre-wrap", color: "var(--text-muted)", marginBottom: 0 }}>
            {question?.sampleTest || "No sample test case available."}
          </p>
        </div>

        <div style={{ padding: 12, background: "var(--bg-app)", borderRadius: 8, border: "1px solid var(--border-main)" }}>
          <label htmlFor={`stdin-${question?.id}`} style={{ fontSize: 12, fontWeight: 700 }}>
            Custom Program Input / stdin (Optional)
          </label>
          <textarea
            id={`stdin-${question?.id}`}
            rows={2}
            value={customInput}
            onChange={(e) => onChangeCustomInput(e.target.value)}
            placeholder="Input passed to your program when clicking Run Code…"
            style={{
              width: "100%",
              marginTop: 6,
              padding: 8,
              background: "var(--bg-card)",
              color: "var(--text-main)",
              border: "1px solid var(--border-main)",
              borderRadius: 6
            }}
          />
        </div>
      </div>

      {cases.length > 0 && (
        <div style={{ padding: 12, background: "var(--bg-app)", borderRadius: 8, border: "1px solid var(--border-main)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <strong style={{ fontSize: 12 }}>Sample Test Cases ({cases.length})</strong>
            {testSummary && (
              <span
                className="tag-pill"
                style={{
                  fontSize: 11,
                  color: testSummary.allPassed ? "#10b981" : "#f59e0b"
                }}
              >
                {testSummary.passed} / {testSummary.total} passed
              </span>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(testSummary?.results || cases.map((tc, i) => ({
              index: i + 1,
              input: tc.input || "(stdin empty)",
              expectedOutput: tc.expectedOutput,
              actualOutput: null,
              passed: null
            }))).map((item) => (
              <div
                key={item.index}
                style={{
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--border-main)",
                  background: "var(--bg-surface)",
                  fontSize: 12
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: 4 }}>
                  <span>Case #{item.index}</span>
                  {item.passed !== null && (
                    <span style={{ color: item.passed ? "#10b981" : "#f87171" }}>
                      {item.passed ? "✓ Passed" : "✕ Failed"}
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--text-muted)" }}>
                  Input: <code>{item.input || "(none)"}</code> · Expected: <code>{item.expectedOutput}</code>
                  {item.actualOutput !== null && (
                    <> · Actual: <code>{item.actualOutput || "(empty)"}</code></>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default TestCasePanel;
