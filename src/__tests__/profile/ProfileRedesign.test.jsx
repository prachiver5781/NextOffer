import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Profile from "../../Profile";
import Achievements from "../../components/profile/Achievements";
import ProfileCompletionCard from "../../components/ProfileCompletionCard";

describe("Redesigned Profile Tabs, Onboarding Completion & Badge Pagination", () => {
  test("navigates Profile tabs, expands missing items on completion widget, and paginates 6 badges per page", async () => {
    const user = userEvent.setup();
    const badges = Array.from({ length: 10 }, (_, idx) => ({
      id: `b_${idx + 1}`,
      icon: "🏅",
      name: `Badge Number ${idx + 1}`,
      description: `Achievement description ${idx + 1}`,
      conditionText: `Complete condition ${idx + 1}`,
      isUnlocked: idx < 4,
      progressPercent: idx < 4 ? 100 : 25,
      progressText: idx < 4 ? "Completed" : "1 / 4"
    }));

    const student = {
      id: "u_prof_redesign",
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [],
      submissions: [],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        targetRole: "Frontend Developer",
        skills: ["Java", "React", "Python"],
        links: {}
      }
    };

    const { unmount } = render(
      <MemoryRouter>
        <Profile currentUser={student} updateUser={jest.fn()} />
      </MemoryRouter>
    );

    // Default tab is Overview with ProfileCompletionCard
    expect(screen.getByRole("tab", { name: /^overview$/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: /view all \(/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /view all \(/i }));
    expect(screen.getByRole("button", { name: /show less/i })).toBeInTheDocument();

    // Switch to Skills tab -> simplified wrapping skill chips
    await user.click(screen.getByRole("tab", { name: /skills/i }));
    expect(screen.getByText("Java")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /\+ add skill/i })).toBeInTheDocument();
    unmount();

    // Badge Pagination (6 badges per page, page switching & filter reset)
    render(<Achievements badges={badges} milestones={[]} />);
    expect(screen.getByText("Badge Number 1")).toBeInTheDocument();
    expect(screen.getByText("Badge Number 6")).toBeInTheDocument();
    expect(screen.queryByText("Badge Number 7")).not.toBeInTheDocument();

    // Go to Page 2
    await user.click(screen.getByRole("button", { name: /page 2/i }));
    expect(screen.getByText("Badge Number 7")).toBeInTheDocument();
    expect(screen.queryByText("Badge Number 1")).not.toBeInTheDocument();

    // Filter to Unlocked (4 badges) resets pagination back to Page 1
    await user.click(screen.getByRole("button", { name: /unlocked \(4\)/i }));
    expect(screen.getByText("Badge Number 1")).toBeInTheDocument();

    // Check expandable criteria drawer on compact badge card
    await user.click(screen.getAllByRole("button", { name: /view criteria/i })[0]);
    expect(screen.getByText(/complete condition 1/i)).toBeInTheDocument();

    render(
      <MemoryRouter>
        <ProfileCompletionCard currentUser={student} onOpenEdit={jest.fn()} />
      </MemoryRouter>
    );
  });
});
