import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Profile from "../Profile";
import { clearGitHubCache } from "../components/GitHubStatsFetcher";

function makeUser(overrides = {}) {
  return {
    id: "user_1",
    name: "Ruhani",
    email: "ruhani@college.edu",
    projects: [],
    submissions: [],
    activeDates: [],
    profile: {
      name: "Ruhani",
      email: "ruhani@college.edu",
      phone: "",
      targetRole: "Frontend Developer",
      location: "Delhi, India",
      about: "",
      skills: ["React", "JavaScript"],
      education: [{ id: "e1", degree: "B.Tech CSE", institution: "ABC College", year: "2024 - 2028" }],
      links: {
        github: "",
        linkedin: "",
        leetcode: "",
        hackerrank: "",
        portfolio: ""
      }
    },
    ...overrides
  };
}

describe("Profile UI", () => {
  beforeEach(() => {
    clearGitHubCache();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("opens edit modal, shows validation errors for invalid inputs, and saves valid updates", async () => {
    const user = userEvent.setup();
    const updateUser = jest.fn();
    const currentUser = makeUser();

    render(
      <MemoryRouter>
        <Profile currentUser={currentUser} updateUser={updateUser} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: /^edit profile$/i }));

    const emailInput = screen.getByLabelText(/email address/i);
    await user.clear(emailInput);
    await user.type(emailInput, "invalid-email");
    // Shows live email error while editing before submit
    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();

    const phoneInput = screen.getByLabelText(/phone number/i);
    await user.type(phoneInput, "98abc12");
    // Strips alphabets and enforces 10-digit Indian mobile rule live
    expect(phoneInput).toHaveValue("9812");
    expect(screen.getByText(/valid 10-digit Indian mobile number/i)).toBeInTheDocument();

    const githubInput = screen.getByLabelText(/github profile url/i);
    await user.type(githubInput, "https://notgithub.com/test");
    expect(screen.getByText(/invalid github url/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /save profile/i }));

    expect(updateUser).not.toHaveBeenCalled();

    // Fix inputs (exceeding 10 digits is capped at 10) and save
    await user.clear(emailInput);
    await user.type(emailInput, "ruhani.dev@college.edu");
    await user.clear(githubInput);
    await user.type(githubInput, "https://github.com/ruhanidev");
    await user.clear(phoneInput);
    await user.type(phoneInput, "987654321099");
    expect(phoneInput).toHaveValue("9876543210");

    await user.click(screen.getByRole("button", { name: /save profile/i }));

    expect(updateUser).toHaveBeenCalledTimes(1);
    const saved = updateUser.mock.calls[0][0];
    expect(saved.email).toBe("ruhani.dev@college.edu");
    expect(saved.profile.links.github).toBe("https://github.com/ruhanidev");
    expect(saved.profile.phone).toBe("9876543210");
  });

  test("handles mocked GitHub API success, error, and retry states", async () => {
    const user = userEvent.setup();
    const currentUser = makeUser({
      profile: {
        ...makeUser().profile,
        links: { github: "https://github.com/octocat" }
      }
    });

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({})
    });

    render(
      <MemoryRouter>
        <Profile currentUser={currentUser} updateUser={jest.fn()} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("tab", { name: /github activity/i }));

    await waitFor(() => {
      expect(screen.getByText(/was not found/i)).toBeInTheDocument();
    });

    // Mock retry succeeding
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          login: "octocat",
          name: "The Octocat",
          avatar_url: "https://avatars.githubusercontent.com/u/583231",
          bio: "GitHub mascot",
          public_repos: 8,
          followers: 1000,
          following: 9,
          html_url: "https://github.com/octocat"
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 10, name: "Hello-World", html_url: "https://github.com/octocat/Hello-World", language: "JavaScript", stargazers_count: 50 }
        ]
      });

    await user.click(screen.getByRole("button", { name: /retry github fetch/i }));

    await waitFor(() => {
      expect(screen.getByText(/The Octocat/i)).toBeInTheDocument();
      expect(screen.getByText("Hello-World")).toBeInTheDocument();
      expect(screen.getAllByText(/JavaScript/).length).toBeGreaterThanOrEqual(2);
    });
  });
});
