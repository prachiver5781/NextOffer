import React, { Suspense } from "react";

const MarkdownPreview = React.lazy(() => import("./notes/MarkdownPreview"));

const CATEGORY_ICONS = {
  DSA: "🧩",
  Java: "☕",
  Python: "🐍",
  JavaScript: "⚡",
  React: "⚛️",
  DBMS: "🗄️",
  "Operating Systems": "🖥️",
  "Interview Preparation": "💡",
  "Personal Notes": "📌"
};

function formatDate(isoString) {
  if (!isoString) return "N/A";
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return isoString;
  }
}

const NoteCard = React.memo(function NoteCard({
  note,
  onEdit,
  onDelete,
  onDuplicate,
  onTogglePin,
  onChangeRevisionStatus
}) {
  if (!note) return null;

  const categorySlug = (note.category || "personal-notes")
    .toLowerCase()
    .replace(/\s+/g, "-");
  const categoryIcon = CATEGORY_ICONS[note.category] || "📌";
  const revisionSlug = (note.revisionStatus || "To Revise").toLowerCase().replace(/\s+/g, "-");

  return (
    <article className={`qn-note-card ${note.pinned ? "is-pinned" : ""}`}>
      <div>
        <div className="qn-note-top" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span className={`qn-badge qn-badge-${categorySlug}`}>
              <span>{categoryIcon}</span>
              <span>{note.category}</span>
            </span>
            {note.pinned && (
              <span className="qn-pinned-pill">📌 Pinned</span>
            )}
          </div>

          <button
            type="button"
            className="qn-action-btn"
            onClick={() => onTogglePin(note.id)}
            aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
            title={note.pinned ? "Unpin note" : "Pin note to top"}
          >
            {note.pinned ? "Unpin" : "Pin"}
          </button>
        </div>

        <h3 className="qn-note-title">{note.title}</h3>

        <div className="qn-note-content">
          <Suspense fallback={<span>{note.content}</span>}>
            <MarkdownPreview content={note.content} />
          </Suspense>
        </div>

        {Array.isArray(note.tags) && note.tags.length > 0 && (
          <div className="qn-tags-row">
            {note.tags.map((tag) => (
              <span key={tag} className="tag-pill" style={{ fontSize: 10.5 }}>
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="qn-revision-row">
          <label className="qn-revision-label">
            <span>Revision:</span>
            <select
              className={`qn-revision-select status-${revisionSlug}`}
              value={note.revisionStatus || "To Revise"}
              onChange={(e) => onChangeRevisionStatus(note.id, e.target.value)}
              aria-label={`Revision status for ${note.title}`}
            >
              <option value="To Revise">To Revise</option>
              <option value="In Progress">In Progress</option>
              <option value="Revised">Revised</option>
            </select>
          </label>
          {note.revisionDate && (
            <span className="qn-revision-date">Due: {note.revisionDate}</span>
          )}
        </div>

        <div className="qn-note-meta">
          <span>📅 Created: {formatDate(note.createdAt)}</span>
          {note.updatedAt && note.updatedAt !== note.createdAt && (
            <span>🕒 Updated: {formatDate(note.updatedAt)}</span>
          )}
        </div>

        <div className="qn-note-actions" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className="qn-action-btn"
            onClick={() => onDuplicate(note)}
            aria-label={`Duplicate ${note.title}`}
          >
            📄 Duplicate
          </button>
          <button
            type="button"
            className="qn-action-btn edit-btn"
            onClick={() => onEdit(note)}
            aria-label={`Edit ${note.title}`}
          >
            <span>✏️</span>
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="qn-action-btn delete-btn"
            onClick={() => onDelete(note)}
            aria-label={`Delete ${note.title}`}
          >
            <span>🗑️</span>
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
});

export default NoteCard;
