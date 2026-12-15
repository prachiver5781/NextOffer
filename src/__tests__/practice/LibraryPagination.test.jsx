import React from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Library from "../../Library";
import * as apiModule from "../../data/apiQuestionsData";
import { createTestUser, renderWithProviders } from "../../testUtils/renderWithProviders";

describe("Library Numbered Pagination", () => {
  let originalScrollIntoView;

  beforeEach(() => {
    localStorage.clear();
    originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = jest.fn();

    const mockDataset = Array.from({ length: 25 }, (_, i) => ({
      id: `q_page_${i + 1}`,
      name: i < 15 ? `Array Problem ${i + 1}` : `Graph Problem ${i + 1}`,
      difficulty: i % 2 === 0 ? "Easy" : "Medium",
      primaryTopic: i < 15 ? "Arrays" : "Graphs",
      platform: "LeetCode",
      tags: [i < 15 ? "Arrays" : "Graphs"]
    }));

    jest.spyOn(apiModule, "fetchAllApiQuestions").mockResolvedValue(mockDataset);
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    jest.restoreAllMocks();
  });

  test("displays 10 questions per page, navigates pages cleanly, and resets to page 1 on filter change", async () => {
    const user = userEvent.setup();
    const student = createTestUser({ id: "u_paginated_lib" });

    renderWithProviders(
      <Library currentUser={student} updateUser={jest.fn()} />,
      { withAuthProvider: true, users: [student], activeEmail: student.email }
    );

    await waitFor(() => {
      expect(screen.getByText("Showing 1–10 of 25 questions")).toBeInTheDocument();
    });

    expect(screen.getAllByText("Array Problem 1").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Array Problem 11")).not.toBeInTheDocument();

    const prevButton = screen.getByRole("button", { name: /previous/i });
    const nextButton = screen.getByRole("button", { name: /next/i });
    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    // Go to Page 2
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() => {
      expect(screen.getByText("Showing 11–20 of 25 questions")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Array Problem 11").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Array Problem 2")).not.toBeInTheDocument();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    // Go to final Page 3
    await user.click(nextButton);
    await waitFor(() => {
      expect(screen.getByText("Showing 21–25 of 25 questions")).toBeInTheDocument();
    });
    expect(screen.getByText("Graph Problem 25")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();

    // Apply topic filter -> resets to Page 1 cleanly
    await user.click(screen.getByRole("button", { name: /^graphs$/i }));
    await waitFor(() => {
      expect(screen.getByText("Showing 1–10 of 10 questions")).toBeInTheDocument();
    });
    expect(screen.queryByRole("navigation", { name: /practice library pagination/i })).not.toBeInTheDocument();

    // Search returning zero questions renders empty state
    const searchInput = screen.getByLabelText(/search questions/i);
    await user.type(searchInput, "nonexistent-problem-xyz");
    await waitFor(() => {
      expect(screen.getByText(/no matching questions found/i)).toBeInTheDocument();
    });
  });
});
