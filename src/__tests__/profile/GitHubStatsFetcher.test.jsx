import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Profile from "../../Profile";
import GitHubStatsFetcher, { clearGitHubCache } from "../../components/GitHubStatsFetcher";

describe("GitHubStatsFetcher Caching, Rate Limit Cooldown & Tab Switching", () => {
  beforeEach(() => {
    localStorage.clear();
    clearGitHubCache();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("caches profile data for 60 minutes across tab switching without repeated API requests", async () => {
    const user = userEvent.setup();
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          login: "ruhanidev",
          name: "Ruhani",
          avatar_url: "",
          bio: "React learner",
          public_repos: 12,
          followers: 25,
          following: 5,
          html_url: "https://github.com/ruhanidev"
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 1, name: "nextoffer", html_url: "https://github.com/ruhanidev/nextoffer", language: "JavaScript", stargazers_count: 10 }
        ]
      });

    const student = {
      id: "u_gh_cache",
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [],
      submissions: [],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        skills: ["React"],
        links: { github: "https://github.com/ruhanidev" }
      }
    };

    render(
      <MemoryRouter>
        <Profile currentUser={student} updateUser={jest.fn()} />
      </MemoryRouter>
    );

    // Switch to GitHub Activity tab -> 1 user call + 1 repos call = 2 total fetches
    await user.click(screen.getByRole("tab", { name: /github activity/i }));
    await waitFor(() => {
      expect(screen.getByText(/Ruhani \(@ruhanidev\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/last synced:/i)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);

    // Switch away to Overview and back to GitHub Activity -> serves 60-minute cache without hitting API again
    await user.click(screen.getByRole("tab", { name: /overview/i }));
    await user.click(screen.getByRole("tab", { name: /github activity/i }));
    expect(screen.getByText(/Ruhani \(@ruhanidev\)/i)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test("handles HTTP 403/429 rate-limit headers with cooldown, disables refresh/retry, and preserves cached fallback", async () => {
    const user = userEvent.setup();

    // Seed valid localStorage cache initially
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          login: "octocat",
          name: "The Octocat",
          avatar_url: "",
          bio: "Cached bio",
          public_repos: 8,
          followers: 500,
          following: 3,
          html_url: "https://github.com/octocat"
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

    render(<GitHubStatsFetcher githubUrl="https://github.com/octocat" />);
    await waitFor(() => {
      expect(screen.getByText(/The Octocat \(@octocat\)/i)).toBeInTheDocument();
    });

    // Trigger manual Refresh returning HTTP 403 rate-limit headers
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      headers: {
        get: (name) => (name === "x-ratelimit-remaining" ? "0" : name === "retry-after" ? "45" : null)
      },
      json: async () => ({ message: "API rate limit exceeded" })
    });

    await user.click(screen.getByRole("button", { name: /refresh/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/showing cached github data/i);
    });

    // Refresh & Retry buttons disabled during cooldown while cached stats and View Profile remain visible
    expect(screen.getByText(/The Octocat \(@octocat\)/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view github profile/i })).toHaveAttribute(
      "href",
      "https://github.com/octocat"
    );
    expect(screen.getByRole("button", { name: /wait \d+s/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /retry in \d+s/i })).toBeDisabled();
  });

  test("rejects invalid GitHub URLs or usernames without calling fetch", () => {
    render(<GitHubStatsFetcher githubUrl="https://notgithub.com/someone" />);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/valid github profile url/i);
  });
});
