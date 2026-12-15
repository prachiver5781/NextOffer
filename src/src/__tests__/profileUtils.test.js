import {
  normalizeSkills,
  addSkillToList,
  updateSkillInList,
  removeSkillFromList,
  calculateProfileCompletion
} from "../utils/profileUtils";

describe("profileUtils", () => {
  test("normalizes legacy string skills and deduplicates case-insensitively", () => {
    const normalized = normalizeSkills(["React", "react", "Python", ""]);
    expect(normalized).toHaveLength(2);
    expect(normalized[0]).toMatchObject({
      name: "React",
      category: "Frontend Development",
      level: "Intermediate",
      syncToResume: true
    });
    expect(normalized[1].name).toBe("Python");
  });

  test("prevents empty and duplicate skills when adding or editing", () => {
    const initial = normalizeSkills(["JavaScript"]);

    const emptyAttempt = addSkillToList(initial, { name: "   " });
    expect(emptyAttempt.ok).toBe(false);
    expect(emptyAttempt.error).toMatch(/empty/i);

    const dupAttempt = addSkillToList(initial, { name: "javascript" });
    expect(dupAttempt.ok).toBe(false);
    expect(dupAttempt.error).toMatch(/already/i);

    const validAdd = addSkillToList(initial, {
      name: "TypeScript",
      category: "Programming Languages",
      level: "Advanced"
    });
    expect(validAdd.ok).toBe(true);
    expect(validAdd.skills).toHaveLength(2);

    const secondId = validAdd.skills[1].id;
    const dupRename = updateSkillInList(validAdd.skills, secondId, { name: "JavaScript" });
    expect(dupRename.ok).toBe(false);

    const afterDelete = removeSkillFromList(validAdd.skills, secondId);
    expect(afterDelete).toHaveLength(1);
  });

  test("calculates profile completion dynamically from completed sections", () => {
    const emptyResult = calculateProfileCompletion({ profile: {}, projects: [] });
    expect(emptyResult.percentage).toBe(0);
    expect(emptyResult.missingSections.length).toBeGreaterThan(0);

    const fullUser = {
      name: "Ruhani",
      email: "ruhani@example.com",
      projects: [{ id: 1, name: "NextOffer" }],
      profile: {
        name: "Ruhani",
        email: "ruhani@example.com",
        targetRole: "Frontend Developer",
        phone: "9876543210",
        about: "Passionate B.Tech CSE student building modern React web apps.",
        education: [{ id: "e1", degree: "B.Tech CSE", institution: "ABC College" }],
        skills: ["React", "JavaScript", "CSS3"],
        links: {
          github: "https://github.com/ruhani",
          linkedin: "https://linkedin.com/in/ruhani",
          portfolio: "https://ruhani.dev"
        }
      }
    };

    const fullResult = calculateProfileCompletion(fullUser);
    expect(fullResult.percentage).toBe(100);
    expect(fullResult.missingSections).toHaveLength(0);
    expect(fullResult.suggestions).toHaveLength(0);
  });
});
