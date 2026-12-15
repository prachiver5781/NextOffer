import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuickNotes from "../../QuickNotes";
import { filterAndSortNotes, getNotesDueForRevision } from "../../utils/notesUtils";
import { createTestUser } from "../../testUtils/renderWithProviders";

describe("Prachi Quick Notes Utilities & UI", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("filters, sorts (pinned first), and identifies notes due for revision", () => {
    const notes = [
      {
        id: "n1",
        title: "Zebra Note",
        category: "DSA",
        content: "Graph traversal",
        tags: ["bfs"],
        pinned: false,
        revisionStatus: "To Revise",
        revisionDate: "2026-12-01",
        updatedAt: "2026-12-05T10:00:00.000Z"
      },
      {
        id: "n2",
        title: "Alpha Note",
        category: "React",
        content: "Hooks memoization",
        tags: ["react"],
        pinned: true,
        revisionStatus: "Revised",
        revisionDate: "2026-12-01",
        updatedAt: "2026-12-01T10:00:00.000Z"
      }
    ];

    const alphaSort = filterAndSortNotes(notes, { sortBy: "titleAsc" });
    expect(alphaSort[0].id).toBe("n2"); // pinned first

    const searchRes = filterAndSortNotes(notes, { search: "bfs" });
    expect(searchRes).toHaveLength(1);
    expect(searchRes[0].id).toBe("n1");

    const due = getNotesDueForRevision(notes, "2026-12-09");
    expect(due.map((d) => d.id)).toEqual(["n1"]);
  });

  test("creates, previews Markdown safely, pins, duplicates, filters, and deletes notes", async () => {
    const user = userEvent.setup();
    const student = createTestUser({ id: "u_notes" });

    render(<QuickNotes currentUser={student} />);

    // Create a new note with tags and Markdown
    await user.type(screen.getByLabelText(/note title/i), "DBMS Normalization");
    await user.selectOptions(screen.getByLabelText(/^category/i), "DBMS");
    await user.type(screen.getByLabelText(/tags/i), "sql, 3nf");
    await user.type(
      screen.getByLabelText(/note content/i),
      "# Summary\n**3NF** removes transitive dependencies."
    );

    // Switch to Markdown Preview and verify safe rendering
    await user.click(screen.getByRole("button", { name: /preview markdown/i }));
    await waitFor(() => {
      expect(screen.getByText("Summary")).toBeInTheDocument();
    });
    expect(screen.getByText("3NF")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /\+ add quick note/i }));
    await waitFor(() => {
      expect(screen.getByText("DBMS Normalization")).toBeInTheDocument();
    });

    // Pin the new note
    await user.click(screen.getByRole("button", { name: /pin dbms normalization/i }));
    expect(screen.getByRole("button", { name: /unpin dbms normalization/i })).toBeInTheDocument();

    // Duplicate the note
    await user.click(screen.getByRole("button", { name: /duplicate dbms normalization/i }));
    expect(screen.getByText("DBMS Normalization (Copy)")).toBeInTheDocument();

    // Delete duplicated note with confirmation
    await user.click(screen.getByRole("button", { name: /delete dbms normalization \(copy\)/i }));
    expect(screen.getByRole("dialog", { name: /confirm note deletion/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(screen.queryByText("DBMS Normalization (Copy)")).not.toBeInTheDocument();
  });

  test("debounces note auto-save using Jest fake timers and persists updates", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const student = createTestUser({ id: "u_autosave" });

    render(<QuickNotes currentUser={student} />);

    // Start editing existing seed note
    await user.click(screen.getByRole("button", { name: /edit binary search template/i }));
    const titleInput = screen.getByLabelText(/note title/i);
    await user.clear(titleInput);
    await user.type(titleInput, "Binary Search AutoSaved");

    expect(screen.getByTestId("notes-autosave-status")).toHaveTextContent("Saving...");

    act(() => {
      jest.advanceTimersByTime(650);
    });

    expect(screen.getByTestId("notes-autosave-status")).toHaveTextContent("Saved");
    expect(screen.getByText("Binary Search AutoSaved")).toBeInTheDocument();
  });
});
