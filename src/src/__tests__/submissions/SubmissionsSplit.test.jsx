import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Submissions from "../../Submissions";
import { saveSubmission } from "../../submissionUtils";
import { createTestUser } from "../../testUtils/renderWithProviders";

describe("Shared Submissions Architecture (Practice & Interview Split)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("filters practice and interview submissions independently and isolates accounts", async () => {
    const user = userEvent.setup();
    const alice = createTestUser({
      id: "alice_id",
      email: "alice@college.edu",
      submissions: [
        {
          id: "sub_p1",
          recordType: "practice",
          questionId: "arr-1",
          questionTitle: "Two Sum",
          topicTitle: "Arrays",
          language: "JavaScript",
          difficulty: "Easy",
          status: "Accepted",
          code: "console.log([0,1]);",
          submittedAt: "2026-12-08T10:00:00.000Z"
        },
        {
          id: "sub_p2",
          recordType: "practice",
          questionId: "dp-1",
          questionTitle: "Coin Change",
          topicTitle: "Dynamic Programming",
          language: "Python",
          difficulty: "Hard",
          status: "Wrong Answer",
          code: "print(0)",
          submittedAt: "2026-12-09T10:00:00.000Z"
        }
      ]
    });

    const bob = createTestUser({
      id: "bob_id",
      email: "bob@college.edu",
      submissions: []
    });

    saveSubmission(
      {
        id: "int_alice_1",
        recordType: "interview",
        source: "Mock Interview",
        category: "JavaScript",
        difficulty: "Easy",
        assessmentType: "Objective",
        objectiveScore: 80,
        completionPercentage: 100,
        durationSeconds: 120,
        completedAt: "2026-12-09T11:00:00.000Z",
        questions: [
          {
            id: "q1",
            type: "objective",
            category: "JavaScript",
            question: "Event loop question?",
            userAnswer: "Microtask Queue",
            suggestedAnswer: "Microtask Queue",
            isCorrect: true
          }
        ]
      },
      alice
    );

    const { rerender } = render(
      <MemoryRouter>
        <Submissions currentUser={alice} />
      </MemoryRouter>
    );

    // Renders renamed My Submissions page & Activity Timeline tab active by default
    expect(screen.getByRole("heading", { name: /my submissions/i })).toBeInTheDocument();
    expect(screen.getByText(/completed arrays question: two sum/i)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /improvement insights/i })).toBeInTheDocument();

    // Switch to Coding History tab
    await user.click(screen.getByRole("tab", { name: /coding history/i }));
    expect(screen.getByText("Two Sum")).toBeInTheDocument();
    expect(screen.getByText("Coin Change")).toBeInTheDocument();

    // Filter by status = Accepted
    await user.selectOptions(screen.getByLabelText(/filter by submission status/i), "Accepted");
    expect(screen.getByText("Two Sum")).toBeInTheDocument();
    expect(screen.queryByText("Coin Change")).not.toBeInTheDocument();

    // View solution modal
    await user.click(screen.getAllByRole("button", { name: /view code/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: /submission details/i })).toBeInTheDocument();
    });
    await user.click(screen.getAllByRole("button", { name: /^close$/i })[0]);

    // Switch to Interview Reports tab
    await user.click(screen.getByRole("tab", { name: /interview reports/i }));
    expect(screen.getByRole("heading", { name: "JavaScript" })).toBeInTheDocument();
    expect(screen.getByText(/score: 80%/i)).toBeInTheDocument();

    // Switch to Bob -> Bob does not see Alice's practice or interview records
    rerender(
      <MemoryRouter>
        <Submissions currentUser={bob} />
      </MemoryRouter>
    );
    expect(screen.getByText(/no mock interview attempts/i)).toBeInTheDocument();
  });
});
