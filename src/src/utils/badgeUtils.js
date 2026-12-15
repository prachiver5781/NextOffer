import { calculateStreak } from "../hooks";
import { calculateProfileCompletion, normalizeSkills } from "./profileUtils";
import { normalizeProjectsList } from "./projectUtils";
import {
  normalizeResumeData,
  resolveResumeForPreview,
  calculateResumeScore
} from "./resumeUtils";
import { readCrossModuleStats } from "./storageUtils";

/**
 * Evaluates all verifiable user badges from actual user & application data.
 * Never invents fake achievements.
 */
export function evaluateBadges(currentUser) {
  if (!currentUser) return [];

  const profileCompletion = calculateProfileCompletion(currentUser);
  const skills = normalizeSkills(currentUser?.profile?.skills || []);
  const projects = normalizeProjectsList(currentUser?.projects || []);
  const completedProjectsCount = projects.filter((p) => p.status === "Completed").length;

  const resumeData = normalizeResumeData(currentUser?.resume, currentUser);
  const resolvedResume = resolveResumeForPreview(resumeData, currentUser);
  const resumeScoreData = calculateResumeScore(resolvedResume);
  const coreResumeReady = resumeScoreData.missingSections.length === 0;

  const crossStats = readCrossModuleStats(currentUser);
  const streak = calculateStreak(currentUser?.activeDates || []);

  const persistedList = Array.isArray(currentUser?.unlockedBadges)
    ? currentUser.unlockedBadges
    : [];
  const persistedMap = new Map(
    persistedList.filter((b) => b && b.id).map((b) => [b.id, b])
  );

  const definitions = [
    {
      id: "profile_ready",
      icon: "👤",
      name: "Profile Ready",
      description: "Complete 100% of your personal and professional profile.",
      conditionText: "Reach 100% profile completion",
      current: profileCompletion.percentage,
      target: 100,
      unit: "%",
      conditionMet: profileCompletion.percentage === 100
    },
    {
      id: "first_project",
      icon: "💻",
      name: "First Project",
      description: "Add your first project to your NextOffer portfolio.",
      conditionText: "Add at least 1 project",
      current: Math.min(projects.length, 1),
      target: 1,
      unit: "project",
      conditionMet: projects.length >= 1
    },
    {
      id: "project_builder",
      icon: "🏗️",
      name: "Project Builder",
      description: "Mark three projects as Completed in your portfolio.",
      conditionText: "Complete 3 projects",
      current: Math.min(completedProjectsCount, 3),
      target: 3,
      unit: "completed",
      conditionMet: completedProjectsCount >= 3
    },
    {
      id: "skill_explorer",
      icon: "⚡",
      name: "Skill Explorer",
      description: "Add five unique technical skills with proficiency levels.",
      conditionText: "Add 5 unique skills",
      current: Math.min(skills.length, 5),
      target: 5,
      unit: "skills",
      conditionMet: skills.length >= 5
    },
    {
      id: "resume_ready",
      icon: "📄",
      name: "Resume Ready",
      description: "Complete all required core sections in the Resume Builder.",
      conditionText: "Complete Personal, Summary, Education, Skills, Projects & Links",
      current: Math.min(resumeScoreData.score, 100),
      target: 100,
      unit: "score",
      conditionMet: coreResumeReady
    },
    {
      id: "coding_starter",
      icon: "🎯",
      name: "Coding Starter",
      description: "Complete your first valid practice code submission.",
      conditionText: "Submit 1 valid practice solution",
      current: Math.min(crossStats.validSubmissionsCount, 1),
      target: 1,
      unit: "submission",
      conditionMet: crossStats.validSubmissionsCount >= 1
    },
    {
      id: "problem_solver",
      icon: "🧠",
      name: "Problem Solver",
      description: "Successfully solve ten distinct practice questions.",
      conditionText: "Solve 10 distinct practice questions",
      current: Math.min(crossStats.practiceSolvedCount, 10),
      target: 10,
      unit: "solved",
      conditionMet: crossStats.practiceSolvedCount >= 10
    },
    {
      id: "interview_ready",
      icon: "🎙️",
      name: "Interview Ready",
      description: "Complete your first Mock Interview simulation.",
      conditionText: "Complete 1 mock interview",
      current: Math.min(crossStats.mockInterviewsCompleted, 1),
      target: 1,
      unit: "interview",
      conditionMet: crossStats.mockInterviewsCompleted >= 1
    },
    {
      id: "roadmap_achiever",
      icon: "🗺️",
      name: "Roadmap Achiever",
      description: "Complete a career roadmap checklist or topic track.",
      conditionText: "Complete 1 career roadmap",
      current: Math.min(crossStats.completedRoadmapsCount, 1),
      target: 1,
      unit: "roadmap",
      conditionMet: crossStats.completedRoadmapsCount >= 1
    },
    {
      id: "consistent_learner",
      icon: "🔥",
      name: "Consistent Learner",
      description: "Maintain a seven-day active learning streak on NextOffer.",
      conditionText: "Maintain a 7-day streak",
      current: Math.min(streak, 7),
      target: 7,
      unit: "days",
      conditionMet: streak >= 7
    }
  ];

  return definitions.map((def) => {
    const persisted = persistedMap.get(def.id);
    const isUnlocked = Boolean(def.conditionMet || persisted);
    const progressPercent = isUnlocked
      ? 100
      : Math.min(100, Math.round((def.current / Math.max(1, def.target)) * 100));

    return {
      ...def,
      isUnlocked,
      unlockedAt: persisted?.unlockedAt || null,
      progressPercent,
      progressText:
        def.unit === "%"
          ? `${def.current}% / ${def.target}%`
          : `${def.current} / ${def.target} ${def.unit}`
    };
  });
}

/**
 * Merges newly unlocked badges into a deduplicated persisted array.
 * Returns { badges, nextPersisted, hasNewUnlocks }.
 */
export function syncPersistedBadges(currentUser) {
  const evaluated = evaluateBadges(currentUser);
  const existing = Array.isArray(currentUser?.unlockedBadges)
    ? currentUser.unlockedBadges
    : [];

  const dedupedMap = new Map();
  for (const entry of existing) {
    if (entry && entry.id && !dedupedMap.has(entry.id)) {
      dedupedMap.set(entry.id, entry);
    }
  }

  let hasNewUnlocks = false;
  const nowIso = new Date().toISOString();

  for (const badge of evaluated) {
    if (badge.conditionMet && !dedupedMap.has(badge.id)) {
      dedupedMap.set(badge.id, {
        id: badge.id,
        name: badge.name,
        unlockedAt: nowIso
      });
      hasNewUnlocks = true;
    }
  }

  const nextPersisted = Array.from(dedupedMap.values());
  const normalizedBadges = evaluated.map((b) => {
    const stored = dedupedMap.get(b.id);
    return stored ? { ...b, isUnlocked: true, unlockedAt: stored.unlockedAt } : b;
  });

  return {
    badges: normalizedBadges,
    nextPersisted,
    hasNewUnlocks
  };
}
