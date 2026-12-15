import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import BadgeCard from "../components/profile/BadgeCard";
import ProfileCompletionCard from "../components/ProfileCompletionCard";
import ErrorBoundary from "../components/ErrorBoundary";
import Profile from "../Profile";
import * as profileUtils from "../utils/profileUtils";

describe("Profile Reusable Components & ErrorBoundary", () => {
  test("BadgeCard visually distinguishes locked and unlocked badges", () => {
    const unlocked = {
      id: "first_project",
      icon: "💻",
      name: "First Project",
      description: "Add your first project.",
      conditionText: "Add at least 1 project",
      isUnlocked: true,
      progressPercent: 100,
      progressText: "1 / 1 project",
      unlockedAt: "2026-03-10T10:00:00.000Z"
    };
    const locked = {
      ...unlocked,
      id: "project_builder",
      name: "Project Builder",
      isUnlocked: false,
      progressPercent: 33,
      progressText: "1 / 3 completed",
      unlockedAt: null
    };

    render(
      <div>
        <BadgeCard badge={unlocked} />
        <BadgeCard badge={locked} />
      </div>
    );

    expect(screen.getByTestId("badge-first_project")).toHaveClass("unlocked");
    expect(screen.getByText(/✓ unlocked/i)).toBeInTheDocument();
    expect(screen.getByTestId("badge-project_builder")).toHaveClass("locked");
    expect(screen.getByText(/🔒 locked/i)).toBeInTheDocument();
  });

  test("ProfileCompletionCard shows completed, missing, and triggers edit callback", async () => {
    const user = userEvent.setup();
    const onOpenEdit = jest.fn();
    const partialUser = {
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        skills: ["React"],
        links: {}
      }
    };

    render(
      <MemoryRouter>
        <ProfileCompletionCard currentUser={partialUser} onOpenEdit={onOpenEdit} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("profile-completion-percentage")).toHaveTextContent("20%");
    expect(screen.getByText(/needs attention/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /complete profile →/i }));
    expect(onOpenEdit).toHaveBeenCalledTimes(1);
  });

  test("ErrorBoundary catches runtime errors and recovers on Try Again", async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    let shouldThrow = true;

    function FlakyWidget() {
      if (shouldThrow) {
        throw new Error("Simulated component crash");
      }
      return <div>Recovered Widget Content</div>;
    }

    render(
      <ErrorBoundary title="Profile Error">
        <FlakyWidget />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Simulated component crash");
    shouldThrow = false;
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(screen.getByText("Recovered Widget Content")).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  test("Profile modal toggle does not recompute completion or badge evaluations", async () => {
    const user = userEvent.setup();
    const completionSpy = jest.spyOn(profileUtils, "calculateProfileCompletion");

    render(
      <MemoryRouter>
        <Profile
          currentUser={{
            id: "u1",
            name: "Ruhani",
            email: "ruhani@college.edu",
            projects: [],
            profile: { name: "Ruhani", email: "ruhani@college.edu", skills: ["React"] }
          }}
          updateUser={jest.fn()}
        />
      </MemoryRouter>
    );

    const callsAfterMount = completionSpy.mock.calls.length;
    await user.click(screen.getByRole("button", { name: /^edit profile$/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // useMemo + React.memo prevent recalculating profile completion when modal opens
    expect(completionSpy.mock.calls.length).toBe(callsAfterMount);
    completionSpy.mockRestore();
  });

  test("Profile renders safely with minimal user data", () => {
    render(
      <MemoryRouter>
        <Profile
          currentUser={{ id: "u1", name: "Test", email: "test@college.edu", profile: {} }}
          updateUser={jest.fn()}
        />
      </MemoryRouter>
    );
    expect(screen.getByText("Test")).toBeInTheDocument();
  });
});
