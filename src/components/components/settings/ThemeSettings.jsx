import React from "react";

const THEME_OPTIONS = [
  { id: "dark", label: "Dark Mode", icon: "🌙", desc: "High-contrast dark developer workspace" },
  { id: "light", label: "Light Mode", icon: "☀️", desc: "Bright daytime interface" }
];

const ThemeSettings = React.memo(function ThemeSettings({
  resolvedTheme,
  themePreference = resolvedTheme,
  onSelectTheme
}) {
  return (
    <div className="dashboard-panel-card" style={{ marginBottom: 18 }}>
      <div className="panel-header-row">
        <div className="panel-title-group">
          <h3>🎨 Appearance</h3>
          <p>Choose your preferred theme. Saved automatically and applied across all modules.</p>
        </div>
        <span className="tag-pill">
          Active: {resolvedTheme === "light" ? "Light Mode" : "Dark Mode"}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Theme preference"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginTop: 12
        }}
      >
        {THEME_OPTIONS.map((opt) => {
          const selected = themePreference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelectTheme(opt.id)}
              style={{
                textAlign: "left",
                padding: "12px 14px",
                borderRadius: "10px",
                cursor: "pointer",
                background: selected ? "rgba(99, 102, 241, 0.12)" : "var(--bg-surface-elevated)",
                border: selected ? "1px solid var(--primary)" : "1px solid var(--border-main)",
                color: "var(--text-main)",
                transition: "var(--transition)"
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>
                {opt.icon} {opt.label} {selected && "✓"}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{opt.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
});

export default ThemeSettings;
