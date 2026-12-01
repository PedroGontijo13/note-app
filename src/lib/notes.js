export const CHARACTER_LIMIT = 200;
export const STORAGE_KEY = "note-app:notes";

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

function isNote(value) {
  return (
    value &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    typeof value.createdAt === "number"
  );
}

/** Returns the saved notes, or null when nothing usable has been saved yet. */
export function loadNotes(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved?.notes)) return null;
    return saved.notes.filter(isNote).map((note) => ({
      ...note,
      text: note.text.slice(0, CHARACTER_LIMIT),
      color: COLOR_IDS.has(note.color) ? note.color : "yellow",
      updatedAt: typeof note.updatedAt === "number" ? note.updatedAt : note.createdAt,
    }));
  } catch {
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
  const query = term.trim().toLowerCase();
  if (!query) return [{ text, match: false }];

  const parts = [];
  const lower = text.toLowerCase();
  let from = 0;
  let at = lower.indexOf(query);
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), match: false });
    parts.push({ text: text.slice(at, at + query.length), match: true });
    from = at + query.length;
    at = lower.indexOf(query, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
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
