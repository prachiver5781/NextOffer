import React from "react";
import { NOTE_CATEGORIES, REVISION_STATUSES } from "../../utils/notesUtils";

const NoteFilters = React.memo(function NoteFilters({
  searchInput,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedRevision,
  onRevisionChange,
  sortBy,
  onSortChange,
  categoryCounts,
  onResetFilters
}) {
  const hasFilters =
    selectedCategory !== "All" ||
    selectedRevision !== "All" ||
    searchInput.trim() !== "" ||
    sortBy !== "updatedDesc";

  return (
    <div className="qn-controls-bar">
      <div className="qn-filter-top-row">
        <div className="qn-search-input-wrapper" style={{ flex: "1 1 260px" }}>
          <span className="qn-search-icon">🔍</span>
          <input
            type="search"
            className="qn-search-input"
            placeholder="Search notes by title, content, or tags..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search quick notes"
          />
        </div>

        <select
          className="qn-select"
          style={{ width: "auto", minWidth: 160 }}
          value={selectedRevision}
          onChange={(e) => onRevisionChange(e.target.value)}
          aria-label="Filter by revision status"
        >
          <option value="All">All Revision Statuses</option>
          {REVISION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          className="qn-select"
          style={{ width: "auto", minWidth: 170 }}
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort notes"
        >
          <option value="updatedDesc">Recently Modified</option>
          <option value="createdDesc">Recently Created</option>
          <option value="titleAsc">Title (A–Z)</option>
        </select>
      </div>

      <div className="qn-category-pills-row">
        <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginRight: 4 }}>
          CATEGORY:
        </span>
        <button
          type="button"
          className={`qn-category-pill ${selectedCategory === "All" ? "active" : ""}`}
          onClick={() => onCategoryChange("All")}
        >
          <span>All</span>
          <span className="qn-pill-count">{categoryCounts.All || 0}</span>
        </button>

        {NOTE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`qn-category-pill ${selectedCategory === cat ? "active" : ""}`}
            onClick={() => onCategoryChange(cat)}
          >
            <span>{cat}</span>
            <span className="qn-pill-count">{categoryCounts[cat] || 0}</span>
          </button>
        ))}

        {hasFilters && (
          <button
            type="button"
            className="view-code-btn"
            style={{ fontSize: "11.5px", marginLeft: "auto" }}
            onClick={onResetFilters}
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
});

export default NoteFilters;
