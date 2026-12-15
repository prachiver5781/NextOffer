import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Library from "../../Library";
import Practice from "../../Practice";
import QuestionCard from "../../components/practice/QuestionCard";
import {
  filterAndSortQuestions,
  evaluateTestCases,
  determineSubmissionStatus,
  calculatePracticeAnalytics,
  getRecommendedQuestions,
  getQuestionStatusSets
} from "../../utils/practiceUtils";
import { createTestUser, seedTestAuth } from "../../testUtils/renderWithProviders";
import { AuthProvider } from "../../context/AuthContext";

describe("Mannat Practice Utilities & UI", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("filters, sorts, compares outputs, computes distinct solved vs accepted, and recommends questions", () => {
    const questions = [
      { id: "q1", name: "Two Sum", difficulty: "Easy", primaryTopic: "Arrays", platform: "LeetCode", tags: ["Arrays"] },
      { id: "q2", name: "Coin Change", difficulty: "Hard", primaryTopic: "Dynamic Programming", platform: "LeetCode", tags: ["DP"] },
      { id: "q3", name: "Valid Palindrome", difficulty: "Easy", primaryTopic: "Strings", platform: "GeeksforGeeks", tags: ["Strings"] }
    ];

    const subs = [
      { id: "s1", questionId: "q1", questionTitle: "Two Sum", topicTitle: "Arrays", status: "Accepted" },
      { id: "s2", questionId: "q1", questionTitle: "Two Sum", topicTitle: "Arrays", status: "Accepted" },
      { id: "s3", questionId: "q2", questionTitle: "Coin Change", topicTitle: "Dynamic Programming", status: "Wrong Answer" }
    ];

    const analytics = calculatePracticeAnalytics(subs);
    expect(analytics.totalSubmissions).toBe(3);
    expect(analytics.acceptedSubmissions).toBe(2);
    expect(analytics.distinctSolved).toBe(1); // repeated Accepted for q1 does not inflate distinctSolved
    expect(analytics.accuracy).toBe(67);
    expect(analytics.weakTopics[0].topic).toBe("Dynamic Programming");

    const statusSets = getQuestionStatusSets(subs);
    const easyOnly = filterAndSortQuestions(questions, { difficulty: "Easy", statusSets });
    expect(easyOnly).toHaveLength(2);

    const searchTitle = filterAndSortQuestions(questions, { search: "coin", statusSets });
    expect(searchTitle.map((q) => q.id)).toEqual(["q2"]);

    const recs = getRecommendedQuestions(questions, subs, { preferredLanguage: "JavaScript" }, 2);
    expect(recs[0].question.id).toBe("q2"); // previously attempted question prioritized

    const tcEval = evaluateTestCases([{ input: "", expectedOutput: "[0,1]" }], ["[0,1]\n"]);
    expect(tcEval.allPassed).toBe(true);
    expect(determineSubmissionStatus("success", tcEval)).toBe("Accepted");
    expect(
      determineSubmissionStatus("success", evaluateTestCases([{ input: "", expectedOutput: "42" }], ["99"]))
    ).toBe("Wrong Answer");
    expect(determineSubmissionStatus("compile-error", null)).toBe("Compilation Error");
  });

  test("renders QuestionCard, Library search/filters/favourites, and Practice code execution", async () => {
    const user = userEvent.setup();
    const onToggleFav = jest.fn();
    const onSolve = jest.fn();

    const { unmount } = render(
      <QuestionCard
        question={{
          id: "lc-1",
          name: "Two Sum",
          difficulty: "Easy",
          primaryTopic: "Arrays",
          platform: "LeetCode",
          tags: ["Arrays"]
        }}
        attemptStatus="Attempted"
        isFavourited={false}
        onToggleFavourite={onToggleFav}
        onSolveProblem={onSolve}
      />
    );

    expect(screen.getByText("Two Sum")).toBeInTheDocument();
    expect(screen.getByText(/attempted/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /save two sum to favourites/i }));
    expect(onToggleFav).toHaveBeenCalledWith("lc-1");
    unmount();

    // Mock API fetch for Library & Piston execution for Practice
    global.fetch = jest.fn(async (url) => {
      if (String(url).includes("piston") || String(url).includes("execute")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            compile: { code: 0, output: "" },
            run: { code: 0, output: "[0,1]\n", stderr: "" }
          })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ problemsetQuestionList: [], status: "OK", result: { problems: [] } })
      };
    });

    const student = createTestUser({ id: "u_mannat" });
    seedTestAuth([student], student.email);
    const updateUser = jest.fn();

    render(
      <MemoryRouter initialEntries={["/topics"]}>
        <AuthProvider>
          <Routes>
            <Route path="/topics" element={<Library currentUser={student} updateUser={updateUser} />} />
            <Route path="/topics/:topicId" element={<Practice currentUser={student} updateUser={updateUser} />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/challenges & practice library/i)).toBeInTheDocument();
    });

    // Navigate into Arrays Coding Workspace
    await user.click(screen.getByRole("link", { name: /open coding workspace/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /arrays & searching/i })).toBeInTheDocument();
    });

    // Open Two Sum problem
    await user.click(screen.getAllByRole("button", { name: /solve problem/i })[0]);
    await waitFor(() => {
      expect(screen.getByLabelText(/code editor for two sum/i)).toBeInTheDocument();
    });

    // Run Code (does not save submission)
    await user.click(screen.getByRole("button", { name: /▶ run code/i }));
    await waitFor(() => {
      expect(screen.getByText(/execution completed/i)).toBeInTheDocument();
    });
    expect(updateUser).not.toHaveBeenCalled();

    // Submit Code (saves submission)
    await user.click(screen.getByRole("button", { name: /submit code/i }));
    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText(/submission saved/i)).toBeInTheDocument();

    // Test execution error handling & Retry UI
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: async () => ({})
    });
    await user.click(screen.getByRole("button", { name: /▶ run code/i }));
    await waitFor(() => {
      expect(screen.getByText(/execution service unavailable/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /retry execution/i })).toBeInTheDocument();
    });
  });
});
