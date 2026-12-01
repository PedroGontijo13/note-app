import { useEffect, useRef, useState } from "react";
import Note from "./components/Note";
import NoteEditor from "./components/NoteEditor";
import Search from "./components/Search";
import { createNote, filterNotes, loadNotes, saveNotes, starterNotes } from "./lib/notes";

const UNDO_WINDOW = 6000;

const App = () => {
  const [notes, setNotes] = useState(() => loadNotes(window.localStorage) ?? starterNotes());
  const [searchTerm, setSearchTerm] = useState("");
  const [saved, setSaved] = useState(true);
  const [freshId, setFreshId] = useState(null);
  const [removed, setRemoved] = useState(null);
  const undoTimer = useRef(null);

  useEffect(() => {
    setSaved(saveNotes(window.localStorage, notes));
  }, [notes]);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const addNote = (text, color) => {
    const note = createNote(text, color);
    setNotes((current) => [note, ...current]);
    setFreshId(note.id);
  };

  const updateNote = (id, text, color) => {
    setNotes((current) =>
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
    setRemoved({ note: notes[index], index });
    setNotes((current) => current.filter((note) => note.id !== id));
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setRemoved(null), UNDO_WINDOW);
  };

  const undoDelete = () => {
    if (!removed) return;
    clearTimeout(undoTimer.current);
    setNotes((current) => {
      const next = [...current];
      next.splice(Math.min(removed.index, next.length), 0, removed.note);
      return next;
    });
    setRemoved(null);
  };

  const visible = filterNotes(notes, searchTerm);
  const searching = searchTerm.trim().length > 0;
  const plural = (count) => `${count} ${count === 1 ? "note" : "notes"}`;

  return (
    <div className="board">
      <header className="board-header">
        <div>
          <h1>Note App</h1>
          <p className="board-count" aria-live="polite">
            {searching ? `${visible.length} of ${plural(notes.length)}` : plural(notes.length)}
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
              onUpdate={updateNote}
              onDelete={deleteNote}
              isNew={note.id === freshId}
            />
          ))}
        </ul>

        {searching && visible.length === 0 && (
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
        {removed && (
          <div className="toast">
            Note deleted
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
