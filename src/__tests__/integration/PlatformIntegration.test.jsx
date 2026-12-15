import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import {
  AuthProvider,
  useAuth,
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY
} from "../../context/AuthContext";
import { createAppStore } from "../../store/store";
import { hydrateGoalsForUser, clearGoalsState } from "../../store/slices/goalsSlice";
import { syncProgressFromUser, resetProgressState } from "../../store/slices/progressSlice";
import Dashboard from "../../Dashboard";
import Settings from "../../Settings";
import QuickNotes from "../../QuickNotes";
import CareerDetails from "../../CareerDetails";
import { saveSubmission } from "../../submissionUtils";
import { createTestUser } from "../../testUtils/renderWithProviders";

function IntegrationHarness({ store }) {
  const { currentUser, updateUser, login, logout, theme, toggleTheme } = useAuth();
  const [tab, setTab] = React.useState("dashboard");

  React.useEffect(() => {
    if (currentUser) {
      store.dispatch(hydrateGoalsForUser({ user: currentUser }));
      store.dispatch(syncProgressFromUser({ user: currentUser }));
    } else {
      store.dispatch(clearGoalsState());
      store.dispatch(resetProgressState());
    }
  }, [currentUser, store]);

  if (!currentUser) {
    return (
      <div>
        <button type="button" onClick={() => login("alice@college.edu", "pass123")}>
          Login Alice
        </button>
        <button type="button" onClick={() => login("bob@college.edu", "pass123")}>
          Login Bob
        </button>
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={() => setTab("dashboard")}>Tab Dashboard</button>
      <button type="button" onClick={() => setTab("settings")}>Tab Settings</button>
      <button type="button" onClick={() => setTab("notes")}>Tab Notes</button>
      <button type="button" onClick={() => setTab("roadmap")}>Tab Roadmap</button>
      <button type="button" onClick={logout}>Logout</button>

      {tab === "dashboard" && <Dashboard currentUser={currentUser} updateUser={updateUser} />}
      {tab === "settings" && <Settings theme={theme} toggleTheme={toggleTheme} />}
      {tab === "notes" && <QuickNotes currentUser={currentUser} />}
      {tab === "roadmap" && <CareerDetails currentUser={currentUser} />}
    </div>
  );
}

describe("Combined Team Platform Cross-Module Integration", () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ slip: { advice: "Stay consistent." } })
    });

    const alice = createTestUser({
      id: "user_alice",
      name: "Alice",
      email: "alice@college.edu",
      submissions: [
        {
          id: "sub_a1",
          recordType: "practice",
          questionId: "arr-1",
          questionTitle: "Two Sum",
          topicTitle: "Arrays",
          status: "Accepted",
          submittedAt: new Date().toISOString()
        }
      ]
    });

    const bob = createTestUser({
      id: "user_bob",
      name: "Bob",
      email: "bob@college.edu",
      submissions: []
    });

    saveSubmission(
      {
        id: "int_a1",
        recordType: "interview",
        source: "Mock Interview",
        category: "React",
        objectiveScore: 90,
        completionPercentage: 100,
        completedAt: new Date().toISOString(),
        questions: [{ id: "q1", question: "Hooks?", userAnswer: "Yes" }]
      },
      alice
    );

    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([alice, bob]));
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify("alice@college.edu"));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("connects practice, interviews, settings, notes persistence, and multi-user isolation", async () => {
    const user = userEvent.setup();
    const store = createAppStore();

    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/careers/Frontend%20Developer"]}>
          <AuthProvider>
            <IntegrationHarness store={store} />
          </AuthProvider>
        </MemoryRouter>
      </Provider>
    );

    // 1. Dashboard reflects Alice's practice & interview data
    await waitFor(() => {
      expect(screen.getByText(/welcome back, alice/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/avg objective: 90%/i)).toBeInTheDocument();

    // 2. Settings preference update dispatches Redux goals -> Dashboard reflects read-only target live
    await user.click(screen.getByRole("button", { name: "Tab Settings" }));
    const dailyTargetInput = screen.getByLabelText(/daily practice question target/i);
    await user.clear(dailyTargetInput);
    await user.type(dailyTargetInput, "5");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));

    await user.click(screen.getByRole("button", { name: "Tab Dashboard" }));
    await waitFor(() => {
      expect(screen.getByText(/1 \/ 5 questions/i)).toBeInTheDocument();
    });

    // 3. Create Quick Note and verify persistence across unmount/remount
    await user.click(screen.getByRole("button", { name: "Tab Notes" }));
    await user.type(screen.getByLabelText(/note title/i), "Alice Persistent Note");
    await user.type(screen.getByLabelText(/note content/i), "Important integration note");
    await user.click(screen.getByRole("button", { name: /\+ add quick note/i }));
    expect(screen.getByText("Alice Persistent Note")).toBeInTheDocument();

    unmount();
    const freshStore = createAppStore();
    render(
      <Provider store={freshStore}>
        <MemoryRouter>
          <AuthProvider>
            <IntegrationHarness store={freshStore} />
          </AuthProvider>
        </MemoryRouter>
      </Provider>
    );

    await user.click(screen.getByRole("button", { name: "Tab Notes" }));
    expect(screen.getByText("Alice Persistent Note")).toBeInTheDocument();

    // 4. Logout Alice and log in as Bob -> Bob never sees Alice's notes, interviews, or practice submissions
    await user.click(screen.getByRole("button", { name: /logout/i }));
    await user.click(screen.getByRole("button", { name: /login bob/i }));
    await user.click(screen.getByRole("button", { name: /tab dashboard/i }));

    await waitFor(() => {
      expect(screen.getByText(/welcome back, bob/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/avg objective: 90%/i)).not.toBeInTheDocument();
    expect(screen.getByText(/0 \/ 2 questions/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tab Notes" }));
    expect(screen.queryByText("Alice Persistent Note")).not.toBeInTheDocument();
  });
});
