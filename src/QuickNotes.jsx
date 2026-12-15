import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import NoteCard from "./components/NoteCard";
import NoteEditor from "./components/notes/NoteEditor";
import NoteFilters from "./components/notes/NoteFilters";
import {
  NOTE_CATEGORIES,
  loadUserNotes,
  saveUserNotes,
  filterAndSortNotes,
  getNotesDueForRevision,
  parseNoteTags,
  normalizeNote
} from "./utils/notesUtils";
import "./styles/QuickNotes.css";

const INITIAL_STARTER_NOTES = [
  {
    id: "note_seed_1",
    title: "Binary Search Template & Invariants",
    category: "DSA",
    tags: ["binary-search", "algorithms"],
    pinned: true,
    revisionStatus: "To Revise",
    content:
      "Always maintain boundaries: `low <= high`.\n- Mid formula: `low + Math.floor((high - low) / 2)`\n- Time Complexity: **O(log N)**, Space: **O(1)**.",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: "note_seed_2",
    title: "Event Loop: Microtasks vs Macrotasks",
    category: "JavaScript",
    tags: ["async", "promises"],
    pinned: false,
    revisionStatus: "In Progress",
    content:
      "1. Call stack executes synchronous code first.\n2. Microtask queue (`Promise.then`) runs immediately after call stack empties.\n3. Macrotask queue (`setTimeout`, I/O) executes one task per tick.",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: "note_seed_3",
    title: "React useEffect Dependency Array Rules",
    category: "React",
    tags: ["hooks", "lifecycle"],
    pinned: false,
    revisionStatus: "Revised",
    content:
      "- `[]`: runs once on mount and cleans up on unmount.\n- `[a, b]`: runs on mount and whenever `a` or `b` changes.\n- No array: runs on every render.",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: "note_seed_4",
    title: "STAR Technique for HR / Behavioral Rounds",
    category: "Interview Preparation",
    tags: ["hr", "behavioral"],
    pinned: false,
    revisionStatus: "To Revise",
    content:
      "- **Situation**: Set the scene and background.\n- **Task**: Describe your responsibility.\n- **Action**: Detail specific steps you took.\n- **Result**: Share measurable outcomes.",
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];

export default function QuickNotes({ currentUser }) {
  const userKey = currentUser?.id || currentUser?.email || "guest";
  const formRef = useRef(null);
  const toastTimerRef = useRef(null);
  const autoSaveTimerRef = useRef(null);

  const [notes, setNotes] = useState(() => loadUserNotes(currentUser, INITIAL_STARTER_NOTES));

  // Reload notes when active user changes
  useEffect(() => {
    setNotes(loadUserNotes(currentUser, INITIAL_STARTER_NOTES));
    setEditingId(null);
    setTitle("");
    setContent("");
    setTagsInput("");
    setAutoSaveStatus("");
  }, [userKey]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("DSA");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [revisionStatus, setRevisionStatus] = useState("To Revise");
  const [revisionDate, setRevisionDate] = useState("");
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState("");

  // Search (debounced), filters, sort
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedRevision, setSelectedRevision] = useState("All");
  const [sortBy, setSortBy] = useState("updatedDesc");

  const [noteToDelete, setNoteToDelete] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  // Persist notes whenever array changes
  useEffect(() => {
    saveUserNotes(currentUser, notes);
  }, [currentUser, notes]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Debounced auto-save when editing an existing note
  useEffect(() => {
    if (!editingId) return undefined;
    if (!title.trim() || !content.trim()) return undefined;

    setAutoSaveStatus("Saving...");
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = setTimeout(() => {
      const now = new Date().toISOString();
      setNotes((prev) =>
        prev.map((note) =>
          note.id === editingId
            ? normalizeNote({
                ...note,
                title: title.trim(),
                category,
                content,
                tags: parseNoteTags(tagsInput),
                revisionStatus,
                revisionDate,
                updatedAt: now
              })
            : note
        )
      );
      setAutoSaveStatus("Saved");
    }, 600);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [editingId, title, category, content, tagsInput, revisionStatus, revisionDate]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  const showFeedback = useCallback((msg) => {
    setFeedbackMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setFeedbackMessage(""), 3200);
  }, []);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setTitle("");
    setCategory("DSA");
    setContent("");
    setTagsInput("");
    setRevisionStatus("To Revise");
    setRevisionDate("");
    setErrors({});
    setAutoSaveStatus("");
  }, []);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const newErrors = {};
      if (!title.trim()) {
        newErrors.title = "Note title is required.";
      } else if (title.trim().length < 3) {
        newErrors.title = "Title must be at least 3 characters long.";
      }
      if (!content.trim()) {
        newErrors.content = "Note content cannot be empty.";
      }
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      const now = new Date().toISOString();

      if (editingId) {
        setNotes((prev) =>
          prev.map((note) =>
            note.id === editingId
              ? normalizeNote({
                  ...note,
                  title: title.trim(),
                  category,
                  content: content.trim(),
                  tags: parseNoteTags(tagsInput),
                  revisionStatus,
                  revisionDate,
                  updatedAt: now
                })
              : note
          )
        );
        showFeedback(`✓ Note "${title.trim()}" updated successfully!`);
      } else {
        const newNote = normalizeNote({
          id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: title.trim(),
          category,
          content: content.trim(),
          tags: parseNoteTags(tagsInput),
          pinned: false,
          revisionStatus,
          revisionDate,
          createdAt: now,
          updatedAt: now
        });
        setNotes((prev) => [newNote, ...prev]);
        showFeedback(`✓ Note "${newNote.title}" added to your notebook!`);
      }

      resetForm();
    },
    [title, content, editingId, category, tagsInput, revisionStatus, revisionDate, showFeedback, resetForm]
  );

  const handleStartEdit = useCallback((note) => {
    setEditingId(note.id);
    setTitle(note.title || "");
    setCategory(note.category || "DSA");
    setContent(note.content || "");
    setTagsInput((note.tags || []).join(", "));
    setRevisionStatus(note.revisionStatus || "To Revise");
    setRevisionDate(note.revisionDate || "");
    setErrors({});
    setAutoSaveStatus("Saved");

    if (formRef.current && typeof formRef.current.scrollIntoView === "function") {
      formRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const handleDuplicate = useCallback(
    (note) => {
      const now = new Date().toISOString();
      const copy = normalizeNote({
        ...note,
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: `${note.title} (Copy)`,
        pinned: false,
        createdAt: now,
        updatedAt: now
      });
      setNotes((prev) => [copy, ...prev]);
      showFeedback(`✓ Duplicated "${note.title}".`);
    },
    [showFeedback]
  );

  const handleTogglePin = useCallback((noteId) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n))
    );
  }, []);

  const handleChangeRevisionStatus = useCallback((noteId, nextStatus) => {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, revisionStatus: nextStatus, updatedAt: now } : n
      )
    );
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!noteToDelete) return;
    const deletedTitle = noteToDelete.title;
    setNotes((prev) => prev.filter((n) => n.id !== noteToDelete.id));
    if (editingId === noteToDelete.id) {
      resetForm();
    }
    setNoteToDelete(null);
    showFeedback(`✓ Note "${deletedTitle}" deleted.`);
  }, [noteToDelete, editingId, resetForm, showFeedback]);

  const handleResetFilters = useCallback(() => {
    setSelectedCategory("All");
    setSelectedRevision("All");
    setSearchInput("");
    setDebouncedSearch("");
    setSortBy("updatedDesc");
  }, []);

  const filteredNotes = useMemo(
    () =>
      filterAndSortNotes(notes, {
        search: debouncedSearch,
        category: selectedCategory,
        revisionStatus: selectedRevision,
        sortBy
      }),
    [notes, debouncedSearch, selectedCategory, selectedRevision, sortBy]
  );

  const categoryCounts = useMemo(() => {
    const counts = { All: notes.length };
    NOTE_CATEGORIES.forEach((c) => {
      counts[c] = 0;
    });
    notes.forEach((n) => {
      if (counts[n.category] !== undefined) counts[n.category] += 1;
    });
    return counts;
  }, [notes]);

  const dueForRevision = useMemo(() => getNotesDueForRevision(notes), [notes]);

  return (
    <section className="quick-notes-container">
      {/* Page Header */}
      <div className="qn-header-row">
        <div>
          <div className="badge-tag-purple">💡 TECHNICAL LEARNING NOTEBOOK</div>
          <h1 className="qn-header-title">Quick Notes &amp; Revision Desk</h1>
          <p className="qn-header-subtitle">
            Organize Markdown notes by subject, pin key cheat sheets, and track notes due for revision.
          </p>
        </div>

        <div className="qn-stats-pill-group">
          <div className="qn-stat-badge">
            <div className="qn-stat-label">Total Notes</div>
            <div className="qn-stat-value">{notes.length}</div>
          </div>
          <div className="qn-stat-badge">
            <div className="qn-stat-label">Pinned</div>
            <div className="qn-stat-value" style={{ color: "var(--primary)" }}>
              {notes.filter((n) => n.pinned).length}
            </div>
          </div>
          <div className="qn-stat-badge">
            <div className="qn-stat-label">Due Revision</div>
            <div className="qn-stat-value" style={{ color: "#f59e0b" }}>
              {dueForRevision.length}
            </div>
          </div>
        </div>
      </div>

      {/* In-App Revision Queue */}
      {dueForRevision.length > 0 && (
        <div className="dashboard-panel-card" style={{ marginBottom: 18 }}>
          <div className="panel-header-row" style={{ marginBottom: 8 }}>
            <div className="panel-title-group">
              <h3>📌 Notes Due for Revision ({dueForRevision.length})</h3>
              <p>In-app revision reminder list based on your note revision status and due dates.</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {dueForRevision.slice(0, 6).map((note) => (
              <button
                key={note.id}
                type="button"
                className="topic-category-pill"
                onClick={() => handleStartEdit(note)}
              >
                {note.title} ({note.revisionStatus})
              </button>
            ))}
          </div>
        </div>
      )}

      <NoteEditor
        formRef={formRef}
        title={title}
        category={category}
        content={content}
        tagsInput={tagsInput}
        revisionStatus={revisionStatus}
        revisionDate={revisionDate}
        errors={errors}
        editingId={editingId}
        autoSaveStatus={autoSaveStatus}
        onTitleChange={(val) => {
          setTitle(val);
          if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
        }}
        onCategoryChange={setCategory}
        onContentChange={(val) => {
          setContent(val);
          if (errors.content) setErrors((prev) => ({ ...prev, content: null }));
        }}
        onTagsChange={setTagsInput}
        onRevisionStatusChange={setRevisionStatus}
        onRevisionDateChange={setRevisionDate}
        onSubmit={handleSubmit}
        onCancelEdit={resetForm}
      />

      <NoteFilters
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedRevision={selectedRevision}
        onRevisionChange={setSelectedRevision}
        sortBy={sortBy}
        onSortChange={setSortBy}
        categoryCounts={categoryCounts}
        onResetFilters={handleResetFilters}
      />

      {filteredNotes.length > 0 ? (
        <div className="qn-notes-grid">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={handleStartEdit}
              onDelete={setNoteToDelete}
              onDuplicate={handleDuplicate}
              onTogglePin={handleTogglePin}
              onChangeRevisionStatus={handleChangeRevisionStatus}
            />
          ))}
        </div>
      ) : (
        <div className="qn-empty-card">
          <div className="qn-empty-icon">📭</div>
          <h3 className="qn-empty-title">
            {notes.length === 0 ? "No Quick Notes Yet" : "No matching notes found"}
          </h3>
          <p className="qn-empty-desc">
            {notes.length === 0
              ? "Start jotting down crucial interview formulas, edge cases, and code templates above."
              : "No notes matched your current filters. Try adjusting your keywords or clearing filters."}
          </p>
          {notes.length > 0 && (
            <button type="button" className="btn-primary-gradient" onClick={handleResetFilters}>
              Reset Search &amp; Filters
            </button>
          )}
        </div>
      )}

      {noteToDelete && (
        <div
          className="qn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Note Deletion"
        >
          <div className="qn-modal-box">
            <div className="qn-modal-header">
              <div className="qn-modal-warning-icon">⚠️</div>
              <div>
                <h3 className="qn-modal-title">Delete Note?</h3>
                <span className="tag-pill" style={{ fontSize: "11px" }}>
                  {noteToDelete.category}
                </span>
              </div>
            </div>

            <p className="qn-modal-desc">
              Are you sure you want to delete <strong>&quot;{noteToDelete.title}&quot;</strong>?
              This action cannot be undone.
            </p>

            <div className="qn-modal-actions">
              <button
                type="button"
                className="btn-secondary-dark"
                onClick={() => setNoteToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="qn-btn-danger"
                onClick={handleConfirmDelete}
              >
                Confirm Delete 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

      {feedbackMessage && (
        <div className="toast-popup" role="status">
          {feedbackMessage}
        </div>
      )}
    </section>
  );
}
