import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import {
  AuthProvider,
  useAuth,
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY
} from "../context/AuthContext";
import Profile from "../Profile";
import Resume from "../Resume";
import { clearGitHubCache } from "../components/GitHubStatsFetcher";

function TestProfileAndResumeHarness({ initialView = "profile" }) {
  const { currentUser, updateUser, login, logout } = useAuth();
  const [view, setView] = React.useState(initialView);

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
      <button type="button" onClick={() => setView("profile")}>
        Go Profile
      </button>
      <button type="button" onClick={() => setView("resume")}>
        Go Resume
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
      {view === "profile" ? (
        <Profile currentUser={currentUser} updateUser={updateUser} />
      ) : (
        <Resume currentUser={currentUser} updateUser={updateUser} />
      )}
    </div>
  );
}

function seedTwoUsers() {
  const users = [
    {
      id: "user_alice",
      name: "Alice Sharma",
      email: "alice@college.edu",
      password: "pass123",
      projects: [],
      submissions: [],
      activeDates: [],
      profile: {
        name: "Alice Sharma",
        email: "alice@college.edu",
        phone: "9876543210",
        targetRole: "Frontend Developer",
        location: "Delhi, India",
        about: "Frontend engineering student building accessible React applications.",
        skills: ["React", "JavaScript", "CSS3", "HTML5", "Git"],
        education: [{ id: "e1", degree: "B.Tech CSE", institution: "ABC University", year: "2024 - 2028" }],
        links: {
          github: "",
          linkedin: "https://linkedin.com/in/alicesharma",
          portfolio: "https://alice.dev"
        }
      }
    },
    {
      id: "user_bob",
      name: "Bob Verma",
      email: "bob@college.edu",
      password: "pass123",
      projects: [
        {
          id: 99,
          name: "Bob Private Backend",
          technologies: "Go, PostgreSQL",
          shortDescription: "Microservice built exclusively in Bob's account.",
          status: "Completed",
          includeInResume: true
        }
      ],
      submissions: [],
      activeDates: [],
      profile: {
        name: "Bob Verma",
        email: "bob@college.edu",
        targetRole: "Backend Engineer",
        about: "Backend developer.",
        skills: ["Go"],
        education: [],
        links: {}
      }
    }
  ];

  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify("alice@college.edu"));
}

describe("Profile & Resume Integration", () => {
  beforeEach(() => {
    localStorage.clear();
    clearGitHubCache();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        login: "alicesharma",
        name: "Alice Sharma",
        avatar_url: "",
        bio: "Developer",
        public_repos: 4,
        followers: 10,
        following: 2,
        html_url: "https://github.com/alicesharma"
      })
    });
    seedTwoUsers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("syncs profile, skills, projects, badges, persists across remount, and isolates separate accounts", async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider>
          <TestProfileAndResumeHarness initialView="profile" />
        </AuthProvider>
      </MemoryRouter>
    );

    // Initially Alice has no GitHub URL and no projects, but has portfolio (5%) -> Profile completion is 90%
    expect(screen.getByTestId("profile-completion-percentage")).toHaveTextContent("90%");
    expect(screen.getByTestId("badge-first_project")).toHaveClass("locked");

    // 1. Add GitHub link and update email in Profile -> updates completion to 100% without logging out
    await user.click(screen.getByRole("button", { name: /^edit profile$/i }));
    const emailInput = screen.getByLabelText(/email address/i);
    await user.clear(emailInput);
    await user.type(emailInput, "alice.updated@college.edu");
    await user.type(screen.getByLabelText(/github profile url/i), "https://github.com/alicesharma");
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => {
      expect(screen.getByTestId("profile-completion-percentage")).toHaveTextContent("100%");
    });
    expect(screen.getByTestId("badge-profile_ready")).toHaveClass("unlocked");
    expect(screen.getByText("alice.updated@college.edu")).toBeInTheDocument();

    // 2. Switch to Resume -> Add a project and check live resume preview + Resume Ready badge
    await user.click(screen.getByRole("button", { name: /go resume/i }));
    await user.click(screen.getByRole("button", { name: /projects management/i }));
    await user.click(screen.getByRole("button", { name: /\+ add project/i }));
    await user.type(screen.getByLabelText(/project title/i), "Resume Sync Demo");
    await user.type(screen.getByLabelText(/technologies used/i), "React, TypeScript");
    await user.type(
      screen.getByLabelText(/short description/i),
      "Built integrated portfolio and resume builder with automated tests."
    );
    await user.click(screen.getByRole("button", { name: /save project/i }));

    // Switch back to Interactive Resume Builder and verify synced skills + project + Sync from Profile
    await user.click(screen.getByRole("button", { name: /interactive resume builder/i }));
    await user.click(screen.getByRole("button", { name: /sync from profile/i }));

    await waitFor(() => {
      const preview = screen.getByTestId("resume-template-classic");
      expect(preview).toHaveTextContent("Resume Sync Demo");
      expect(preview).toHaveTextContent("React");
      expect(preview).toHaveTextContent("GitHub");
    });

    // Switch back to Profile -> First Project & Resume Ready badges unlocked
    await user.click(screen.getByRole("button", { name: /go profile/i }));
    expect(screen.getByTestId("badge-first_project")).toHaveClass("unlocked");
    expect(screen.getByTestId("badge-resume_ready")).toHaveClass("unlocked");

    // 3. Remount app (simulates page reload) -> data & badges remain persisted
    unmount();
    render(
      <MemoryRouter>
        <AuthProvider>
          <TestProfileAndResumeHarness initialView="profile" />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("profile-completion-percentage")).toHaveTextContent("100%");
    expect(screen.getByText("Resume Sync Demo")).toBeInTheDocument();
    expect(screen.getByTestId("badge-first_project")).toHaveClass("unlocked");

    // 4. Logout Alice and log in as Bob -> Bob only sees Bob's data, never Alice's
    await user.click(screen.getByRole("button", { name: /logout/i }));
    await user.click(screen.getByRole("button", { name: /login bob/i }));

    expect(screen.getByText("Bob Verma")).toBeInTheDocument();
    expect(screen.getByText("Bob Private Backend")).toBeInTheDocument();
    expect(screen.queryByText("Resume Sync Demo")).not.toBeInTheDocument();
  });
});
