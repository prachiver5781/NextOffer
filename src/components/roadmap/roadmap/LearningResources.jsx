import React, { useState, useMemo } from "react";
import { categorizeResource } from "../../utils/roadmapUtils";

const RESOURCE_CATEGORIES = ["All", "Documentation", "Tutorials", "Practice", "Interview Preparation"];

const LearningResources = React.memo(function LearningResources({ resources = [] }) {
  const [filterCat, setFilterCat] = useState("All");

  const tagged = useMemo(
    () =>
      resources.map((res) => ({
        ...res,
        category: categorizeResource(res)
      })),
    [resources]
  );

  const visible = useMemo(() => {
    if (filterCat === "All") return tagged;
    return tagged.filter((r) => r.category === filterCat);
  }, [tagged, filterCat]);

  if (resources.length === 0) return null;

  return (
    <div className="semester-content-section resources-section">
      <div className="subsection-heading" style={{ flexWrap: "wrap", gap: 10 }}>
        <span className="subsection-icon">02</span>
        <div>
          <h5>Learning Resources</h5>
          <p>Explore documentation, tutorials, and practice links.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {RESOURCE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`topic-category-pill ${filterCat === cat ? "active" : ""}`}
            style={{ fontSize: 11, padding: "2px 10px" }}
            onClick={() => setFilterCat(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="resource-list">
        {visible.length === 0 ? (
          <p style={{ fontSize: 12.5, color: "var(--text-muted)", margin: 0 }}>
            No resources in this category for this semester.
          </p>
        ) : (
          visible.map((resource) => (
            <a
              className="resource-link"
              href={resource.url}
              target="_blank"
              rel="noreferrer"
              key={resource.url}
            >
              <span className="resource-icon">↗</span>
              <span>
                {resource.label}{" "}
                <small style={{ color: "var(--text-subtle)", marginLeft: 4 }}>
                  ({resource.category})
                </small>
              </span>
              <span className="resource-arrow">→</span>
            </a>
          ))
        )}
      </div>
    </div>
  );
});

export default LearningResources;
