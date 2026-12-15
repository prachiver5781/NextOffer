import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DailyAdviceWidget from "../../components/DailyAdviceWidget";

describe("DailyAdviceWidget", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test("fetches curated technical tips asynchronously and rotates without repeating", async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        tips: [
          { id: "t1", category: "DSA", tip: "Trace edge cases before coding." },
          { id: "t2", category: "React", tip: "Keep derived values in useMemo rather than redundant state." }
        ]
      })
    });

    render(<DailyAdviceWidget />);

    await waitFor(() => {
      expect(screen.getByText(/curated technical tips api/i)).toBeInTheDocument();
    });

    const firstQuote = screen.getByText((content) =>
      content.includes("Trace edge cases before coding.") ||
      content.includes("Keep derived values in useMemo rather than redundant state.")
    ).textContent;

    await user.click(screen.getByRole("button", { name: /new tip/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    const secondQuote = screen.getByText((content) =>
      content.includes("Trace edge cases before coding.") ||
      content.includes("Keep derived values in useMemo rather than redundant state.")
    ).textContent;

    expect(secondQuote).not.toBe(firstQuote);
  });

  test("falls back cleanly to local curated technical tips when fetch fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Network error"));

    render(<DailyAdviceWidget />);

    await waitFor(() => {
      expect(screen.getByText(/live tips endpoint unavailable\. showing saved career tip\./i)).toBeInTheDocument();
    });
    expect(screen.getByText(/curated tech fallback/i)).toBeInTheDocument();
  });
});
