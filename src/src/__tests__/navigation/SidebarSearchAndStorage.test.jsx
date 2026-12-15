import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";
import Layout from "../../Layout";
import Login from "../../Login";
import Profile from "../../Profile";
import {
  getUserRoadmapStorageKey,
  loadUserRoadmapProgress
} from "../../utils/roadmapUtils";
import { createTestUser, renderWithProviders } from "../../testUtils/renderWithProviders";

describe("Navigation Order, Global Search, Storage Keys, Auth Clarity & Profile Education", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("renders exact sidebar navigation order and clean global search bar without Cmd+K badge", async () => {
    const user = userEvent.setup();
    const student = createTestUser({ id: "u_nav_1" });

    renderWithProviders(
      <Routes>
        <Route element={<Layout currentUser={student} onLogout={jest.fn()} />}>
          <Route path="/dashboard" element={<div>Dashboard Route</div>} />
          <Route path="/roadmap" element={<div>Roadmap Route</div>} />
        </Route>
      </Routes>,
      { route: "/dashboard" }
    );

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const links = within(nav).getAllByRole("link").map((el) => el.textContent.replace(/^[^\w]+/, "").trim());

    expect(links).toEqual([
      "Dashboard",
      "Roadmap",
      "Practice Library",
      "Mock Interview",
      "Submissions",
      "Projects & Resume",
      "Quick Notes",
      "Profile",
      "Settings"
    ]);

    expect(screen.getByRole("button", { name: /log out/i })).toBeInTheDocument();
    expect(screen.queryByText(/⌘K/i)).not.toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search topics, questions, and resources/i);
    await user.type(searchInput, "Roadmap");
    await user.click(screen.getByRole("button", { name: /career roadmaps/i }));
    expect(screen.getByText("Roadmap Route")).toBeInTheDocument();
  });

  test("uses clean career slug Local Storage keys and safely migrates legacy encoded Backend Developer key", () => {
    const user = { id: "user_1792682556123", email: "ruhani@college.edu" };
    const cleanKey = getUserRoadmapStorageKey(user, "Backend Developer");
    expect(cleanKey).toBe("nextoffer_roadmap_user_1792682556123_backend_developer");

    const legacyKey = "nextoffer_roadmap_user_1792682556123_Backend%20Developer";
    const legacyPayload = {
      checklist: ["core"],
      topicStatuses: { "1-Programming fundamentals": "Completed" }
    };
    localStorage.setItem(legacyKey, JSON.stringify(legacyPayload));

    const loaded = loadUserRoadmapProgress(user, "Backend Developer");
    expect(loaded).toEqual(legacyPayload);
    expect(JSON.parse(localStorage.getItem(cleanKey))).toEqual(legacyPayload);
    expect(localStorage.getItem(legacyKey)).toBeNull();
  });

  test("uses valid email address wording on Signup without claiming email verification", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Login />, { withAuthProvider: true });

    await user.click(screen.getByRole("button", { name: /sign up/i }));
    expect(screen.getByText(/valid email address and strong password/i)).toBeInTheDocument();
    expect(screen.queryByText(/verified email/i)).not.toBeInTheDocument();
  });

  test("supports Profile Personal Details view and Education Add, Edit, and Delete with empty state", async () => {
    const user = userEvent.setup();
    const updateSpy = jest.fn();
    const initialUser = createTestUser({
      id: "u_prof_edu",
      profile: {
        name: "Ruhani Sharma",
        email: "ruhani@college.edu",
        phone: "9876543210",
        targetRole: "Frontend Developer",
        location: "Delhi, India",
        careerInterests: "React, Accessibility",
        skills: ["React"],
        education: [],
        links: {}
      }
    });

    function StatefulProfileHarness() {
      const [userState, setUserState] = React.useState(initialUser);
      return (
        <Profile
          currentUser={userState}
          updateUser={(next) => {
            updateSpy(next);
            setUserState(next);
          }}
        />
      );
    }

    renderWithProviders(<StatefulProfileHarness />);

    expect(screen.getByText("Personal Details")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit details/i })).toBeInTheDocument();
    expect(screen.getByText(/no education details added yet/i)).toBeInTheDocument();

    // Add education entry
    await user.click(screen.getAllByRole("button", { name: /\+ add education/i })[0]);
    await user.type(screen.getByLabelText(/institution \*/i), "Delhi Technological University");
    await user.type(screen.getByLabelText(/degree \*/i), "B.Tech CSE");
    await user.type(screen.getByLabelText(/specialization/i), "Software Engineering");
    await user.type(screen.getByLabelText(/batch \/ duration/i), "2024 - 2028");
    await user.type(screen.getByLabelText(/graduation year/i), "2028");
    await user.type(screen.getByLabelText(/cgpa \/ score/i), "9.1 CGPA");
    await user.click(screen.getByRole("button", { name: /save education/i }));

    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Delhi Technological University")).toBeInTheDocument();
    expect(screen.getByText(/B\.Tech CSE · Software Engineering/i)).toBeInTheDocument();
    expect(screen.getByText(/Batch: 2024 - 2028/i)).toBeInTheDocument();

    // Edit education entry
    await user.click(screen.getByRole("button", { name: /^edit$/i }));
    const scoreInput = screen.getByLabelText(/cgpa \/ score/i);
    await user.clear(scoreInput);
    await user.type(scoreInput, "9.3 CGPA");
    await user.click(screen.getByRole("button", { name: /update education/i }));
    expect(screen.getByText("9.3 CGPA")).toBeInTheDocument();

    // Delete education entry -> restores clean empty state
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(screen.getByText(/no education details added yet/i)).toBeInTheDocument();
  });
});
