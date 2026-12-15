import React from "react";
import { DIFFICULTY_FILTERS, PLATFORM_FILTERS } from "../../data/apiQuestionsData";
import { PRACTICE_TOPICS } from "../../utils/practiceUtils";

const QuestionFilters = React.memo(function QuestionFilters({
  platform,
  onPlatformChange,
  searchInput,
  onSearchChange,
  difficulty,
  onDifficultyChange,
  language,
  onLanguageChange,
  progress,
  onProgressChange,
  sortBy,
  onSortChange,
  topic,
  onTopicChange,
  hasActiveFilters,
  onResetFilters
}) {
  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {PLATFORM_FILTERS.map((p) => {
          const isActive = platform === p;
          const icon = p === "LeetCode" ? "🟠 " : p === "Codeforces" ? "🔵 " : p === "GeeksforGeeks" ? "🟢 " : "🌐 ";
          return (
            <button
              key={p}
              type="button"
              className={`topic-category-pill ${isActive ? "active" : ""}`}
              onClick={() => onPlatformChange(p)}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <span>{icon}</span>
              <span>{p}</span>
            </button>
          );
        })}
      </div>

      <div className="topic-filters-bar" style={{ alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <input
          type="search"
          className="filter-search-input"
          placeholder="Search questions by title, tag, or topic…"
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search questions"
        />

        <select
          className="filter-search-input"
          style={{ maxWidth: 160 }}
          value={difficulty}
          onChange={(e) => onDifficultyChange(e.target.value)}
          aria-label="Filter difficulty"
        >
          {DIFFICULTY_FILTERS.map((d) => (
            <option key={d} value={d}>
              {d === "All Difficulties" ? "All difficulties" : d}
            </option>
          ))}
        </select>

        <select
          className="filter-search-input"
          style={{ maxWidth: 160 }}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          aria-label="Filter language"
        >
          <option value="All Languages">All languages</option>
          <option value="JavaScript">JavaScript</option>
          <option value="Python">Python</option>
          <option value="Java">Java</option>
          <option value="C++">C++</option>
        </select>

        <select
          className="filter-search-input"
          style={{ maxWidth: 170 }}
          value={progress}
          onChange={(e) => onProgressChange(e.target.value)}
          aria-label="Filter progress"
        >
          <option value="All Progress">All progress</option>
          <option value="Solved">✓ Solved</option>
          <option value="Attempted">● Attempted</option>
          <option value="Unsolved">Unsolved</option>
          <option value="Saved Favourites">★ Saved favourites</option>
        </select>

        <select
          className="filter-search-input"
          style={{ maxWidth: 170 }}
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort questions"
        >
          <option value="default">Sort: Recommended</option>
          <option value="title">Sort: Title (A–Z)</option>
          <option value="difficultyAsc">Difficulty (Easy → Hard)</option>
          <option value="difficultyDesc">Difficulty (Hard → Easy)</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="view-code-btn" onClick={onResetFilters}>
            Clear All Filters
          </button>
        )}
      </div>

      <div className="topic-pills-container">
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginRight: 4 }}>
          TOPICS:
        </span>
        {PRACTICE_TOPICS.map((t) => {
          const isActive = topic === t;
          return (
            <button
              key={t}
              type="button"
              className={`topic-category-pill ${isActive ? "active" : ""}`}
              onClick={() => onTopicChange(t)}
              style={{ fontSize: 12, padding: "4px 12px" }}
            >
              {t}
            </button>
          );
        })}
      </div>
    </>
  );
});

export default QuestionFilters;
