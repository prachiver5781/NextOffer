import { validateProjectUrl } from "./validationUtils";

export const PROJECT_STATUSES = ["Planned", "In Progress", "Completed"];

export const PROJECT_CATEGORIES = [
  "Full Stack",
  "Frontend",
  "Backend",
  "AI / ML",
  "Mobile App",
  "DSA / Systems",
  "Other"
];

export function parseTechnologies(technologies) {
  if (Array.isArray(technologies)) {
    return technologies.map((t) => String(t).trim()).filter(Boolean);
  }
  return String(technologies || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Normalizes legacy projects (Eval II) and new structured projects (Eval III) safely.
 */
export function normalizeProject(project = {}) {
  const status = PROJECT_STATUSES.includes(project.status) ? project.status : "Completed";
  const category = PROJECT_CATEGORIES.includes(project.category) ? project.category : "Full Stack";
  const title = (project.name || project.title || "").trim();
  const shortDescription = (project.shortDescription || project.description || "").trim();

  return {
    ...project,
    id: project.id ?? `proj_${Date.now()}`,
    name: title,
    title,
    shortDescription,
    description: shortDescription,
    detailedDescription: (project.detailedDescription || "").trim(),
    technologies: Array.isArray(project.technologies)
      ? project.technologies.join(", ")
      : String(project.technologies || "").trim(),
    category,
    githubUrl: (project.githubUrl || "").trim(),
    liveUrl: (project.liveUrl || "").trim(),
    status,
    startDate: project.startDate || "",
    completionDate: project.completionDate || "",
    keyFeatures: (project.keyFeatures || "").trim(),
    learningOutcomes: (project.learningOutcomes || "").trim(),
    includeInResume: project.includeInResume !== false,
    createdAt: project.createdAt || new Date().toISOString().slice(0, 10)
  };
}

export function normalizeProjectsList(projects) {
  if (!Array.isArray(projects)) return [];
  return projects.map(normalizeProject);
}

export function validateProjectForm(form = {}) {
  const errors = {};
  const title = (form.name || form.title || "").trim();
  const shortDesc = (form.shortDescription || form.description || "").trim();
  const techs = parseTechnologies(form.technologies);

  if (!title) {
    errors.name = "Project title is required.";
  } else if (title.length < 2) {
    errors.name = "Project title must be at least 2 characters.";
  }

  if (!shortDesc) {
    errors.shortDescription = "Short project description is required.";
  } else if (shortDesc.length < 10) {
    errors.shortDescription = "Please enter at least 10 characters describing the project.";
  }

  if (techs.length === 0) {
    errors.technologies = "Add at least one technology (comma-separated).";
  }

  if (form.githubUrl && form.githubUrl.trim()) {
    const ghCheck = validateProjectUrl(form.githubUrl, { platform: "github" });
    if (!ghCheck.isValid) {
      errors.githubUrl = ghCheck.error;
    }
  }

  if (form.liveUrl && form.liveUrl.trim()) {
    const liveCheck = validateProjectUrl(form.liveUrl, { platform: "general" });
    if (!liveCheck.isValid) {
      errors.liveUrl = liveCheck.error;
    }
  }

  if (form.startDate && form.completionDate && form.completionDate < form.startDate) {
    errors.completionDate = "Completion date cannot be earlier than start date.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function getAllProjectTechnologies(projects = []) {
  const techMap = new Map();
  for (const proj of projects) {
    for (const tech of parseTechnologies(proj.technologies)) {
      const key = tech.toLowerCase();
      if (!techMap.has(key)) {
        techMap.set(key, tech);
      }
    }
  }
  return Array.from(techMap.values()).sort((a, b) => a.localeCompare(b));
}

function getComparableDate(project) {
  const candidate =
    project.completionDate ||
    project.startDate ||
    project.createdAt ||
    "";
  const parsed = Date.parse(candidate);
  if (!Number.isNaN(parsed)) return parsed;
  if (typeof project.id === "number") return project.id;
  return 0;
}

/**
 * Searches, filters, and sorts projects cleanly without mutating the input array.
 */
export function filterAndSortProjects(
  projects = [],
  { search = "", technology = "All", status = "All", sortBy = "newest" } = {}
) {
  const normalized = normalizeProjectsList(projects);
  const query = search.trim().toLowerCase();
  const techFilter = technology.trim().toLowerCase();

  const filtered = normalized.filter((proj) => {
    if (query) {
      const titleMatch = (proj.name || "").toLowerCase().includes(query);
      if (!titleMatch) return false;
    }

    if (status !== "All" && proj.status !== status) {
      return false;
    }

    if (technology !== "All") {
      const techs = parseTechnologies(proj.technologies).map((t) => t.toLowerCase());
      if (!techs.includes(techFilter)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (sortBy === "oldest") {
      return getComparableDate(a) - getComparableDate(b);
    }
    if (sortBy === "title") {
      return (a.name || "").localeCompare(b.name || "");
    }
    // default newest
    return getComparableDate(b) - getComparableDate(a);
  });

  return sorted;
}

export function calculateProjectStatistics(projects = []) {
  const normalized = normalizeProjectsList(projects);
  let completed = 0;
  let inProgress = 0;
  let planned = 0;

  for (const p of normalized) {
    if (p.status === "Completed") completed += 1;
    else if (p.status === "In Progress") inProgress += 1;
    else if (p.status === "Planned") planned += 1;
  }

  return {
    total: normalized.length,
    completed,
    inProgress,
    planned,
    includedInResume: normalized.filter((p) => p.includeInResume).length
  };
}
