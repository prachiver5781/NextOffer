import {
  buildInitialResumeFromProfile,
  normalizeResumeData,
  syncResumeFromProfile,
  resolveResumeForPreview,
  calculateResumeScore,
  getResumeImprovementSuggestions
} from "../utils/resumeUtils";

describe("resumeUtils", () => {
  const baseUser = {
    name: "Ruhani",
    email: "ruhani@college.edu",
    projects: [
      {
        id: 1,
        name: "Portfolio Builder",
        technologies: "React, Vite",
        shortDescription: "Built a responsive portfolio builder with live preview and improved export speed by 30%.",
        status: "Completed",
        includeInResume: true
      },
      {
        id: 2,
        name: "Hidden Draft",
        technologies: "Python",
        shortDescription: "Draft project excluded from resume.",
        status: "Planned",
        includeInResume: false
      }
    ],
    profile: {
      name: "Ruhani",
      email: "ruhani@college.edu",
      phone: "9876543210",
      location: "Delhi, India",
      targetRole: "Frontend Developer",
      about: "B.Tech CSE student passionate about building accessible, fast React applications.",
      skills: [
        { id: "s1", name: "React", category: "Frontend Development", level: "Advanced", syncToResume: true },
        { id: "s2", name: "JavaScript", category: "Programming Languages", level: "Advanced", syncToResume: true },
        { id: "s3", name: "CSS3", category: "Frontend Development", level: "Intermediate", syncToResume: true },
        { id: "s4", name: "Docker", category: "Tools and Technologies", level: "Beginner", syncToResume: false }
      ],
      education: [
        { id: "e1", degree: "B.Tech CSE", institution: "ABC University", year: "2024 - 2028", score: "8.9 CGPA" }
      ],
      links: {
        github: "https://github.com/ruhani",
        linkedin: "https://linkedin.com/in/ruhani"
      }
    }
  };

  test("populates resume from profile and includes only selected skills and projects", () => {
    const resume = buildInitialResumeFromProfile(baseUser);
    const resolved = resolveResumeForPreview(resume, baseUser);

    expect(resolved.personal.name).toBe("Ruhani");
    expect(resolved.skills).toEqual(["React", "JavaScript", "CSS3"]);
    expect(resolved.projects).toHaveLength(1);
    expect(resolved.projects[0].name).toBe("Portfolio Builder");
  });

  test("calculates resume completeness score without penalizing missing optional experience", () => {
    const resume = buildInitialResumeFromProfile(baseUser);
    const resolved = resolveResumeForPreview(resume, baseUser);
    const result = calculateResumeScore(resolved);

    // 20 (personal) + 15 (summary) + 20 (education) + 15 (skills) + 15 (1 project) + 10 (2 links) = 95
    expect(result.score).toBe(95);
    expect(result.missingSections).toEqual([]);
  });

  test("provides rule-based suggestions for incomplete resumes", () => {
    const emptyResolved = {
      personal: { name: "Ruhani", email: "ruhani@college.edu" },
      links: {},
      education: [],
      skills: ["React"],
      projects: []
    };

    const suggestions = getResumeImprovementSuggestions(emptyResolved);
    const ids = suggestions.map((s) => s.id);
    expect(ids).toContain("summary");
    expect(ids).toContain("education");
    expect(ids).toContain("skills");
    expect(ids).toContain("projects");
    expect(ids).toContain("links");
  });

  test("syncs updated profile fields without overwriting intentional manual edits", () => {
    const initial = buildInitialResumeFromProfile(baseUser);
    const manuallyEdited = {
      ...initial,
      personal: {
        ...initial.personal,
        headline: "Custom Resume Headline"
      },
      editedFields: {
        ...initial.editedFields,
        headline: true
      }
    };

    const updatedUser = {
      ...baseUser,
      profile: {
        ...baseUser.profile,
        targetRole: "Software Engineer",
        location: "Bengaluru, India"
      }
    };

    const { resume, syncedFields, preservedFields } = syncResumeFromProfile(
      manuallyEdited,
      updatedUser
    );

    expect(resume.personal.headline).toBe("Custom Resume Headline");
    expect(resume.personal.location).toBe("Bengaluru, India");
    expect(syncedFields).toContain("Location");
    expect(preservedFields).toContain("Target Role");
  });

  test("handles missing or corrupted resume objects safely", () => {
    const safe = normalizeResumeData(null, baseUser);
    expect(safe.template).toBe("classic");
    expect(safe.personal.name).toBe("Ruhani");
  });
});
