import React, { Suspense, useState } from "react";
import { NOTE_CATEGORIES, REVISION_STATUSES } from "../../utils/notesUtils";

const MarkdownPreview = React.lazy(() => import("./MarkdownPreview"));

const NoteEditor = React.memo(function NoteEditor({
  formRef,
  title,
  category,
  content,
  tagsInput,
  revisionStatus,
  revisionDate,
  errors,
  editingId,
  autoSaveStatus,
  onTitleChange,
  onCategoryChange,
  onContentChange,
  onTagsChange,
  onRevisionStatusChange,
  onRevisionDateChange,
  onSubmit,
  onCancelEdit
}) {
  const [editorMode, setEditorMode] = useState("write");

  return (
    <div
      ref={formRef}
      className={`qn-form-card ${editingId ? "editing-mode" : ""}`}
    >
      <div className="qn-form-header">
        <div>
          <h2 className="qn-form-title">
            <span>{editingId ? "✏️ Edit Note" : "📝 Add New Technical Note"}</span>
          </h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {autoSaveStatus && (
            <span
              data-testid="notes-autosave-status"
              className="tag-pill"
              style={{
                fontSize: 11,
                color: autoSaveStatus === "Saving..." ? "#f59e0b" : "#10b981"
              }}
            >
              {autoSaveStatus}
            </span>
          )}
          {editingId && (
            <button
              type="button"
              className="view-code-btn"
              onClick={onCancelEdit}
              style={{ fontSize: "12px" }}
            >
              ✕ Cancel Editing
            </button>
          )}
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <div className="qn-form-grid">
          <div className="qn-form-field">
            <label htmlFor="qn-title-input" className="qn-field-label">
              <span>
                Note Title <span className="qn-required-star">*</span>
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-subtle)" }}>
                {title.length}/80 chars
              </span>
            </label>
            <input
              id="qn-title-input"
              type="text"
              maxLength={80}
              className={`qn-input ${errors.title ? "has-error" : ""}`}
              placeholder="e.g. Kadane's Algorithm or React useMemo Guide"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
            />
            {errors.title && <span className="qn-error-text" role="alert">{errors.title}</span>}
          </div>

          <div className="qn-form-field">
            <label htmlFor="qn-category-select" className="qn-field-label">
              <span>
                Category <span className="qn-required-star">*</span>
              </span>
            </label>
            <select
              id="qn-category-select"
              className="qn-select"
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
            >
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="qn-form-grid-3">
          <div className="qn-form-field">
            <label htmlFor="qn-tags-input" className="qn-field-label">
              <span>Tags (comma-separated)</span>
            </label>
            <input
              id="qn-tags-input"
              type="text"
              className="qn-input"
              placeholder="e.g. arrays, sliding-window, interview"
              value={tagsInput}
              onChange={(e) => onTagsChange(e.target.value)}
            />
          </div>

          <div className="qn-form-field">
            <label htmlFor="qn-revision-status" className="qn-field-label">
              <span>Revision Status</span>
            </label>
            <select
              id="qn-revision-status"
              className="qn-select"
              value={revisionStatus}
              onChange={(e) => onRevisionStatusChange(e.target.value)}
            >
              {REVISION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="qn-form-field">
            <label htmlFor="qn-revision-date" className="qn-field-label">
              <span>Revision Date (Optional)</span>
            </label>
            <input
              id="qn-revision-date"
              type="date"
              className="qn-input"
              value={revisionDate}
              onChange={(e) => onRevisionDateChange(e.target.value)}
            />
          </div>
        </div>

        <div className="qn-form-field">
          <div className="qn-field-label" style={{ marginBottom: 6 }}>
            <label htmlFor="qn-content-textarea">
              Note Content (Markdown Supported) <span className="qn-required-star">*</span>
            </label>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={`topic-category-pill ${editorMode === "write" ? "active" : ""}`}
                style={{ fontSize: 11, padding: "2px 10px" }}
                onClick={() => setEditorMode("write")}
              >
                Write
              </button>
              <button
                type="button"
                className={`topic-category-pill ${editorMode === "preview" ? "active" : ""}`}
                style={{ fontSize: 11, padding: "2px 10px" }}
                onClick={() => setEditorMode("preview")}
              >
                Preview Markdown
              </button>
            </div>
          </div>

          {editorMode === "write" ? (
            <textarea
              id="qn-content-textarea"
              rows={5}
              className={`qn-textarea ${errors.content ? "has-error" : ""}`}
              placeholder="Supports # Headings, **bold**, *italic*, - bullet lists, 1. numbered lists, `inline code`, and ```code blocks```..."
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
            />
          ) : (
            <div className="qn-preview-box">
              <Suspense fallback={<p style={{ color: "var(--text-muted)" }}>Loading preview...</p>}>
                <MarkdownPreview content={content} />
              </Suspense>
            </div>
          )}
          {errors.content && <span className="qn-error-text" role="alert">{errors.content}</span>}
        </div>

        <div className="qn-form-actions">
          {editingId && (
            <button
              type="button"
              className="btn-secondary-dark"
              onClick={onCancelEdit}
            >
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary-gradient">
            {editingId ? "✓ Save Changes" : "+ Add Quick Note"}
          </button>
        </div>
      </form>
    </div>
  );
});

export default NoteEditor;
