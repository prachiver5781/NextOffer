import { evaluateBadges, syncPersistedBadges } from "../utils/badgeUtils";

describe("badgeUtils", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("unlocks badges accurately based on real user conditions", () => {
    const today = new Date().toISOString().split("T")[0];
    const activeDates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split("T")[0];
    });
    expect(activeDates).toContain(today);

    const user = {
      id: "u1",
      name: "Ruhani",
      email: "ruhani@college.edu",
      activeDates,
      submissions: Array.from({ length: 10 }, (_, idx) => ({
        id: `sub_${idx}`,
        questionId: `q_${idx}`,
        status: "Executed successfully"
      })),
      projects: [
        { id: 1, name: "P1", technologies: "React", shortDescription: "Built P1 project with tests.", status: "Completed", includeInResume: true },
        { id: 2, name: "P2", technologies: "Node", shortDescription: "Built P2 API server.", status: "Completed", includeInResume: true },
        { id: 3, name: "P3", technologies: "SQL", shortDescription: "Built P3 database tool.", status: "Completed", includeInResume: true }
      ],
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        targetRole: "Full Stack Developer",
        phone: "9876543210",
        about: "Dedicated computer science student preparing for software engineering interviews.",
        education: [{ id: "e1", degree: "B.Tech CSE", institution: "ABC College" }],
        skills: ["React", "JavaScript", "Python", "SQL", "Git"],
        links: {
          github: "https://github.com/ruhani",
          linkedin: "https://linkedin.com/in/ruhani",
          portfolio: "https://ruhani.dev"
        }
      }
    };

    const badges = evaluateBadges(user);
    const byId = Object.fromEntries(badges.map((b) => [b.id, b]));

    expect(byId.profile_ready.isUnlocked).toBe(true);
    expect(byId.first_project.isUnlocked).toBe(true);
    expect(byId.project_builder.isUnlocked).toBe(true);
    expect(byId.skill_explorer.isUnlocked).toBe(true);
    expect(byId.resume_ready.isUnlocked).toBe(true);
    expect(byId.coding_starter.isUnlocked).toBe(true);
    expect(byId.problem_solver.isUnlocked).toBe(true);
    expect(byId.consistent_learner.isUnlocked).toBe(true);
    expect(byId.interview_ready.isUnlocked).toBe(false);
    expect(byId.roadmap_achiever.isUnlocked).toBe(false);
  });

  test("prevents duplicate persisted badge entries across repeated sync calls", () => {
    const user = {
      id: "u1",
      name: "Ruhani",
      email: "ruhani@college.edu",
      projects: [{ id: 1, name: "P1", status: "Completed" }],
      unlockedBadges: [
        { id: "first_project", name: "First Project", unlockedAt: "2026-01-01T00:00:00.000Z" },
        { id: "first_project", name: "First Project", unlockedAt: "2026-01-01T00:00:00.000Z" }
      ],
      profile: { skills: ["React", "JS", "CSS", "HTML", "Git"] }
    };

    const result = syncPersistedBadges(user);
    const firstProjectEntries = result.nextPersisted.filter((b) => b.id === "first_project");
    expect(firstProjectEntries).toHaveLength(1);
    expect(firstProjectEntries[0].unlockedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(result.hasNewUnlocks).toBe(true); // skill_explorer newly unlocked
  });
});
