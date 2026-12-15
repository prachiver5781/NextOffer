import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import MockInterview from "../../MockInterview";
import mockInterviewDB from "../../../mockInterviewDB.json";
import {
  INTERVIEW_CATEGORIES,
  buildCombinedQuestionBank,
  buildInterviewQuestionSet,
  evaluateInterviewSubmission,
  calculateInterviewAnalytics,
  filterAndSortInterviews
} from "../../utils/interviewUtils";
import { getSubmissions } from "../../submissionUtils";
import { createTestUser } from "../../testUtils/renderWithProviders";

describe("Vanshika Mock Interview Utilities, Timers & UI", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("evaluates objective scores vs self-assessed completion and filters interview history", () => {
    const questions = [
      {
        id: "q1",
        type: "objective",
        category: "React",
        difficulty: "Easy",
        question: "Purpose of React.memo?",
        options: ["A", "B"],
        correctIndex: 1,
        answer: "B"
      },
      {
        id: "q2",
        type: "descriptive",
        category: "HR",
        difficulty: "Easy",
        question: "Tell me about yourself.",
        answer: "Sample HR answer"
      }
    ];

    const evalRes = evaluateInterviewSubmission(
      questions,
      { q1: 1, q2: "I am a B.Tech CSE student." },
      {},
      95,
      { category: "Mixed", difficulty: "Easy" }
    );
    expect(evalRes.objectiveScore).toBe(100);
    expect(evalRes.attemptedCount).toBe(2);
    expect(evalRes.assessmentType).toBe("Mixed");

    const analytics = calculateInterviewAnalytics([
      { category: "React", objectiveScore: 100 },
      { category: "HR", objectiveScore: null }
    ]);
    expect(analytics.averageObjectiveScore).toBe(100);
    expect(analytics.objectiveEvaluatedCount).toBe(1);

    const filtered = filterAndSortInterviews(
      [
        { id: "1", category: "React", difficulty: "Easy", completedAt: "2026-12-01T10:00:00Z" },
        { id: "2", category: "Java", difficulty: "Hard", completedAt: "2026-12-02T10:00:00Z" }
      ],
      { category: "Java" }
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("2");
    // Question bank includes >= 10 questions across every category with balanced Mixed generation
    const bank = buildCombinedQuestionBank(mockInterviewDB.questions || []);
    const subjects = INTERVIEW_CATEGORIES.filter((cat) => cat !== "Mixed");
    subjects.forEach((subject) => {
      const catQuestions = bank.filter((q) => q.category === subject);
      expect(catQuestions.length).toBeGreaterThanOrEqual(10);
    });

    const mixedSet = buildInterviewQuestionSet(bank, { category: "Mixed", count: 6 });
    expect(mixedSet.some((q) => q.type === "objective")).toBe(true);
    expect(mixedSet.some((q) => q.type === "descriptive")).toBe(true);
  });

  test("enforces Mixed format, preserves answers across navigation, counts down timer, and submits once on timeout", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const student = createTestUser({ id: "u_vanshika" });

    render(
      <MemoryRouter>
        <MockInterview currentUser={student} />
      </MemoryRouter>
    );

    // Question Format dropdown is removed; Mixed label is shown clearly
    expect(screen.queryByLabelText(/interview format/i)).not.toBeInTheDocument();
    expect(screen.getByText(/mixed interview format — objective \+ descriptive/i)).toBeInTheDocument();

    // Configure interview with 3 questions and 5 minutes
    await user.selectOptions(screen.getByLabelText(/number of questions/i), "3");
    await user.selectOptions(screen.getByLabelText(/interview duration/i), "5");
    await user.click(screen.getByRole("button", { name: /start interview/i }));

    expect(screen.getByTestId("interview-timer-display")).toHaveTextContent("05:00");

    // Answer Q1 and navigate to Q2 and back to Q1 -> answer preserved
    const firstRadio = screen.getAllByRole("radio")[0];
    await user.click(firstRadio);
    await user.click(screen.getByRole("button", { name: /next question/i }));
    await user.click(screen.getByRole("button", { name: /previous/i }));
    expect(screen.getAllByRole("radio")[0]).toBeChecked();

    // Advance timer 1 second
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("interview-timer-display")).toHaveTextContent("04:59");

    // Advance full duration to trigger automatic completion without duplicate submission
    act(() => {
      jest.advanceTimersByTime(300 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/mock interview report/i)).toBeInTheDocument();
    });

    // Verify single saved submission
    const saved = getSubmissions(student, "interview");
    expect(saved).toHaveLength(1);
  });
});
