import { useState } from "react";
import NoteEditor from "./NoteEditor";
import { PencilIcon, TrashIcon } from "./Icons";
import { formatNoteDate, highlightParts, tiltFor } from "../lib/notes";

const Note = ({ note, searchValue, onUpdate, onDelete, isNew }) => {
  const [editing, setEditing] = useState(false);
  const preview = note.text.length > 30 ? `${note.text.slice(0, 30)}…` : note.text;

  if (editing) {
    return (
      <li>
        <NoteEditor
          label={`Edit note: ${preview}`}
          initialText={note.text}
          initialColor={note.color}
          submitLabel="Save"
          autoFocus
          onCancel={() => setEditing(false)}
          onSubmit={(text, color) => {
            onUpdate(note.id, text, color);
            setEditing(false);
          }}
        />
      </li>
    );
  }

  const edited = note.updatedAt > note.createdAt;

  return (
    <li>
      <article
        className={`note paper-${note.color}${isNew ? " note-fresh" : ""}`}
        style={{ "--tilt": `${tiltFor(note.id)}deg` }}
      >
        <p className="note-text">
          {highlightParts(note.text, searchValue).map((part, index) =>
            part.match ? <mark key={index}>{part.text}</mark> : part.text
          )}
        </p>
        <footer className="note-footer">
          <small>
            <time dateTime={new Date(note.updatedAt).toISOString()}>
              {edited ? "Edited " : ""}
              {formatNoteDate(note.updatedAt)}
            </time>
          </small>
          <span className="note-actions">
            <button type="button" className="icon-button" onClick={() => setEditing(true)} aria-label={`Edit note: ${preview}`}>
              <PencilIcon />
            </button>
            <button type="button" className="icon-button" onClick={() => onDelete(note.id)} aria-label={`Delete note: ${preview}`}>
              <TrashIcon />
            </button>
          </span>
        </footer>
      </article>
    </li>
  );
};

export default Note;
