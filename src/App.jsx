import { useEffect, useRef, useState } from "react";
import Note from "./components/Note";
import NoteEditor from "./components/NoteEditor";
import Search from "./components/Search";
import {
  STORAGE_KEY,
  createNote,
  filterNotes,
  getStorage,
  loadNotes,
  restoreNotes,
  saveNotes,
  starterNotes,
} from "./lib/notes";

const UNDO_WINDOW = 6000;
const storage = getStorage();

const App = () => {
  const [notes, setNotes] = useState(() => (storage && loadNotes(storage)) ?? starterNotes());
  const [searchTerm, setSearchTerm] = useState("");
  const [saved, setSaved] = useState(storage !== null);
  const [freshId, setFreshId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [removed, setRemoved] = useState([]);
  const undoTimer = useRef(null);
  // Set by user actions only, so opening the app never rewrites what is stored
  // and notes arriving from another tab are not written straight back.
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) return;
    dirty.current = false;
    setSaved(storage !== null && saveNotes(storage, notes));
  }, [notes]);

  // Another tab changed the notes: show its version instead of overwriting it.
  useEffect(() => {
    if (!storage) return;
    const sync = (event) => {
      if (event.key !== STORAGE_KEY) return;
      const latest = loadNotes(storage);
      if (latest) setNotes(latest);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const change = (update) => {
    dirty.current = true;
    setNotes(update);
  };

  const addNote = (text, color) => {
    const note = createNote(text, color);
    change((current) => [note, ...current]);
    // A new note must be visible even if it does not match the current search.
    setSearchTerm("");
    setFreshId(note.id);
    setTimeout(() => setFreshId((id) => (id === note.id ? null : id)), 400);
  };

  const updateNote = (id, text, color) => {
    change((current) =>
      current.map((note) =>
        note.id === id && (note.text !== text.trim() || note.color !== color)
          ? { ...note, text: text.trim(), color, updatedAt: Date.now() }
          : note
      )
    );
  };

  const deleteNote = (id) => {
    const index = notes.findIndex((note) => note.id === id);
    if (index === -1) return;
    const entry = { note: notes[index], beforeId: notes[index + 1]?.id ?? null };
    setRemoved((current) => [...current, entry]);
    change((current) => current.filter((note) => note.id !== id));
    if (editingId === id) setEditingId(null);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setRemoved([]), UNDO_WINDOW);
  };

  const undoDelete = () => {
    if (removed.length === 0) return;
    clearTimeout(undoTimer.current);
    change((current) => restoreNotes(current, removed));
    setRemoved([]);
  };

  const matching = filterNotes(notes, searchTerm);
  // A note being edited stays on the board even if the search stops matching it.
  const visible = notes.filter((note) => note.id === editingId || matching.includes(note));
  const searching = searchTerm.trim().length > 0;
  const plural = (count) => `${count} ${count === 1 ? "note" : "notes"}`;

  return (
    <div className="board">
      <header className="board-header">
        <div>
          <h1>Note App</h1>
          <p className="board-count" aria-live="polite">
            {searching ? `${matching.length} of ${plural(notes.length)}` : plural(notes.length)}
          </p>
        </div>
        <Search value={searchTerm} onChange={setSearchTerm} />
      </header>

      {!saved && (
        <p className="notice" role="alert">
          This browser is blocking storage, so notes will be lost when you close the tab.
        </p>
      )}

      <main>
        <ul className="notes-list">
          <li>
            <NoteEditor label="New note" submitLabel="Add note" onSubmit={addNote} />
          </li>
          {visible.map((note) => (
            <Note
              key={note.id}
              note={note}
              searchValue={searchTerm}
              editing={note.id === editingId}
              onEdit={setEditingId}
              onUpdate={updateNote}
              onDelete={deleteNote}
              isNew={note.id === freshId}
            />
          ))}
        </ul>

        {searching && matching.length === 0 && (
          <div className="empty">
            <p>No notes match “{searchTerm.trim()}”.</p>
            <button type="button" className="ghost-button" onClick={() => setSearchTerm("")}>
              Clear search
            </button>
          </div>
        )}

        {!searching && notes.length === 0 && (
          <p className="empty">The board is empty. Write your first note on the pad.</p>
        )}
      </main>

      <div className="toast-region" role="status">
        {removed.length > 0 && (
          <div className="toast">
            {removed.length === 1 ? "Note deleted" : `${removed.length} notes deleted`}
            <button type="button" onClick={undoDelete}>
              Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
