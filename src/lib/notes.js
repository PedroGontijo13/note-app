export const CHARACTER_LIMIT = 200;
export const STORAGE_KEY = "note-app:notes";
export const BACKUP_KEY = "note-app:notes:unreadable";

export const COLORS = [
  { id: "yellow", label: "Yellow" },
  { id: "pink", label: "Pink" },
  { id: "mint", label: "Mint" },
  { id: "blue", label: "Blue" },
  { id: "orange", label: "Orange" },
];

const COLOR_IDS = new Set(COLORS.map((color) => color.id));

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createNote(text, color = "yellow", now = Date.now()) {
  return {
    id: newId(),
    text: text.trim().slice(0, CHARACTER_LIMIT),
    color: COLOR_IDS.has(color) ? color : "yellow",
    createdAt: now,
    updatedAt: now,
  };
}

/** What a first-time visitor finds on the board. */
export function starterNotes(now = Date.now()) {
  return [
    createNote("Write on the pad to stick a new note on the board. Ctrl + Enter adds it without leaving the keyboard.", "yellow", now),
    createNote("Pick a paper color before adding, or change it later with the pencil.", "pink", now - 1000),
    createNote("Notes are saved in this browser, so they are still here when you come back.", "mint", now - 2000),
  ];
}

// The largest timestamp a Date can represent; beyond it toISOString() throws.
const MAX_TIME = 8.64e15;
const isTime = (value) => Number.isFinite(value) && Math.abs(value) <= MAX_TIME;

function isNote(value) {
  return (
    value &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    isTime(value.createdAt)
  );
}

/** The browser's storage, or null when the browser blocks access to it. */
export function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function parseNotes(raw) {
  const saved = JSON.parse(raw);
  if (!Array.isArray(saved?.notes)) return null;
  return saved.notes.filter(isNote).map((note) => ({
    ...note,
    text: note.text.slice(0, CHARACTER_LIMIT),
    color: COLOR_IDS.has(note.color) ? note.color : "yellow",
    updatedAt: isTime(note.updatedAt) ? note.updatedAt : note.createdAt,
  }));
}

/** Returns the saved notes, or null when nothing usable has been saved yet. */
export function loadNotes(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const notes = parseNotes(raw);
    // Something is stored but cannot be read: keep a copy before it is replaced.
    if (!notes) storage.setItem(BACKUP_KEY, raw);
    return notes;
  } catch (error) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw && error instanceof SyntaxError) storage.setItem(BACKUP_KEY, raw);
    } catch {
      // Storage is unavailable; there is nothing to back up.
    }
    return null;
  }
}

/** Returns false when the browser refuses to store (private mode, full quota). */
export function saveNotes(storage, notes) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, notes }));
    return true;
  } catch {
    return false;
  }
}

export function filterNotes(notes, term) {
  const query = term.trim().toLowerCase();
  if (!query) return notes;
  return notes.filter((note) => note.text.toLowerCase().includes(query));
}

/** Splits text into plain and matching pieces so matches can be highlighted. */
export function highlightParts(text, term) {
  const query = term.trim();
  if (!query) return [{ text, match: false }];

  // Matching on the original string keeps offsets right for letters whose
  // lowercase form has a different length (such as "İ").
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  const parts = [];
  let from = 0;
  for (const found of text.matchAll(pattern)) {
    if (found.index > from) parts.push({ text: text.slice(from, found.index), match: false });
    parts.push({ text: found[0], match: true });
    from = found.index + found[0].length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts.length > 0 ? parts : [{ text, match: false }];
}

/** Puts deleted notes back where they were, even if the list changed since. */
export function restoreNotes(notes, removed) {
  const next = [...notes];
  // Last deleted goes back first, so each note finds the neighbour it had.
  for (const { note, beforeId } of [...removed].reverse()) {
    if (next.some((item) => item.id === note.id)) continue;
    const at = beforeId ? next.findIndex((item) => item.id === beforeId) : -1;
    if (at === -1) next.push(note);
    else next.splice(at, 0, note);
  }
  return next;
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export function formatNoteDate(timestamp, now = Date.now()) {
  const date = new Date(timestamp);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);

  const time = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);
  if (sameDay(date, today)) return `Today, ${time}`;
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  }).format(date);
}

/** A small, stable tilt per note so the board does not look machine-aligned. */
export function tiltFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(hash) % 31) - 15) / 10;
}
