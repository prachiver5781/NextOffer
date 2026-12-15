import {
  normalizeProject,
  filterAndSortProjects,
  calculateProjectStatistics,
  validateProjectForm
} from "../utils/projectUtils";

describe("projectUtils", () => {
  const sampleProjects = [
    normalizeProject({
      id: 1,
      name: "NextOffer Portal",
      technologies: "React, JavaScript, CSS",
      status: "Completed",
      shortDescription: "Career preparation platform with resume builder.",
      startDate: "2026-01-10",
      completionDate: "2026-03-01",
      includeInResume: true
    }),
    normalizeProject({
      id: 2,
      name: "Algo Visualizer",
      technologies: "TypeScript, React",
      status: "In Progress",
      shortDescription: "Interactive sorting and graph algorithm visualizer.",
      startDate: "2026-04-01",
      includeInResume: false
    }),
    normalizeProject({
      id: 3,
      name: "Cloud Note Sync",
      technologies: "Node.js, MongoDB",
      status: "Planned",
      shortDescription: "Offline-first markdown notes application.",
      startDate: "2026-05-01",
      includeInResume: true
    })
  ];

  test("searches projects by title", () => {
    const res = filterAndSortProjects(sampleProjects, { search: "algo" });
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe("Algo Visualizer");
  });

  test("filters projects by technology and status", () => {
    const reactOnly = filterAndSortProjects(sampleProjects, { technology: "React" });
    expect(reactOnly).toHaveLength(2);

    const inProgress = filterAndSortProjects(sampleProjects, { status: "In Progress" });
    expect(inProgress).toHaveLength(1);
    expect(inProgress[0].name).toBe("Algo Visualizer");
  });

  test("sorts projects by newest, oldest, and title", () => {
    const newest = filterAndSortProjects(sampleProjects, { sortBy: "newest" });
    expect(newest.map((p) => p.name)).toEqual([
      "Cloud Note Sync",
      "Algo Visualizer",
      "NextOffer Portal"
    ]);

    const oldest = filterAndSortProjects(sampleProjects, { sortBy: "oldest" });
    expect(oldest[0].name).toBe("NextOffer Portal");

    const alpha = filterAndSortProjects(sampleProjects, { sortBy: "title" });
    expect(alpha.map((p) => p.name)).toEqual([
      "Algo Visualizer",
      "Cloud Note Sync",
      "NextOffer Portal"
    ]);
  });

  test("calculates project statistics accurately", () => {
    const stats = calculateProjectStatistics(sampleProjects);
    expect(stats).toEqual({
      total: 3,
      completed: 1,
      inProgress: 1,
      planned: 1,
      includedInResume: 2
    });
  });

  test("validates project form fields and date ordering", () => {
    const bad = validateProjectForm({
      name: "",
      shortDescription: "short",
      technologies: "",
      startDate: "2026-05-10",
      completionDate: "2026-05-01",
      githubUrl: "invalid-url"
    });
    expect(bad.isValid).toBe(false);
    expect(bad.errors.name).toBeDefined();
    expect(bad.errors.shortDescription).toBeDefined();
    expect(bad.errors.technologies).toBeDefined();
    expect(bad.errors.completionDate).toBeDefined();
    expect(bad.errors.githubUrl).toBeDefined();
  });
});
