import { useEffect, useId, useRef, useState } from "react";
import ColorPicker from "./ColorPicker";
import { CHARACTER_LIMIT } from "../lib/notes";

/** The writing surface shared by the pad (new note) and a note being edited. */
const NoteEditor = ({ initialText = "", initialColor = "yellow", submitLabel, onSubmit, onCancel, autoFocus = false, label }) => {
  const [text, setText] = useState(initialText);
  const [color, setColor] = useState(initialColor);
  const group = useId();
  const field = useRef(null);

  // Editing continues where the note ends, not at its first character.
  useEffect(() => {
    if (!autoFocus || !field.current) return;
    const end = field.current.value.length;
    field.current.focus();
    field.current.setSelectionRange(end, end);
  }, [autoFocus]);

  const remaining = CHARACTER_LIMIT - text.length;
  const canSubmit = text.trim().length > 0;

  const submit = () => {
    if (!canSubmit) return;
    onSubmit(text, color);
    // The pad stays open for the next note; an edited note closes itself.
    if (!onCancel) setText("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape" && onCancel) {
      onCancel();
    }
  };

  return (
    <form
      className={`note paper-${color} note-editing`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={field}
        aria-label={label}
        placeholder="Write a note…"
        value={text}
        maxLength={CHARACTER_LIMIT}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        aria-keyshortcuts="Control+Enter Meta+Enter"
      />
      <div className="editor-tools">
        <ColorPicker name={group} value={color} onChange={setColor} />
        <small className={remaining <= 20 ? "counter counter-low" : "counter"} aria-live="polite">
          {remaining} left
        </small>
      </div>
      <div className="editor-actions">
        {onCancel && (
          <button type="button" className="text-button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="ink-button" disabled={!canSubmit}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
};

export default NoteEditor;
