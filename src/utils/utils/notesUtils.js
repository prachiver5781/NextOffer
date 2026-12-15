import { getLocalDateString, getUserIdentity, safeReadJson, safeWriteJson } from "./storageUtils";

export const NOTE_CATEGORIES = [
  "DSA",
  "Java",
  "Python",
  "JavaScript",
  "React",
  "DBMS",
  "Operating Systems",
  "Interview Preparation",
  "Personal Notes"
];

export const REVISION_STATUSES = ["To Revise", "In Progress", "Revised"];

const LEGACY_CATEGORY_MAP = {
  SQL: "DBMS",
  "Interview Tips": "Interview Preparation",
  Other: "Personal Notes"
};

export function normalizeNoteCategory(raw) {
  if (NOTE_CATEGORIES.includes(raw)) return raw;
  if (LEGACY_CATEGORY_MAP[raw]) return LEGACY_CATEGORY_MAP[raw];
  return "Personal Notes";
}

export function parseNoteTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return Array.from(new Set(rawTags.map((t) => String(t).trim()).filter(Boolean)));
  }
  return Array.from(
    new Set(
      String(rawTags || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );
}

export function normalizeNote(note = {}) {
  const now = new Date().toISOString();
  return {
    id: note.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(note.title || "").trim(),
    category: normalizeNoteCategory(note.category),
    content: String(note.content || ""),
    tags: parseNoteTags(note.tags),
    pinned: Boolean(note.pinned),
    revisionStatus: REVISION_STATUSES.includes(note.revisionStatus)
      ? note.revisionStatus
      : "To Revise",
    revisionDate: note.revisionDate || "",
    createdAt: note.createdAt || now,
    updatedAt: note.updatedAt || note.createdAt || now
  };
}

export function getNotesStorageKey(currentUser) {
  return `nextoffer_quick_notes_${getUserIdentity(currentUser)}`;
}

export function loadUserNotes(currentUser, starterNotes = []) {
  const stored = safeReadJson(getNotesStorageKey(currentUser), null);
  if (Array.isArray(stored)) {
    return stored.map(normalizeNote);
  }
  return starterNotes.map(normalizeNote);
}

export function saveUserNotes(currentUser, notes) {
  return safeWriteJson(getNotesStorageKey(currentUser), notes);
}

export function filterAndSortNotes(
  notes = [],
  { search = "", category = "All", revisionStatus = "All", sortBy = "updatedDesc" } = {}
) {
  const q = search.trim().toLowerCase();

  const filtered = notes.filter((note) => {
    if (category !== "All" && note.category !== category) return false;
    if (revisionStatus !== "All" && note.revisionStatus !== revisionStatus) return false;
    if (q) {
      const tagsText = (note.tags || []).join(" ").toLowerCase();
      const matches =
        (note.title || "").toLowerCase().includes(q) ||
        (note.content || "").toLowerCase().includes(q) ||
        tagsText.includes(q);
      if (!matches) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    // Pinned notes always appear first
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    if (sortBy === "createdDesc") {
      return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    }
    if (sortBy === "titleAsc") {
      return (a.title || "").localeCompare(b.title || "");
    }
    // default updatedDesc
    return Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0);
  });

  return sorted;
}

export function getNotesDueForRevision(notes = [], todayStr = getLocalDateString()) {
  return notes.filter((note) => {
    if (note.revisionStatus === "Revised") return false;
    if (!note.revisionDate) return note.revisionStatus === "To Revise";
    return note.revisionDate <= todayStr;
  });
}
