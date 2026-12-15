import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Resume from "../Resume";
import * as pdfExportModule from "../utils/pdfExport";

jest.mock("../utils/pdfExport", () => ({
  exportResumeElementToPdf: jest.fn().mockResolvedValue(undefined)
}));

function StatefulResumeHarness({ initialUser, onUpdateSpy }) {
  const [userState, setUserState] = React.useState(initialUser);
  const handleUpdate = (nextUser) => {
    onUpdateSpy(nextUser);
    setUserState(nextUser);
  };
  return <Resume currentUser={userState} updateUser={handleUpdate} />;
}

describe("Resume Builder UI", () => {
  test("updates live preview immediately, switches templates, displays score, and triggers PDF export", async () => {
    const user = userEvent.setup();
    const initialUser = {
      id: "u1",
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [
        {
          id: 1,
          name: "NextOffer",
          technologies: "React, Vite",
          shortDescription: "Built a full-featured placement preparation platform.",
          status: "Completed",
          includeInResume: true
        }
      ],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        phone: "9876543210",
        location: "Delhi, India",
        targetRole: "Frontend Developer",
        about: "B.Tech student skilled in React, JavaScript, and building accessible web apps.",
        skills: ["React", "JavaScript", "CSS3"],
        education: [{ id: "e1", degree: "B.Tech CSE", institution: "ABC College", year: "2024-2028" }],
        links: { github: "https://github.com/ruhani" }
      }
    };

    const handleUpdate = jest.fn();

    render(
      <MemoryRouter initialEntries={["/resume"]}>
        <StatefulResumeHarness initialUser={initialUser} onUpdateSpy={handleUpdate} />
      </MemoryRouter>
    );

    // Classic template renders lazily
    await waitFor(() => {
      expect(screen.getByTestId("resume-template-classic")).toBeInTheDocument();
    });

    // Score displayed dynamically
    expect(screen.getByTestId("resume-completeness-score")).toHaveTextContent("91");

    // Edit Full Name and verify live preview updates immediately
    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Ruhani Verma");

    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("Ruhani Verma");

    // Switch to Modern template while preserving info
    await user.click(screen.getByRole("radio", { name: /modern template/i }));

    await waitFor(() => {
      expect(screen.getByTestId("resume-template-modern")).toBeInTheDocument();
    });
    expect(screen.getByTestId("resume-template-modern")).toHaveTextContent("Ruhani Verma");

    // Trigger PDF export
    await user.click(screen.getByRole("button", { name: /download resume as pdf/i }));
    await waitFor(() => {
      expect(pdfExportModule.exportResumeElementToPdf).toHaveBeenCalledTimes(1);
    });
    expect(pdfExportModule.exportResumeElementToPdf.mock.calls[0][1]).toBe("Ruhani_Verma_Resume.pdf");
  });

  test("adds and removes education, experience, certification, achievement, and custom skill entries", async () => {
    const user = userEvent.setup();
    const initialUser = {
      id: "u2",
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        skills: ["React"],
        education: [],
        links: {}
      }
    };

    render(
      <MemoryRouter initialEntries={["/resume"]}>
        <StatefulResumeHarness initialUser={initialUser} onUpdateSpy={jest.fn()} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("resume-template-classic")).toBeInTheDocument();
    });

    // Add Education
    await user.click(screen.getByRole("tab", { name: /education/i }));
    await user.type(screen.getByLabelText(/degree \*/i), "B.Tech CSE");
    await user.type(screen.getByLabelText(/institution \*/i), "NIT Delhi");
    await user.type(screen.getByLabelText(/year \/ duration/i), "2024 - 2028");
    await user.click(screen.getByRole("button", { name: /\+ add education/i }));
    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("NIT Delhi");

    // Add Custom Resume Skill
    await user.click(screen.getByRole("tab", { name: /skills/i }));
    await user.type(screen.getByLabelText(/add extra resume-only skill/i), "GraphQL");
    await user.click(screen.getByRole("button", { name: /\+ add skill/i }));
    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("GraphQL");

    // Add Experience
    await user.click(screen.getByRole("tab", { name: /experience/i }));
    await user.type(screen.getByLabelText(/role \/ title \*/i), "Frontend Intern");
    await user.type(screen.getByLabelText(/company \/ organization \*/i), "Acme Labs");
    await user.click(screen.getByRole("button", { name: /\+ add experience/i }));
    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("Acme Labs");

    // Add Certification
    await user.click(screen.getByRole("tab", { name: /certifications/i }));
    await user.type(screen.getByLabelText(/certification title \*/i), "React Developer");
    await user.type(screen.getByLabelText(/issuer \*/i), "Meta");
    await user.click(screen.getByRole("button", { name: /\+ add certification/i }));
    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("React Developer");

    // Add Achievement and toggle Show on Resume
    await user.click(screen.getByRole("tab", { name: /achievements/i }));
    await user.type(screen.getByLabelText(/achievement title \*/i), "SIH Finalist");
    await user.click(screen.getByRole("button", { name: /\+ add achievement/i }));
    expect(screen.getByTestId("resume-template-classic")).toHaveTextContent("SIH Finalist");

    await user.click(screen.getByLabelText(/show on resume/i));
    expect(screen.getByTestId("resume-template-classic")).not.toHaveTextContent("SIH Finalist");
  });
});
