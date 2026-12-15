import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProjectsManager from "../components/projects/ProjectsManager";

describe("ProjectsManager UI", () => {
  test("opens Add Project form, adds, searches, filters, edits, and deletes a project", async () => {
    const user = userEvent.setup();
    let projects = [];
    const handleUpdate = jest.fn((next) => {
      projects = next;
    });

    const { rerender } = render(
      <ProjectsManager projects={projects} onUpdateProjects={handleUpdate} />
    );

    // Open Add Project form
    await user.click(screen.getByRole("button", { name: /\+ add project/i }));
    expect(screen.getByLabelText(/project title/i)).toBeInTheDocument();

    // Add first project
    await user.type(screen.getByLabelText(/project title/i), "Campus Placement App");
    await user.type(screen.getByLabelText(/technologies used/i), "React, Node.js");
    await user.selectOptions(screen.getByLabelText(/project status/i), "In Progress");
    await user.type(
      screen.getByLabelText(/short description/i),
      "Built an interactive placement prep tracker for B.Tech students."
    );
    await user.click(screen.getByRole("button", { name: /save project/i }));

    expect(handleUpdate).toHaveBeenCalledTimes(1);
    rerender(<ProjectsManager projects={projects} onUpdateProjects={handleUpdate} />);
    expect(screen.getByText("Campus Placement App")).toBeInTheDocument();

    // Add second project
    await user.click(screen.getByRole("button", { name: /\+ add project/i }));
    await user.type(screen.getByLabelText(/project title/i), "Python Log Parser");
    await user.type(screen.getByLabelText(/technologies used/i), "Python");
    await user.selectOptions(screen.getByLabelText(/project status/i), "Completed");
    await user.type(
      screen.getByLabelText(/short description/i),
      "Automated log analyzer tool for debugging server crashes."
    );
    await user.click(screen.getByRole("button", { name: /save project/i }));

    rerender(<ProjectsManager projects={projects} onUpdateProjects={handleUpdate} />);
    expect(screen.getByText("Python Log Parser")).toBeInTheDocument();

    // Search by title
    const searchInput = screen.getByLabelText(/search projects/i);
    await user.type(searchInput, "Campus");
    expect(screen.getByText("Campus Placement App")).toBeInTheDocument();
    expect(screen.queryByText("Python Log Parser")).not.toBeInTheDocument();
    await user.clear(searchInput);

    // Filter by status
    await user.selectOptions(screen.getByLabelText(/filter by status/i), "Completed");
    expect(screen.getByText("Python Log Parser")).toBeInTheDocument();
    expect(screen.queryByText("Campus Placement App")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/filter by status/i), "All");

    // Edit project
    await user.click(screen.getByRole("button", { name: /edit campus placement app/i }));
    const titleInput = screen.getByLabelText(/project title/i);
    await user.clear(titleInput);
    await user.type(titleInput, "NextOffer v2");
    await user.click(screen.getByRole("button", { name: /update project/i }));

    rerender(<ProjectsManager projects={projects} onUpdateProjects={handleUpdate} />);
    expect(screen.getByText("NextOffer v2")).toBeInTheDocument();

    // Delete project with confirmation
    await user.click(screen.getByRole("button", { name: /delete nextoffer v2/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    rerender(<ProjectsManager projects={projects} onUpdateProjects={handleUpdate} />);
    expect(screen.queryByText("NextOffer v2")).not.toBeInTheDocument();
  });
});
