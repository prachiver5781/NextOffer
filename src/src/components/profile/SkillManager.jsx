import React, { useState, useMemo, useCallback } from "react";
import SkillCard from "./SkillCard";
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  normalizeSkills,
  addSkillToList,
  updateSkillInList,
  removeSkillFromList
} from "../../utils/profileUtils";

const SkillManager = React.memo(function SkillManager({ skills = [], onUpdateSkills }) {
  const normalizedSkills = useMemo(() => normalizeSkills(skills), [skills]);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);
  const [level, setLevel] = useState("Intermediate");
  const [editingId, setEditingId] = useState(null);
  const [filterCategory, setFilterCategory] = useState("All");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (editingId) {
      const result = updateSkillInList(normalizedSkills, editingId, {
        name,
        category,
        level
      });
      if (!result.ok) {
        setError(result.error);
        document.getElementById("skill-name-input")?.focus();
        return;
      }
      onUpdateSkills(result.skills, `Updated skill "${name.trim()}".`);
      setEditingId(null);
      setName("");
      setCategory(SKILL_CATEGORIES[0]);
      setLevel("Intermediate");
      setShowForm(false);
    } else {
      const result = addSkillToList(normalizedSkills, {
        name,
        category,
        level,
        syncToResume: true
      });
      if (!result.ok) {
        setError(result.error);
        document.getElementById("skill-name-input")?.focus();
        return;
      }
      onUpdateSkills(result.skills, `Added "${result.added.name}" to your skills.`);
      setName("");
    }
  };

  const handleStartEdit = useCallback((skill) => {
    setShowForm(true);
    setEditingId(skill.id);
    setName(skill.name);
    setCategory(skill.category);
    setLevel(skill.level);
    setError("");
  }, []);

  const handleCancelEdit = () => {
    setEditingId(null);
    setName("");
    setCategory(SKILL_CATEGORIES[0]);
    setLevel("Intermediate");
    setError("");
    setShowForm(false);
  };

  const handleDelete = useCallback(
    (skillId) => {
      const target = normalizedSkills.find((s) => s.id === skillId);
      const updated = removeSkillFromList(normalizedSkills, skillId);
      if (editingId === skillId) {
        setEditingId(null);
        setName("");
      }
      onUpdateSkills(updated, target ? `Removed "${target.name}" from skills.` : "Skill removed.");
    },
    [normalizedSkills, editingId, onUpdateSkills]
  );

  const handleToggleResumeSync = useCallback(
    (skillId) => {
      const updated = normalizedSkills.map((s) =>
        s.id === skillId ? { ...s, syncToResume: s.syncToResume === false } : s
      );
      onUpdateSkills(updated, "Updated Resume skill selection.");
    },
    [normalizedSkills, onUpdateSkills]
  );

  const filteredSkills = useMemo(() => {
    if (filterCategory === "All") return normalizedSkills;
    return normalizedSkills.filter((s) => s.category === filterCategory);
  }, [normalizedSkills, filterCategory]);

  const groupedSkills = useMemo(() => {
    if (filterCategory !== "All") {
      return filteredSkills.length > 0 ? [[filterCategory, filteredSkills]] : [];
    }
    const groups = {};
    for (const s of filteredSkills) {
      const cat = s.category || "Tools and Technologies";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(s);
    }
    return Object.entries(groups);
  }, [filteredSkills, filterCategory]);

  const syncedCount = useMemo(
    () => normalizedSkills.filter((s) => s.syncToResume !== false).length,
    [normalizedSkills]
  );

  return (
    <div className="dashboard-panel-card skill-manager-compact">
      <div className="panel-header-row" style={{ marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
        <div className="panel-title-group">
          <h3>Skills ({normalizedSkills.length})</h3>
          <p>
            Click ✓ on any chip to include/exclude it from the Resume Builder · {syncedCount} synced.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary-gradient"
          style={{ fontSize: 12.5, padding: "7px 14px" }}
          onClick={() => {
            if (showForm && !editingId) {
              setShowForm(false);
            } else {
              setShowForm(true);
              setError("");
            }
          }}
        >
          {showForm && !editingId ? "Hide Form" : "+ Add Skill"}
        </button>
      </div>

      {/* Inline Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="skill-manager-form" noValidate>
          <div className="skill-form-row">
            <div className="form-field-group" style={{ flex: "1.3 1 160px" }}>
              <label htmlFor="skill-name-input">Skill Name *</label>
              <input
                id="skill-name-input"
                type="text"
                className={`custom-input ${error ? "invalid" : ""}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                }}
                placeholder="e.g. React, Python, SQL"
              />
            </div>

            <div className="form-field-group" style={{ flex: "1 1 150px" }}>
              <label htmlFor="skill-category-select">Category</label>
              <select
                id="skill-category-select"
                className="custom-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field-group" style={{ flex: "0.9 1 130px" }}>
              <label htmlFor="skill-level-select">Self-Assessed Level</label>
              <select
                id="skill-level-select"
                className="custom-input"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="field-error-msg" role="alert" style={{ marginTop: 6 }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 10, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary-dark" onClick={handleCancelEdit}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-gradient">
              {editingId ? "Update Skill" : "Save Skill"}
            </button>
          </div>
        </form>
      )}

      {/* Optional Category Filter Strip */}
      {normalizedSkills.length > 0 && (
        <div className="skills-category-filter-row">
          <button
            type="button"
            className={`topic-category-pill ${filterCategory === "All" ? "active" : ""}`}
            onClick={() => setFilterCategory("All")}
          >
            All ({normalizedSkills.length})
          </button>
          {SKILL_CATEGORIES.filter((cat) => normalizedSkills.some((s) => s.category === cat)).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                className={`topic-category-pill ${filterCategory === cat ? "active" : ""}`}
                onClick={() => setFilterCategory(cat)}
              >
                {cat}
              </button>
            )
          )}
        </div>
      )}

      {/* Compact Wrapping Skill Chips */}
      {filteredSkills.length === 0 ? (
        <div className="empty-state-box" style={{ marginTop: 12 }}>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
            {normalizedSkills.length === 0
              ? "No technical skills added yet. Click + Add Skill above to begin."
              : "No skills match the selected category."}
          </p>
        </div>
      ) : (
        <div className="skills-grouped-sections">
          {groupedSkills.map(([catName, catSkills]) => (
            <div key={catName} className="skills-category-block">
              <div className="skills-category-heading">{catName}</div>
              <div className="skills-chips-wrap">
                {catSkills.map((skill) => (
                  <SkillCard
                    key={skill.id}
                    skill={skill}
                    onEdit={handleStartEdit}
                    onDelete={handleDelete}
                    onToggleResumeSync={handleToggleResumeSync}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default SkillManager;
