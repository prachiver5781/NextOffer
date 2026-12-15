import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProjectCard from "../components/projects/ProjectCard";
import * as projectUtils from "../utils/projectUtils";

describe("ProjectCard UI & Memoization", () => {
  const sampleProject = {
    id: 42,
    name: "NextOffer Portal",
    status: "Completed",
    category: "Full Stack",
    shortDescription: "Built a placement preparation app with Jest tests.",
    technologies: "React, Vite, Jest",
    startDate: "2026-01-10",
    completionDate: "2026-03-01",
    githubUrl: "github.com/ruhani/nextoffer",
    liveUrl: "https://nextoffer.vercel.app",
    includeInResume: true
  };

  test("renders details, normalizes links, toggles resume inclusion, and confirms delete", async () => {
    const user = userEvent.setup();
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const onToggleResume = jest.fn();

    render(
      <ProjectCard
        project={sampleProject}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleResume={onToggleResume}
      />
    );

    expect(screen.getByText("NextOffer Portal")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /github repo/i })).toHaveAttribute(
      "href",
      "https://github.com/ruhani/nextoffer"
    );

    await user.click(screen.getByLabelText(/include in resume/i));
    expect(onToggleResume).toHaveBeenCalledWith(42);

    await user.click(screen.getByRole("button", { name: /edit nextoffer portal/i }));
    expect(onEdit).toHaveBeenCalledWith(sampleProject);

    await user.click(screen.getByRole("button", { name: /delete nextoffer portal/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /delete nextoffer portal/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(onDelete).toHaveBeenCalledWith(42);
  });

  test("skips re-render via React.memo when parent updates unrelated state", async () => {
    const user = userEvent.setup();
    const parseSpy = jest.spyOn(projectUtils, "parseTechnologies");

    function ParentWithUnrelatedState() {
      const [unrelatedCount, setUnrelatedCount] = React.useState(0);
      const stableHandler = React.useCallback(() => {}, []);

      return (
        <div>
          <button type="button" onClick={() => setUnrelatedCount((c) => c + 1)}>
            Bump {unrelatedCount}
          </button>
          <ProjectCard
            project={sampleProject}
            onEdit={stableHandler}
            onDelete={stableHandler}
            onToggleResume={stableHandler}
          />
        </div>
      );
    }

    render(<ParentWithUnrelatedState />);
    expect(parseSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /bump 0/i }));
    expect(screen.getByRole("button", { name: /bump 1/i })).toBeInTheDocument();
    // React.memo prevents ProjectCard's render function from re-running
    expect(parseSpy).toHaveBeenCalledTimes(1);
    parseSpy.mockRestore();
  });
});
