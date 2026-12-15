import { roadmapData } from "../data/roadmapData";
import {
  getCareerStorageSlug,
  getUserIdentity,
  readUserScopedData,
  safeReadJson,
  safeWriteJson,
  writeUserScopedData
} from "./storageUtils";
import { calculatePracticeAnalytics } from "./practiceUtils";
import { getSubmissions } from "../submissionUtils";

export const TOPIC_STATUSES = ["Not Started", "In Progress", "Completed"];
export { getCareerStorageSlug };

export function getActiveRoadmap(currentUser) {
  return readUserScopedData(currentUser, "active_roadmap", "");
}

export function setActiveRoadmap(currentUser, careerTitle) {
  return writeUserScopedData(currentUser, "active_roadmap", careerTitle || "");
}

export function getUserRoadmapStorageKey(currentUser, careerTitle) {
  const slug = getCareerStorageSlug(careerTitle);
  return `nextoffer_roadmap_${getUserIdentity(currentUser)}_${slug}`;
}

export function loadUserRoadmapProgress(currentUser, careerTitle) {
  const userKey = getUserRoadmapStorageKey(currentUser, careerTitle);
  const stored = safeReadJson(userKey, null);
  if (stored && typeof stored === "object") {
    return {
      checklist: Array.isArray(stored.checklist) ? stored.checklist : [],
      topicStatuses:
        stored.topicStatuses && typeof stored.topicStatuses === "object"
          ? stored.topicStatuses
          : {}
    };
  }

  // Safely migrate older URI-encoded roadmap key into the clean snake_case identifier key
  const legacyEncodedKey = `nextoffer_roadmap_${getUserIdentity(currentUser)}_${encodeURIComponent(careerTitle)}`;
  if (legacyEncodedKey !== userKey) {
    const legacyUserStored = safeReadJson(legacyEncodedKey, null);
    if (legacyUserStored && typeof legacyUserStored === "object") {
      const migrated = {
        checklist: Array.isArray(legacyUserStored.checklist) ? legacyUserStored.checklist : [],
        topicStatuses:
          legacyUserStored.topicStatuses && typeof legacyUserStored.topicStatuses === "object"
            ? legacyUserStored.topicStatuses
            : {}
      };
      safeWriteJson(userKey, migrated);
      try {
        window.localStorage?.removeItem(legacyEncodedKey);
      } catch {
        /* ignore cleanup errors */
      }
      return migrated;
    }
  }

  // Fallback to older global keys if user has no per-user record yet
  const legacyPrefix = `nextoffer-career-${encodeURIComponent(careerTitle)}`;
  const legacyChecklist = safeReadJson(`${legacyPrefix}-checklist`, []);
  const legacyTopics = safeReadJson(`${legacyPrefix}-topics`, []);
  const topicStatuses = {};
  for (const tId of legacyTopics) {
    topicStatuses[tId] = "Completed";
  }

  return {
    checklist: Array.isArray(legacyChecklist) ? legacyChecklist : [],
    topicStatuses
  };
}

export function saveUserRoadmapProgress(currentUser, careerTitle, progress) {
  return safeWriteJson(getUserRoadmapStorageKey(currentUser, careerTitle), progress);
}

export function resetUserRoadmapProgress(currentUser, careerTitle) {
  const empty = { checklist: [], topicStatuses: {} };
  saveUserRoadmapProgress(currentUser, careerTitle, empty);
  return empty;
}

export function getAllTopicsForCareer(careerTitle) {
  const specialization = roadmapData?.specializations?.[careerTitle] || [];
  const semesters = [...(roadmapData?.foundations || []), ...specialization];
  return semesters.flatMap((sem) =>
    (sem.topics || []).map((t) => ({
      id: `${sem.semester}-${t.name}`,
      name: t.name,
      why: t.why,
      practice: t.practice,
      semester: sem.semester,
      semesterTitle: sem.title,
      prerequisites: sem.prerequisites
    }))
  );
}

export function calculateRoadmapStats(careerTitle, progressData = {}) {
  const allTopics = getAllTopicsForCareer(careerTitle);
  const statuses = progressData?.topicStatuses || {};
  const checklistDone = Array.isArray(progressData?.checklist) ? progressData.checklist : [];
  const totalChecklist = (roadmapData?.placementChecklist || []).length;

  let completedCount = 0;
  let inProgressCount = 0;
  for (const t of allTopics) {
    const status = statuses[t.id] || "Not Started";
    if (status === "Completed") completedCount += 1;
    else if (status === "In Progress") inProgressCount += 1;
  }

  const remainingCount = Math.max(0, allTopics.length - completedCount);
  const topicPercent = allTopics.length > 0 ? Math.round((completedCount / allTopics.length) * 100) : 0;
  const checklistPercent =
    totalChecklist > 0 ? Math.round((Math.min(checklistDone.length, totalChecklist) / totalChecklist) * 100) : 0;

  const nextTopic =
    allTopics.find((t) => (statuses[t.id] || "Not Started") === "In Progress") ||
    allTopics.find((t) => (statuses[t.id] || "Not Started") !== "Completed") ||
    null;

  const currentStage =
    topicPercent === 100
      ? "Placement Ready"
      : nextTopic
      ? `Semester ${nextTopic.semester}: ${nextTopic.semesterTitle}`
      : "Foundations";

  return {
    totalTopics: allTopics.length,
    completedCount,
    inProgressCount,
    remainingCount,
    topicPercent,
    checklistPercent,
    overallPercent: allTopics.length > 0 ? Math.round((topicPercent + checklistPercent) / 2) : checklistPercent,
    currentStage,
    nextTopic
  };
}

export function categorizeResource(resource = {}) {
  const label = (resource.label || "").toLowerCase();
  const url = (resource.url || "").toLowerCase();
  if (/docs|mdn|handbook|guide|postgresql|react\.dev|typescriptlang|owasp/.test(label + url)) {
    return "Documentation";
  }
  if (/leetcode|mentor|visualgo|sqlbolt|skills\.github/.test(label + url)) {
    return "Practice";
  }
  if (/interview|roadmap\.sh/.test(label + url)) {
    return "Interview Preparation";
  }
  return "Tutorials";
}

/**
 * Generates rule-based personalized learning suggestions from roadmap state, practice weak topics, and interviews.
 */
export function getPersonalizedRoadmapSuggestions(careerTitle, progressData, currentUser) {
  const suggestions = [];
  const stats = calculateRoadmapStats(careerTitle, progressData);

  if (stats.nextTopic) {
    suggestions.push({
      id: "next_topic",
      text: `Next recommended topic: "${stats.nextTopic.name}" (${stats.nextTopic.semesterTitle}).`,
      target: null
    });
  }

  const practiceAnalytics = calculatePracticeAnalytics(currentUser?.submissions || []);
  if (practiceAnalytics.weakTopics.length > 0) {
    const weak = practiceAnalytics.weakTopics[0];
    suggestions.push({
      id: "weak_practice",
      text: `Revise ${weak.topic} concepts—your recent practice accuracy in ${weak.topic} is ${weak.accuracy}%.`,
      target: "/topics"
    });
  }

  const interviews = getSubmissions(currentUser, "interview");
  const weakInterviewCategories = [];
  for (const attempt of interviews) {
    if (Array.isArray(attempt.weakTopics)) {
      weakInterviewCategories.push(...attempt.weakTopics);
    }
  }
  if (weakInterviewCategories.length > 0) {
    const uniqueCat = weakInterviewCategories[0];
    suggestions.push({
      id: "weak_interview",
      text: `Review ${uniqueCat} topics flagged for revision in your recent Mock Interview.`,
      target: "/mock-interview"
    });
  }

  if (stats.checklistPercent < 50) {
    suggestions.push({
      id: "checklist",
      text: "Complete your Placement Checklist items below to track resume and interview readiness.",
      target: null
    });
  }

  return suggestions;
}
