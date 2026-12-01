import { describe, expect, it } from "vitest";
import {
  BACKUP_KEY,
  CHARACTER_LIMIT,
  STORAGE_KEY,
  createNote,
  filterNotes,
  formatNoteDate,
  highlightParts,
  loadNotes,
  restoreNotes,
  saveNotes,
  tiltFor,
} from "./notes";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe("createNote", () => {
  it("trims the text and caps it at the character limit", () => {
    const note = createNote(`  ${"a".repeat(CHARACTER_LIMIT + 50)}  `);
    expect(note.text).toHaveLength(CHARACTER_LIMIT);
  });

  it("falls back to yellow for an unknown color", () => {
    expect(createNote("hi", "neon").color).toBe("yellow");
  });
});

describe("storage", () => {
  it("round-trips notes", () => {
    const storage = memoryStorage();
    const notes = [createNote("milk", "blue", 1000)];
    expect(saveNotes(storage, notes)).toBe(true);
    expect(loadNotes(storage)).toEqual(notes);
  });

  it("returns null when nothing was saved or the data is corrupt", () => {
    expect(loadNotes(memoryStorage())).toBeNull();
    expect(loadNotes(memoryStorage({ [STORAGE_KEY]: "{not json" }))).toBeNull();
  });

  it("keeps an intentionally empty board empty", () => {
    const storage = memoryStorage();
    saveNotes(storage, []);
    expect(loadNotes(storage)).toEqual([]);
  });

  it("drops malformed entries and repairs colors", () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        notes: [{ id: "a", text: "ok", createdAt: 1, color: "neon" }, { text: "no id" }, null],
      }),
    });
    expect(loadNotes(storage)).toEqual([
      { id: "a", text: "ok", createdAt: 1, updatedAt: 1, color: "yellow" },
    ]);
  });

  it("keeps a copy of data it cannot read", () => {
    const storage = memoryStorage({ [STORAGE_KEY]: "{truncated" });
    expect(loadNotes(storage)).toBeNull();
    expect(storage.getItem(BACKUP_KEY)).toBe("{truncated");
  });

  it("rejects timestamps a Date cannot represent", () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        notes: [
          { id: "a", text: "x", createdAt: 1e20 },
          { id: "b", text: "y", createdAt: 5, updatedAt: 1e20 },
        ],
      }),
    });
    expect(loadNotes(storage)).toEqual([
      { id: "b", text: "y", createdAt: 5, updatedAt: 5, color: "yellow" },
    ]);
  });

  it("reports failure when the browser refuses to store", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(saveNotes(blocked, [])).toBe(false);
    expect(loadNotes(blocked)).toBeNull();
  });
});

describe("search", () => {
  const notes = [createNote("Buy milk"), createNote("Call Ana"), createNote("MILKSHAKE recipe")];

  it("matches regardless of case and ignores surrounding spaces", () => {
    expect(filterNotes(notes, " milk ").map((note) => note.text)).toEqual([
      "Buy milk",
      "MILKSHAKE recipe",
    ]);
  });

  it("returns every note for an empty search", () => {
    expect(filterNotes(notes, "   ")).toBe(notes);
  });

  it("splits text around every match", () => {
    expect(highlightParts("Milk and milk", "milk")).toEqual([
      { text: "Milk", match: true },
      { text: " and ", match: false },
      { text: "milk", match: true },
    ]);
  });
});

describe("highlightParts edge cases", () => {
  it("keeps offsets right when lowercasing changes the length", () => {
    expect(highlightParts("İstanbul trip", "trip")).toEqual([
      { text: "İstanbul ", match: false },
      { text: "trip", match: true },
    ]);
  });

  it("treats regex characters as plain text", () => {
    expect(highlightParts("cost (USD)", "(usd)")).toEqual([
      { text: "cost ", match: false },
      { text: "(USD)", match: true },
    ]);
  });
});

describe("restoreNotes", () => {
  const note = (id) => ({ id, text: id, color: "yellow", createdAt: 1, updatedAt: 1 });
  const ids = (list) => list.map((item) => item.id).join("");

  it("puts a note back between its neighbours after the list changed", () => {
    const board = [note("N"), note("A"), note("C")];
    expect(ids(restoreNotes(board, [{ note: note("B"), beforeId: "C" }]))).toBe("NABC");
  });

  it("restores several deletions, including neighbours deleted together", () => {
    const removed = [
      { note: note("B"), beforeId: "C" },
      { note: note("C"), beforeId: null },
    ];
    expect(ids(restoreNotes([note("A")], removed))).toBe("ABC");
  });

  it("does not duplicate a note that is already back", () => {
    expect(ids(restoreNotes([note("A")], [{ note: note("A"), beforeId: null }]))).toBe("A");
  });
});

describe("formatNoteDate", () => {
  const now = new Date(2026, 11, 1, 15, 0).getTime();

  it("names today and yesterday", () => {
    expect(formatNoteDate(new Date(2026, 11, 1, 9, 5).getTime(), now)).toMatch(/^Today, 9:05/);
    expect(formatNoteDate(new Date(2026, 10, 30, 22, 0).getTime(), now)).toMatch(/^Yesterday, 10:00/);
  });

  it("shows the year only when it differs", () => {
    expect(formatNoteDate(new Date(2026, 2, 4).getTime(), now)).toBe("Mar 4");
    expect(formatNoteDate(new Date(2025, 2, 4).getTime(), now)).toBe("Mar 4, 2025");
  });
});

describe("tiltFor", () => {
  it("is stable and stays within 1.5 degrees", () => {
    expect(tiltFor("abc")).toBe(tiltFor("abc"));
    for (const id of ["a", "note-2", "x".repeat(40)]) {
      expect(Math.abs(tiltFor(id))).toBeLessThanOrEqual(1.5);
    }
  });
});
