import { normalizeSkills } from "./profileUtils";
import { normalizeProjectsList, parseTechnologies } from "./projectUtils";
import {
  isValidEmail,
  validateEmail,
  validatePhone,
  validateName,
  validateGitHubUrl,
  validateLinkedInUrl,
  validateProjectUrl,
  validateEducation,
  validatePlatformLink
} from "./validationUtils";

export const RESUME_TEMPLATES = [
  {
    id: "classic",
    name: "Classic",
    subtitle: "Traditional single-column ATS-friendly layout for campus placements."
  },
  {
    id: "modern",
    name: "Modern",
    subtitle: "Clean contemporary layout with refined typography and visual hierarchy."
  }
];

function cloneEducation(list = []) {
  return Array.isArray(list)
    ? list.map((item, idx) => ({
        id: item.id || `edu_${idx}_${Date.now()}`,
        degree: item.degree || "",
        specialization: item.specialization || "",
        institution: item.institution || "",
        batch: item.batch || "",
        year: item.year || "",
        score: item.score || ""
      }))
    : [];
}

function cloneExperience(list = []) {
  return Array.isArray(list)
    ? list.map((item, idx) => ({
        id: item.id || `exp_${idx}_${Date.now()}`,
        role: item.role || "",
        company: item.company || "",
        duration: item.duration || "",
        location: item.location || "",
        description: item.description || ""
      }))
    : [];
}

function cloneCertifications(list = []) {
  return Array.isArray(list)
    ? list.map((item, idx) => ({
        id: item.id || `cert_${idx}_${Date.now()}`,
        name: item.name || "",
        issuer: item.issuer || "",
        year: item.year || "",
        link: item.link || ""
      }))
    : [];
}

function cloneAchievements(list = []) {
  return Array.isArray(list)
    ? list.map((item, idx) => ({
        id: item.id || `ach_${idx}_${Date.now()}`,
        title: item.title || "",
        organization: item.organization || "",
        year: item.year || "",
        description: item.description || "",
        includeInResume: item.includeInResume !== false
      }))
    : [];
}

/**
 * Builds initial independent resume state populated from user's Profile.
 */
export function buildInitialResumeFromProfile(currentUser) {
  const profile = currentUser?.profile || {};
  const links = profile.links || {};

  return {
    template: "classic",
    personal: {
      name: (profile.name || currentUser?.name || "").trim(),
      headline: (profile.targetRole || profile.title || "").trim(),
      email: (profile.email || currentUser?.email || "").trim(),
      phone: (profile.phone || "").trim(),
      location: (profile.location || "").trim(),
      summary: (profile.about || "").trim()
    },
    links: {
      github: (links.github || "").trim(),
      linkedin: (links.linkedin || "").trim(),
      leetcode: (links.leetcode || "").trim(),
      hackerrank: (links.hackerrank || "").trim(),
      portfolio: (links.portfolio || "").trim()
    },
    education: cloneEducation(profile.education),
    experience: cloneExperience(profile.experience),
    certifications: cloneCertifications(profile.certifications),
    achievements: cloneAchievements(profile.achievements),
    customSkills: [],
    editedFields: {
      name: false,
      headline: false,
      email: false,
      phone: false,
      location: false,
      summary: false,
      links: false,
      education: false
    }
  };
}

/**
 * Safely normalizes stored resume data with fallback to profile defaults.
 */
export function normalizeResumeData(rawResume, currentUser) {
  const base = buildInitialResumeFromProfile(currentUser);
  if (!rawResume || typeof rawResume !== "object") {
    return base;
  }

  return {
    template: rawResume.template === "modern" ? "modern" : "classic",
    personal: {
      ...base.personal,
      ...(rawResume.personal || {})
    },
    links: {
      ...base.links,
      ...(rawResume.links || {})
    },
    education: Array.isArray(rawResume.education)
      ? cloneEducation(rawResume.education)
      : base.education,
    experience: Array.isArray(rawResume.experience)
      ? cloneExperience(rawResume.experience)
      : base.experience,
    certifications: Array.isArray(rawResume.certifications)
      ? cloneCertifications(rawResume.certifications)
      : base.certifications,
    achievements: Array.isArray(rawResume.achievements)
      ? cloneAchievements(rawResume.achievements)
      : base.achievements,
    customSkills: Array.isArray(rawResume.customSkills)
      ? rawResume.customSkills.map((s) => String(s).trim()).filter(Boolean)
      : [],
    editedFields: {
      ...base.editedFields,
      ...(rawResume.editedFields || {})
    }
  };
}

/**
 * Synchronizes updated Profile data into Resume without overwriting intentional manual resume edits.
 */
export function syncResumeFromProfile(currentResume, currentUser) {
  const resume = normalizeResumeData(currentResume, currentUser);
  const profile = currentUser?.profile || {};
  const profileLinks = profile.links || {};
  const edited = resume.editedFields || {};

  const syncedFields = [];
  const preservedFields = [];

  const nextPersonal = { ...resume.personal };
  const fieldMap = [
    {
      key: "name",
      label: "Name",
      profileVal: (profile.name || currentUser?.name || "").trim(),
      isValid: (v) => validateName(v, { required: true }).isValid
    },
    {
      key: "headline",
      label: "Target Role",
      profileVal: (profile.targetRole || profile.title || "").trim(),
      isValid: (v) => Boolean(v)
    },
    {
      key: "email",
      label: "Email",
      profileVal: (profile.email || currentUser?.email || "").trim(),
      isValid: (v) => validateEmail(v, { required: true }).isValid
    },
    {
      key: "phone",
      label: "Phone",
      profileVal: (profile.phone || "").trim(),
      isValid: (v) => validatePhone(v, { required: false }).isValid
    },
    {
      key: "location",
      label: "Location",
      profileVal: (profile.location || "").trim(),
      isValid: (v) => Boolean(v)
    },
    {
      key: "summary",
      label: "Summary",
      profileVal: (profile.about || "").trim(),
      isValid: (v) => v.length <= 600
    }
  ];

  for (const { key, label, profileVal, isValid } of fieldMap) {
    if (profileVal && !isValid(profileVal)) {
      continue;
    }
    if (!edited[key] || !nextPersonal[key]) {
      if (profileVal && nextPersonal[key] !== profileVal) {
        nextPersonal[key] = profileVal;
        syncedFields.push(label);
      }
    } else if (profileVal && nextPersonal[key] !== profileVal) {
      preservedFields.push(label);
    }
  }

  let nextLinks = { ...resume.links };
  if (!edited.links) {
    const candidateLinks = {
      github: (profileLinks.github || "").trim(),
      linkedin: (profileLinks.linkedin || "").trim(),
      leetcode: (profileLinks.leetcode || "").trim(),
      hackerrank: (profileLinks.hackerrank || "").trim(),
      portfolio: (profileLinks.portfolio || "").trim()
    };
    const updatedLinks = {
      github: validateGitHubUrl(candidateLinks.github).isValid ? candidateLinks.github : nextLinks.github || "",
      linkedin: validateLinkedInUrl(candidateLinks.linkedin).isValid ? candidateLinks.linkedin : nextLinks.linkedin || "",
      leetcode: validatePlatformLink("leetcode", candidateLinks.leetcode).isValid ? candidateLinks.leetcode : nextLinks.leetcode || "",
      hackerrank: validatePlatformLink("hackerrank", candidateLinks.hackerrank).isValid ? candidateLinks.hackerrank : nextLinks.hackerrank || "",
      portfolio: validatePlatformLink("portfolio", candidateLinks.portfolio).isValid ? candidateLinks.portfolio : nextLinks.portfolio || ""
    };
    if (JSON.stringify(updatedLinks) !== JSON.stringify(nextLinks)) {
      nextLinks = updatedLinks;
      syncedFields.push("Links");
    }
  } else {
    preservedFields.push("Links");
  }

  let nextEducation = resume.education;
  const validProfileEducation = Array.isArray(profile.education)
    ? profile.education.filter((edu) => validateEducation(edu, { requireCore: true }).isValid)
    : [];
  if ((!edited.education || resume.education.length === 0) && validProfileEducation.length > 0) {
    nextEducation = cloneEducation(validProfileEducation);
    syncedFields.push("Education");
  } else if (edited.education) {
    preservedFields.push("Education");
  }

  return {
    resume: {
      ...resume,
      personal: nextPersonal,
      links: nextLinks,
      education: nextEducation
    },
    syncedFields,
    preservedFields
  };
}

/**
 * Resolves the complete render-ready resume view (combining resumeData, synced skills, selected projects, and selected achievements).
 */
export function resolveResumeForPreview(resumeData, currentUser) {
  const resume = normalizeResumeData(resumeData, currentUser);
  const profileSkills = normalizeSkills(currentUser?.profile?.skills || [])
    .filter((s) => s.syncToResume !== false)
    .map((s) => s.name);

  const seenSkills = new Set(profileSkills.map((s) => s.toLowerCase()));
  const combinedSkills = [...profileSkills];
  for (const extra of resume.customSkills || []) {
    if (!seenSkills.has(extra.toLowerCase())) {
      seenSkills.add(extra.toLowerCase());
      combinedSkills.push(extra);
    }
  }

  const allProjects = normalizeProjectsList(currentUser?.projects || []);
  const selectedProjects = allProjects.filter((p) => p.includeInResume !== false);

  // Only include explicitly user-added professional achievements marked includeInResume
  const selectedAchievements = (resume.achievements || []).filter(
    (a) => a && a.title && a.includeInResume !== false
  );

  return {
    ...resume,
    skills: combinedSkills,
    projects: selectedProjects,
    selectedAchievements
  };
}

/**
 * Validates personal info & links inside the Resume Builder.
 */
export function validateResumePersonal(personal = {}, links = {}) {
  const errors = {};

  const nameCheck = validateName(personal.name || "");
  if (!nameCheck.isValid) {
    errors.name = nameCheck.error;
  }

  const emailCheck = validateEmail(personal.email || "", { required: true });
  if (!emailCheck.isValid) {
    errors.email = emailCheck.error;
  }

  const phoneCheck = validatePhone(personal.phone || "", { required: false });
  if (!phoneCheck.isValid) {
    errors.phone = phoneCheck.error;
  }

  if (links.github && links.github.trim()) {
    const ghCheck = validateGitHubUrl(links.github);
    if (!ghCheck.isValid) errors.github = ghCheck.error;
  }
  if (links.linkedin && links.linkedin.trim()) {
    const liCheck = validateLinkedInUrl(links.linkedin);
    if (!liCheck.isValid) errors.linkedin = liCheck.error;
  }

  for (const key of ["leetcode", "hackerrank", "portfolio"]) {
    const val = links[key];
    if (val && val.trim()) {
      const check = validatePlatformLink(key, val);
      if (!check.isValid) {
        errors[key] = check.message;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateCertificationEntry(cert = {}) {
  const errors = {};
  if (!cert.name || !cert.name.trim()) errors.name = "Certification title is required.";
  if (!cert.issuer || !cert.issuer.trim()) errors.issuer = "Issuing organization is required.";
  if (cert.year && cert.year.trim() && !/^\d{4}$/.test(cert.year.trim())) {
    errors.year = "Enter a valid 4-digit year (e.g. 2026).";
  }
  if (cert.link && cert.link.trim()) {
    const urlCheck = validateProjectUrl(cert.link);
    if (!urlCheck.isValid) {
      errors.link = urlCheck.error;
    }
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Calculates a dynamic Resume Completeness Score (0-100) without penalizing students for optional sections.
 */
export function calculateResumeScore(resolvedResume) {
  if (!resolvedResume) {
    return {
      score: 0,
      completedSections: [],
      missingSections: ["Personal Info", "Summary", "Education", "Technical Skills", "Projects", "Links"],
      suggestions: []
    };
  }

  const p = resolvedResume.personal || {};
  const links = resolvedResume.links || {};
  const education = resolvedResume.education || [];
  const skills = resolvedResume.skills || [];
  const projects = resolvedResume.projects || [];
  const experience = resolvedResume.experience || [];
  const certifications = resolvedResume.certifications || [];
  const achievements = resolvedResume.selectedAchievements || [];

  let score = 0;
  const completedSections = [];
  const missingSections = [];

  // 1. Personal Info (20 pts)
  let personalPts = 0;
  if (p.name && p.name.trim()) personalPts += 8;
  if (p.email && isValidEmail(p.email)) personalPts += 7;
  if ((p.phone && p.phone.trim()) || (p.location && p.location.trim())) personalPts += 5;
  score += personalPts;
  if (personalPts >= 15) {
    completedSections.push("Personal Information");
  } else {
    missingSections.push("Personal Information (Name, Email & Contact)");
  }

  // 2. Professional Summary (15 pts)
  if (p.summary && p.summary.trim().length >= 30) {
    score += 15;
    completedSections.push("Professional Summary");
  } else {
    if (p.summary && p.summary.trim().length > 0) score += 7;
    missingSections.push("Professional Summary");
  }

  // 3. Education (20 pts)
  const hasValidEdu = education.some((e) => e.degree?.trim() && e.institution?.trim());
  if (hasValidEdu) {
    score += 20;
    completedSections.push("Education");
  } else {
    missingSections.push("Education Details");
  }

  // 4. Technical Skills (15 pts)
  if (skills.length >= 3) {
    score += 15;
    completedSections.push("Technical Skills");
  } else if (skills.length > 0) {
    score += 8;
    missingSections.push("Technical Skills (3+ recommended)");
  } else {
    missingSections.push("Technical Skills");
  }

  // 5. Projects (20 pts)
  const validProjects = projects.filter(
    (proj) => (proj.name || proj.title)?.trim() && (proj.shortDescription || proj.description)?.trim()
  );
  if (validProjects.length >= 2) {
    score += 20;
    completedSections.push("Projects");
  } else if (validProjects.length === 1) {
    score += 15;
    completedSections.push("Projects (1 added)");
  } else {
    missingSections.push("Projects");
  }

  // 6. Professional Links (10 pts)
  const activeLinks = [links.github, links.linkedin, links.portfolio, links.leetcode, links.hackerrank]
    .filter((v) => v && v.trim());
  if (activeLinks.length >= 2) {
    score += 10;
    completedSections.push("Professional Links");
  } else if (activeLinks.length === 1) {
    score += 6;
    completedSections.push("Professional Links (1 added)");
  } else {
    missingSections.push("Professional Links (GitHub / LinkedIn)");
  }

  // Optional sections noted when present (no penalty when absent)
  if (experience.length > 0) completedSections.push("Work Experience / Internships");
  if (certifications.length > 0) completedSections.push("Certifications");
  if (achievements.length > 0) completedSections.push("Achievements");

  const suggestions = getResumeImprovementSuggestions(resolvedResume);

  return {
    score: Math.min(100, Math.round(score)),
    completedSections,
    missingSections,
    suggestions
  };
}

/**
 * Generates simple rule-based improvement suggestions based on actual resume content.
 */
export function getResumeImprovementSuggestions(resolvedResume) {
  if (!resolvedResume) return [];
  const suggestions = [];
  const p = resolvedResume.personal || {};
  const links = resolvedResume.links || {};
  const education = resolvedResume.education || [];
  const skills = resolvedResume.skills || [];
  const projects = resolvedResume.projects || [];

  if (!p.summary || p.summary.trim().length < 30) {
    suggestions.push({
      id: "summary",
      priority: "high",
      text: "Add a 2–3 sentence professional summary highlighting your target role and technical strengths."
    });
  }

  if (!p.phone?.trim() || !p.location?.trim()) {
    suggestions.push({
      id: "contact",
      priority: "medium",
      text: "Include both a phone number and city/location so recruiters can reach you easily."
    });
  }

  if (!education.some((e) => e.degree?.trim() && e.institution?.trim())) {
    suggestions.push({
      id: "education",
      priority: "high",
      text: "Complete your education details including degree, institution, and graduation year."
    });
  }

  if (skills.length < 4) {
    suggestions.push({
      id: "skills",
      priority: "high",
      text: "Include at least 4–6 relevant technical skills (languages, frameworks, databases, tools)."
    });
  }

  if (projects.length === 0) {
    suggestions.push({
      id: "projects",
      priority: "high",
      text: "Add or select at least 1–2 projects in the Projects section to showcase hands-on work."
    });
  } else {
    const needsBetterDesc = projects.some(
      (proj) => (proj.shortDescription || proj.description || "").trim().length < 40
    );
    if (needsBetterDesc) {
      suggestions.push({
        id: "project_desc",
        priority: "medium",
        text: "Expand short project descriptions to clearly explain what you built and the technologies used."
      });
    }

    const hasMeasurable = projects.some((proj) =>
      /\d+%|\d+\s*(users|ms|x|requests|students|tests)|\b(improved|reduced|increased|built|automated)\b/i.test(
        `${proj.shortDescription || proj.description || ""} ${proj.learningOutcomes || ""}`
      )
    );
    if (!hasMeasurable) {
      suggestions.push({
        id: "outcomes",
        priority: "low",
        text: "Include measurable project outcomes or action verbs (e.g. 'Reduced load time by 30%')."
      });
    }
  }

  if (!links.github?.trim() || !links.linkedin?.trim()) {
    suggestions.push({
      id: "links",
      priority: "medium",
      text: "Add both GitHub and LinkedIn profile URLs in your professional links."
    });
  }

  return suggestions;
}

export function formatTechnologiesSummary(technologies) {
  return parseTechnologies(technologies).join(", ");
}
