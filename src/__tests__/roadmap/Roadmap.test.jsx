import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Roadmap from "../../Roadmap";
import CareerDetails from "../../CareerDetails";
import {
  calculateRoadmapStats,
  getPersonalizedRoadmapSuggestions,
  loadUserRoadmapProgress
} from "../../utils/roadmapUtils";
import { createTestUser } from "../../testUtils/renderWithProviders";

describe("Vanshika Career Roadmap Utilities & UI", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("calculates roadmap stats, next topic suggestions, and isolates user progress", async () => {
    const user = userEvent.setup();
    const alice = createTestUser({ id: "alice_rm" });
    const bob = createTestUser({ id: "bob_rm" });

    render(
      <MemoryRouter initialEntries={["/roadmap"]}>
        <Routes>
          <Route path="/roadmap" element={<Roadmap currentUser={alice} />} />
          <Route path="/careers/:title" element={<CareerDetails currentUser={alice} />} />
        </Routes>
      </MemoryRouter>
    );

    // Initial empty state displays clean message
    expect(screen.getByText(/no active career target selected\./i)).toBeInTheDocument();

    // Verify fixed external roadmap.sh URLs open securely in new tabs
    const externalLinks = screen.getAllByRole("link", { name: /external roadmap/i });
    const hrefs = externalLinks.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("https://roadmap.sh/computer-science");
    expect(hrefs).toContain("https://roadmap.sh/ai-data-scientist");
    expect(hrefs).toContain("https://roadmap.sh/cyber-security");
    externalLinks.forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    });

    // Select active target roadmap and verify Remove Target functionality
    const setTargetButtons = screen.getAllByRole("button", { name: /as target/i });
    await user.click(setTargetButtons[0]);
    expect(screen.getByText(/active career target: frontend developer/i)).toBeInTheDocument();
    const removeButton = screen.getByRole("button", { name: /remove frontend developer target/i });
    await user.click(removeButton);
    expect(screen.getByText(/no active career target selected\./i)).toBeInTheDocument();

    // Re-select Frontend Developer before completing a topic
    await user.click(screen.getAllByRole("button", { name: /as target/i })[0]);
    expect(screen.getByText(/active career target: frontend developer/i)).toBeInTheDocument();

    // Open Frontend Developer roadmap details
    await user.click(screen.getAllByRole("link", { name: /start learning/i })[0]);
    expect(screen.getByRole("heading", { name: "Frontend Developer" })).toBeInTheDocument();

    // Update first topic status to Completed
    const statusSelect = screen.getByLabelText(/status for programming fundamentals/i);
    await user.selectOptions(statusSelect, "Completed");
    expect(screen.getByText(/1 completed/i)).toBeInTheDocument();

    const aliceSaved = loadUserRoadmapProgress(alice, "Frontend Developer");
    const bobSaved = loadUserRoadmapProgress(bob, "Frontend Developer");
    expect(aliceSaved.topicStatuses["1-Programming fundamentals"]).toBe("Completed");
    expect(bobSaved.topicStatuses).toEqual({});

    const stats = calculateRoadmapStats("Frontend Developer", aliceSaved);
    expect(stats.completedCount).toBe(1);
    const suggestions = getPersonalizedRoadmapSuggestions("Frontend Developer", aliceSaved, alice);
    expect(suggestions.length).toBeGreaterThan(0);

    // Navigate back to Roadmap, remove target, and confirm topic progress is preserved
    await user.click(screen.getByRole("link", { name: /all career roadmaps/i }));
    await user.click(screen.getByRole("button", { name: /remove frontend developer target/i }));
    expect(screen.getByText(/no active career target selected\./i)).toBeInTheDocument();
    expect(loadUserRoadmapProgress(alice, "Frontend Developer").topicStatuses["1-Programming fundamentals"]).toBe("Completed");

    // Re-open Frontend Developer and reset roadmap with confirmation
    await user.click(screen.getAllByRole("link", { name: /start learning/i })[0]);
    await user.click(screen.getByRole("button", { name: /reset roadmap/i }));
    expect(screen.getByRole("dialog", { name: /confirm roadmap reset/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /confirm reset/i }));
    expect(screen.getByText(/0 completed/i)).toBeInTheDocument();
  });
});
