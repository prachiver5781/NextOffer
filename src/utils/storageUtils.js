import { getSubmissions } from "../submissionUtils";
import { roadmapData } from "../data/roadmapData";

/**
 * Returns local calendar date as YYYY-MM-DD (avoids UTC midnight drift).
 */
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const CAREER_STORAGE_SLUGS = {
  "Frontend Developer": "frontend_developer",
  "Backend Developer": "backend_developer",
  "Full-Stack Developer": "fullstack_developer",
  "Software Engineer": "software_engineer",
  "AI/ML Engineer": "aiml_engineer",
  "Data Analyst / Data Scientist": "data_analyst_data_scientist",
  "Cybersecurity Engineer": "cybersecurity_engineer"
};

export function getCareerStorageSlug(careerTitle = "") {
  if (CAREER_STORAGE_SLUGS[careerTitle]) {
    return CAREER_STORAGE_SLUGS[careerTitle];
  }
  return String(careerTitle)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function getUserIdentity(currentUser) {
  return (currentUser?.id || currentUser?.email || "guest")
    .toString()
    .trim()
    .toLowerCase();
}

/**
 * Safely reads and parses JSON from localStorage without throwing on corrupted data.
 */
export function safeReadJson(key, fallback) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined || raw === "") return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (
      fallback !== null &&
      typeof fallback === "object" &&
      !Array.isArray(fallback) &&
      (typeof parsed !== "object" || Array.isArray(parsed))
    ) {
      return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and writes JSON to localStorage.
 */
export function safeWriteJson(key, value) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds a deterministic per-user storage key so separate accounts never collide.
 */
export function getUserStorageKey(currentUser, prefix) {
  const identity = getUserIdentity(currentUser);
  return `nextoffer_${prefix}_${identity}`;
}

export function readUserScopedData(currentUser, prefix, fallback) {
  return safeReadJson(getUserStorageKey(currentUser, prefix), fallback);
}

export function writeUserScopedData(currentUser, prefix, value) {
  return safeWriteJson(getUserStorageKey(currentUser, prefix), value);
}

/**
 * Computes real cross-module metrics from existing NextOffer storage.
 */
export function readCrossModuleStats(currentUser) {
  const userSubs = Array.isArray(currentUser?.submissions) ? currentUser.submissions : [];
  const validSubs = userSubs.filter(
    (s) =>
      s &&
      (s.status === "Executed successfully" ||
        s.status === "Accepted" ||
        (Boolean(s.code) && s.status !== "Wrong Answer" && s.status !== "Compilation error" && s.status !== "Compilation Error" && s.status !== "Runtime error" && s.status !== "Runtime Error" && s.status !== "Execution unavailable" && s.status !== "Time Limit Exceeded"))
  );
  const uniqueQuestionIds = new Set(
    validSubs.map((s) => s.questionId || s.questionTitle).filter(Boolean)
  );
  const practiceSolvedCount = Math.max(
    uniqueQuestionIds.size,
    Number(currentUser?.profile?.stats?.problems) || 0
  );
  const validSubmissionsCount = validSubs.length;

  // Mock Interview attempts: read user-scoped first (includes safe legacy fallback)
  let mockInterviewsCompleted = 0;
  try {
    const sharedSubs = getSubmissions(currentUser, "interview");
    mockInterviewsCompleted = sharedSubs.filter(
      (item) => item && item.source === "Mock Interview" && Array.isArray(item.questions)
    ).length;
  } catch {
    mockInterviewsCompleted = 0;
  }

  // Roadmap completion: support per-user structured statuses as well as legacy arrays
  const identity = getUserIdentity(currentUser);
  const roleTitles = Object.keys(roadmapData?.roleDescriptions || {});
  const totalChecklist = (roadmapData?.placementChecklist || []).length;
  let bestRoadmapPercent = 0;
  let completedRoadmapsCount = 0;

  for (const title of roleTitles) {
    const slug = getCareerStorageSlug(title);
    const encodedTitle = encodeURIComponent(title);
    const userRoadmap =
      safeReadJson(`nextoffer_roadmap_${identity}_${slug}`, null) ||
      safeReadJson(`nextoffer_roadmap_${identity}_${encodedTitle}`, null);
    const legacyCareerKey = `nextoffer-career-${encodedTitle}`;

    const checklistDone = Array.isArray(userRoadmap?.checklist)
      ? userRoadmap.checklist
      : safeReadJson(`${legacyCareerKey}-checklist`, []);

    let topicsDoneCount = 0;
    if (userRoadmap?.topicStatuses && typeof userRoadmap.topicStatuses === "object") {
      topicsDoneCount = Object.values(userRoadmap.topicStatuses).filter((s) => s === "Completed").length;
    } else {
      const legacyTopicsDone = safeReadJson(`${legacyCareerKey}-topics`, []);
      topicsDoneCount = Array.isArray(legacyTopicsDone) ? legacyTopicsDone.length : 0;
    }

    const specialization = roadmapData?.specializations?.[title] || [];
    const totalTopics = [
      ...(roadmapData?.foundations || []),
      ...specialization
    ].reduce((acc, sem) => acc + (sem.topics?.length || 0), 0);

    const checklistPct = totalChecklist > 0
      ? Math.round((Math.min(checklistDone.length, totalChecklist) / totalChecklist) * 100)
      : 0;
    const topicPct = totalTopics > 0
      ? Math.round((Math.min(topicsDoneCount, totalTopics) / totalTopics) * 100)
      : 0;

    const combinedPct = totalTopics > 0
      ? Math.round((checklistPct + topicPct) / 2)
      : checklistPct;

    if (combinedPct > bestRoadmapPercent) {
      bestRoadmapPercent = combinedPct;
    }
    if ((totalChecklist > 0 && checklistDone.length >= totalChecklist) || (totalTopics > 0 && topicsDoneCount >= totalTopics)) {
      completedRoadmapsCount += 1;
    }
  }

  return {
    practiceSolvedCount,
    validSubmissionsCount,
    mockInterviewsCompleted,
    bestRoadmapPercent,
    completedRoadmapsCount
  };
}
