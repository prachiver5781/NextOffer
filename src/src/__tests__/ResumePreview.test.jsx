import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import ResumePreview from "../components/resume/ResumePreview";

describe("ResumePreview & Templates", () => {
  const fullResume = {
    template: "classic",
    personal: {
      name: "Ruhani Sharma",
      headline: "Frontend Developer",
      email: "ruhani@college.edu",
      phone: "9876543210",
      location: "Delhi, India",
      summary: "B.Tech CSE student experienced in React, TypeScript, and automated testing."
    },
    links: {
      github: "https://github.com/ruhani",
      linkedin: "https://linkedin.com/in/ruhani"
    },
    education: [
      { id: "e1", degree: "B.Tech CSE", institution: "ABC Institute", year: "2024 - 2028", score: "9.1 CGPA" }
    ],
    skills: ["React", "JavaScript", "Jest"],
    projects: [
      {
        id: "p1",
        name: "NextOffer",
        technologies: "React, Vite",
        shortDescription: "Career preparation platform with live resume builder.",
        githubUrl: "github.com/ruhani/nextoffer",
        liveUrl: "https://nextoffer.vercel.app"
      }
    ],
    experience: [
      {
        id: "exp1",
        role: "Web Intern",
        company: "TechCorp",
        duration: "May 2025 - Jul 2025",
        location: "Remote",
        description: "Built accessible dashboard components."
      }
    ],
    certifications: [
      {
        id: "c1",
        name: "AWS Cloud Practitioner",
        issuer: "Amazon Web Services",
        year: "2026",
        link: "credly.com/badges/123"
      }
    ],
    selectedAchievements: [
      {
        id: "a1",
        title: "Hackathon Finalist",
        organization: "SIH",
        year: "2026",
        description: "Top 5 finalist among 200 teams."
      }
    ]
  };

  test("renders Classic and Modern templates preserving all sections and normalizing links", async () => {
    const { rerender } = render(<ResumePreview resume={fullResume} />);

    await waitFor(() => {
      expect(screen.getByTestId("resume-template-classic")).toBeInTheDocument();
    });
    expect(screen.getByText("Ruhani Sharma")).toBeInTheDocument();
    expect(screen.getByText("AWS Cloud Practitioner")).toBeInTheDocument();
    expect(screen.getByText("Hackathon Finalist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /credential/i })).toHaveAttribute("href", "https://credly.com/badges/123");

    rerender(<ResumePreview resume={{ ...fullResume, template: "modern" }} />);
    await waitFor(() => {
      expect(screen.getByTestId("resume-template-modern")).toBeInTheDocument();
    });
    expect(screen.getByText("Ruhani Sharma")).toBeInTheDocument();
    expect(screen.getByText("AWS Cloud Practitioner")).toBeInTheDocument();
    expect(screen.getByText("Top 5 finalist among 200 teams.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /credential/i })).toHaveAttribute("href", "https://credly.com/badges/123");
  });

  test("hides empty optional sections from the rendered resume", async () => {
    const minimalResume = {
      template: "classic",
      personal: {
        name: "Minimal Student",
        email: "minimal@college.edu",
        summary: ""
      },
      links: {},
      education: [],
      skills: [],
      projects: [],
      experience: [],
      certifications: [],
      selectedAchievements: []
    };

    render(<ResumePreview resume={minimalResume} />);
    await waitFor(() => {
      expect(screen.getByTestId("resume-template-classic")).toBeInTheDocument();
    });

    expect(screen.queryByText(/professional summary/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/work experience/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/certifications/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/achievements/i)).not.toBeInTheDocument();
  });
});
