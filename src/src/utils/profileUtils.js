import { isValidPhone } from "./validationUtils";

export const SKILL_CATEGORIES = [
  "Programming Languages",
  "Frontend Development",
  "Backend Development",
  "Databases",
  "Tools and Technologies",
  "AI and Machine Learning",
  "Soft Skills"
];

export const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const CATEGORY_HINTS = {
  "Programming Languages": ["javascript", "typescript", "python", "java", "c++", "c#", "c", "go", "rust", "dsa", "kotlin", "swift"],
  "Frontend Development": ["react", "html", "html5", "css", "css3", "tailwind", "next.js", "redux", "vue", "angular", "vite"],
  "Backend Development": ["node", "node.js", "express", "spring", "django", "flask", "fastapi", "rest", "graphql"],
  "Databases": ["sql", "mysql", "postgresql", "mongodb", "redis", "firebase", "sqlite", "oracle"],
  "Tools and Technologies": ["git", "github", "docker", "linux", "aws", "kubernetes", "jest", "ci/cd", "postman", "vs code"],
  "AI and Machine Learning": ["machine learning", "deep learning", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn", "nlp", "llm"],
  "Soft Skills": ["communication", "teamwork", "leadership", "problem solving", "time management", "presentation"]
};

export function inferSkillCategory(skillName = "") {
  const lower = String(skillName).trim().toLowerCase();
  if (!lower) return "Tools and Technologies";
  const tokens = lower.split(/[\s,()/-]+/).filter(Boolean);

  for (const [category, keywords] of Object.entries(CATEGORY_HINTS)) {
    const matched = keywords.some((kw) => {
      if (lower === kw || tokens.includes(kw)) return true;
      // Avoid substring false positives for short tokens like "c" or "go" (e.g. "react", "mongodb")
      if (kw.length <= 3) return false;
      return lower.includes(kw);
    });
    if (matched) {
      return category;
    }
  }
  return "Tools and Technologies";
}

/**
 * Normalizes legacy string[] or structured skill objects into a deduplicated structured array.
 */
export function normalizeSkills(rawSkills) {
  if (!Array.isArray(rawSkills)) return [];
  const seen = new Set();
  const normalized = [];

  rawSkills.forEach((item, index) => {
    const name = typeof item === "string" ? item.trim() : String(item?.name || "").trim();
    if (!name) return;

    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const category =
      typeof item === "object" && SKILL_CATEGORIES.includes(item.category)
        ? item.category
        : inferSkillCategory(name);

    const level =
      typeof item === "object" && SKILL_LEVELS.includes(item.level)
        ? item.level
        : "Intermediate";

    const syncToResume =
      typeof item === "object" && typeof item.syncToResume === "boolean"
        ? item.syncToResume
        : true;

    const id =
      typeof item === "object" && item.id
        ? item.id
        : `skill_${key.replace(/[^a-z0-9]+/g, "_")}_${index}`;

    normalized.push({ id, name, category, level, syncToResume });
  });

  return normalized;
}

export function getSkillNames(rawSkills) {
  return normalizeSkills(rawSkills).map((s) => s.name);
}

/**
 * Adds a skill while preventing empty strings and case-insensitive duplicates.
 */
export function addSkillToList(existingSkills, candidate) {
  const list = normalizeSkills(existingSkills);
  const name = String(candidate?.name || "").trim();

  if (!name) {
    return { ok: false, error: "Skill name cannot be empty.", skills: list };
  }

  const exists = list.some((s) => s.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    return { ok: false, error: `"${name}" is already in your skills list.`, skills: list };
  }

  const category = SKILL_CATEGORIES.includes(candidate?.category)
    ? candidate.category
    : inferSkillCategory(name);
  const level = SKILL_LEVELS.includes(candidate?.level)
    ? candidate.level
    : "Intermediate";

  const nextSkill = {
    id: `skill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    category,
    level,
    syncToResume: candidate?.syncToResume !== false
  };

  return { ok: true, error: "", skills: [...list, nextSkill], added: nextSkill };
}

/**
 * Updates an existing skill while preventing duplicate names.
 */
export function updateSkillInList(existingSkills, skillId, updates) {
  const list = normalizeSkills(existingSkills);
  const nextName = String(updates?.name || "").trim();

  if (!nextName) {
    return { ok: false, error: "Skill name cannot be empty.", skills: list };
  }

  const duplicate = list.some(
    (s) => s.id !== skillId && s.name.toLowerCase() === nextName.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `"${nextName}" already exists in your skills.`, skills: list };
  }

  const updated = list.map((skill) =>
    skill.id === skillId
      ? {
          ...skill,
          name: nextName,
          category: SKILL_CATEGORIES.includes(updates?.category) ? updates.category : skill.category,
          level: SKILL_LEVELS.includes(updates?.level) ? updates.level : skill.level,
          syncToResume:
            typeof updates?.syncToResume === "boolean" ? updates.syncToResume : skill.syncToResume
        }
      : skill
  );

  return { ok: true, error: "", skills: updated };
}

export function removeSkillFromList(existingSkills, skillId) {
  return normalizeSkills(existingSkills).filter((s) => s.id !== skillId);
}

/**
 * Dynamically calculates profile completion percentage, completed sections, missing fields, and suggestions.
 */
export function calculateProfileCompletion(user) {
  const profile = user?.profile || {};
  const links = profile.links || {};
  const skills = normalizeSkills(profile.skills);
  const education = Array.isArray(profile.education) ? profile.education : [];
  const projects = Array.isArray(user?.projects) ? user.projects : [];

  const checklist = [
    {
      id: "name",
      label: "Full Name",
      isComplete: Boolean((profile.name || user?.name || "").trim()),
      weight: 10,
      tip: "Add your full name so recruiters can identify you."
    },
    {
      id: "targetRole",
      label: "Target Job Role",
      isComplete: Boolean((profile.targetRole || profile.title || "").trim().length > 3),
      weight: 10,
      tip: "Set your target job role (e.g. Full Stack Developer)."
    },
    {
      id: "email",
      label: "Email Address",
      isComplete: Boolean((profile.email || user?.email || "").trim()),
      weight: 10,
      tip: "Add a valid contact email address."
    },
    {
      id: "phone",
      label: "Phone Number",
      isComplete: Boolean(profile.phone && String(profile.phone).trim() && isValidPhone(profile.phone)),
      weight: 10,
      tip: "Add a valid 10-digit mobile number for placement drives."
    },
    {
      id: "about",
      label: "Professional Bio",
      isComplete: Boolean(profile.about && profile.about.trim().length >= 20),
      weight: 10,
      tip: "Write a concise bio (at least 20 characters)."
    },
    {
      id: "education",
      label: "Education Details",
      isComplete: education.length >= 1 && Boolean(education[0]?.degree && education[0]?.institution),
      weight: 10,
      tip: "Add your current degree and college/university."
    },
    {
      id: "skills",
      label: "Technical Skills (3+)",
      isComplete: skills.length >= 3,
      weight: 15,
      tip: "Add at least 3 technical skills with proficiency levels."
    },
    {
      id: "github",
      label: "GitHub Profile",
      isComplete: Boolean(links.github && links.github.trim()),
      weight: 10,
      tip: "Connect your GitHub profile to showcase repositories."
    },
    {
      id: "linkedin",
      label: "LinkedIn Profile",
      isComplete: Boolean(links.linkedin && links.linkedin.trim()),
      weight: 10,
      tip: "Add your LinkedIn profile URL."
    },
    {
      id: "portfolioOrProject",
      label: "Portfolio / Shipped Project",
      isComplete: Boolean((links.portfolio && links.portfolio.trim()) || projects.length >= 1),
      weight: 5,
      tip: "Add a portfolio website or at least 1 project."
    }
  ];

  const completedSections = checklist.filter((item) => item.isComplete);
  const missingSections = checklist.filter((item) => !item.isComplete);
  const totalScore = completedSections.reduce((sum, item) => sum + item.weight, 0);

  return {
    percentage: Math.min(100, Math.round(totalScore)),
    completedCount: completedSections.length,
    totalCount: checklist.length,
    completedSections,
    missingSections,
    suggestions: missingSections.map((item) => ({
      id: item.id,
      label: item.label,
      tip: item.tip,
      weight: item.weight
    }))
  };
}
