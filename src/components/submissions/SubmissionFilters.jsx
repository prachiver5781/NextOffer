import React from "react";

const SubmissionFilters = React.memo(function SubmissionFilters({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search by title...",
  filters = [],
  sortBy,
  onSortChange,
  sortOptions = [
    { value: "newest", label: "Newest First" },
    { value: "oldest", label: "Oldest First" }
  ]
}) {
  return (
    <div className="dashboard-panel-card" style={{ marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
        <input
          type="search"
          className="custom-input"
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label={searchPlaceholder}
        />

        {filters.map((f) => (
          <select
            key={f.id}
            className="custom-input"
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            aria-label={f.label}
          >
            {f.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "All" ? f.allLabel || "All" : opt}
              </option>
            ))}
          </select>
        ))}

        <select
          className="custom-input"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort submissions"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
});

export default SubmissionFilters;
