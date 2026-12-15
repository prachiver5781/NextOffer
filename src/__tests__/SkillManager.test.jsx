import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SkillManager from "../components/profile/SkillManager";

describe("SkillManager UI", () => {
  test("adds, prevents duplicates, edits, and deletes technical skills", async () => {
    const user = userEvent.setup();
    let currentSkills = [
      { id: "s1", name: "React", category: "Frontend Development", level: "Intermediate", syncToResume: true }
    ];
    const handleUpdate = jest.fn((next) => {
      currentSkills = next;
    });

    const { rerender } = render(
      <SkillManager skills={currentSkills} onUpdateSkills={handleUpdate} />
    );

    // Open Add Skill form and check duplicate prevention
    await user.click(screen.getByRole("button", { name: /\+ add skill/i }));
    const nameInput = screen.getByLabelText(/skill name/i);
    await user.type(nameInput, "react");
    await user.click(screen.getByRole("button", { name: /save skill/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/already in your skills/i);
    expect(handleUpdate).not.toHaveBeenCalled();

    // Add valid skill
    await user.clear(nameInput);
    await user.type(nameInput, "PostgreSQL");
    await user.selectOptions(screen.getByLabelText(/^category$/i), "Databases");
    await user.selectOptions(screen.getByLabelText(/self-assessed level/i), "Advanced");
    await user.click(screen.getByRole("button", { name: /save skill/i }));

    expect(handleUpdate).toHaveBeenCalledTimes(1);
    rerender(<SkillManager skills={currentSkills} onUpdateSkills={handleUpdate} />);
    expect(screen.getByText("PostgreSQL")).toBeInTheDocument();
    expect(screen.getAllByText("Advanced").length).toBeGreaterThanOrEqual(2);

    // Edit skill
    await user.click(screen.getByRole("button", { name: /edit postgresql/i }));
    const editInput = screen.getByLabelText(/skill name/i);
    await user.clear(editInput);
    await user.type(editInput, "MySQL");
    await user.click(screen.getByRole("button", { name: /update skill/i }));

    rerender(<SkillManager skills={currentSkills} onUpdateSkills={handleUpdate} />);
    expect(screen.getByText("MySQL")).toBeInTheDocument();

    // Delete skill
    await user.click(screen.getByRole("button", { name: /delete mysql/i }));
    rerender(<SkillManager skills={currentSkills} onUpdateSkills={handleUpdate} />);
    expect(screen.queryByText("MySQL")).not.toBeInTheDocument();
  });
});
