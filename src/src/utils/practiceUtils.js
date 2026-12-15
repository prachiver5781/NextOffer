export const PRACTICE_TOPICS = [
  "All Topics",
  "Arrays",
  "Strings",
  "Linked Lists",
  "Stacks",
  "Queues",
  "Trees",
  "Graphs",
  "Searching",
  "Sorting",
  "Recursion",
  "Dynamic Programming",
  "Object-Oriented Programming"
];

export const DIFFICULTY_ORDER = { Easy: 1, Medium: 2, Hard: 3 };

export function normalizeTopicLabel(rawTopic = "") {
  const lower = String(rawTopic).toLowerCase();
  if (/array|two pointer|hash/.test(lower)) return "Arrays";
  if (/string/.test(lower)) return "Strings";
  if (/linked list/.test(lower)) return "Linked Lists";
  if (/stack/.test(lower)) return "Stacks";
  if (/queue/.test(lower)) return "Queues";
  if (/tree/.test(lower)) return "Trees";
  if (/graph/.test(lower)) return "Graphs";
  if (/search/.test(lower)) return "Searching";
  if (/sort/.test(lower)) return "Sorting";
  if (/recurs|backtrack/.test(lower)) return "Recursion";
  if (/dynamic|dp/.test(lower)) return "Dynamic Programming";
  if (/oop|object|react|javascript|html|css/.test(lower)) return "Object-Oriented Programming";
  return rawTopic || "Arrays";
}

export function isAcceptedSubmissionStatus(status = "") {
  const clean = String(status).trim().toLowerCase();
  return clean === "accepted" || clean === "executed successfully";
}

export function normalizeSubmissionStatus(rawStatus = "") {
  const clean = String(rawStatus).trim();
  const lower = clean.toLowerCase();
  if (lower === "accepted" || lower === "executed successfully") return "Accepted";
  if (lower === "wrong answer") return "Wrong Answer";
  if (lower.includes("compile") || lower.includes("compilation")) return "Compilation Error";
  if (lower.includes("timeout") || lower.includes("time limit")) return "Time Limit Exceeded";
  if (lower.includes("runtime")) return "Runtime Error";
  if (lower.includes("unavailable")) return "Execution Unavailable";
  return clean || "Recorded";
}

export function getQuestionStatusSets(submissions = []) {
  const solvedIds = new Set();
  const solvedTitles = new Set();
  const attemptedIds = new Set();
  const attemptedTitles = new Set();

  for (const sub of submissions) {
    if (!sub) continue;
    const qId = sub.questionId;
    const qTitle = sub.questionTitle?.toLowerCase();
    if (qId) attemptedIds.add(qId);
    if (qTitle) attemptedTitles.add(qTitle);

    if (isAcceptedSubmissionStatus(sub.status)) {
      if (qId) solvedIds.add(qId);
      if (qTitle) solvedTitles.add(qTitle);
    }
  }

  return { solvedIds, solvedTitles, attemptedIds, attemptedTitles };
}

export function getQuestionAttemptStatus(question, statusSets) {
  if (!question || !statusSets) return "Unsolved";
  const nameKey = question.name?.toLowerCase();
  if (statusSets.solvedIds.has(question.id) || (nameKey && statusSets.solvedTitles.has(nameKey))) {
    return "Solved";
  }
  if (
    statusSets.attemptedIds.has(question.id) ||
    (nameKey && statusSets.attemptedTitles.has(nameKey))
  ) {
    return "Attempted";
  }
  return "Unsolved";
}

export function filterAndSortQuestions(
  questions = [],
  {
    search = "",
    topic = "All Topics",
    difficulty = "All Difficulties",
    platform = "All Platforms",
    language = "All Languages",
    progress = "All Progress",
    favourites = [],
    statusSets = null,
    sortBy = "default"
  } = {}
) {
  const query = search.trim().toLowerCase();

  const filtered = questions.filter((q) => {
    if (platform !== "All Platforms" && q.platform !== platform) return false;
    if (difficulty !== "All Difficulties" && q.difficulty !== difficulty) return false;

    if (topic !== "All Topics") {
      const normalizedPrimary = normalizeTopicLabel(q.primaryTopic || "");
      const tagsMatch = (q.tags || []).some(
        (tag) =>
          tag.toLowerCase().includes(topic.toLowerCase()) ||
          normalizeTopicLabel(tag) === topic
      );
      if (
        q.primaryTopic !== topic &&
        normalizedPrimary !== topic &&
        !tagsMatch
      ) {
        return false;
      }
    }

    if (language !== "All Languages" && Array.isArray(q.supportedLanguages)) {
      if (!q.supportedLanguages.includes(language)) return false;
    }

    const qStatus = getQuestionAttemptStatus(q, statusSets);
    const isFav = favourites.includes(q.id);

    if (progress === "Solved" && qStatus !== "Solved") return false;
    if (progress === "Attempted" && qStatus !== "Attempted") return false;
    if (progress === "Unsolved" && qStatus === "Solved") return false;
    if (progress === "Saved Favourites" && !isFav) return false;

    if (query) {
      const haystack = `${q.name} ${q.platform || ""} ${q.primaryTopic || ""} ${(q.tags || []).join(" ")} ${q.prompt || ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  if (sortBy === "title") {
    return [...filtered].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }
  if (sortBy === "difficultyAsc") {
    return [...filtered].sort(
      (a, b) => (DIFFICULTY_ORDER[a.difficulty] || 9) - (DIFFICULTY_ORDER[b.difficulty] || 9)
    );
  }
  if (sortBy === "difficultyDesc") {
    return [...filtered].sort(
      (a, b) => (DIFFICULTY_ORDER[b.difficulty] || 0) - (DIFFICULTY_ORDER[a.difficulty] || 0)
    );
  }
  return filtered;
}

export function calculatePracticeAnalytics(submissions = []) {
  const totalSubmissions = submissions.length;
  const acceptedList = submissions.filter((s) => isAcceptedSubmissionStatus(s?.status));
  const acceptedSubmissions = acceptedList.length;

  const distinctSolved = new Set(
    acceptedList.map((s) => s.questionId || s.questionTitle?.toLowerCase()).filter(Boolean)
  ).size;

  const accuracy =
    totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 100) : 0;

  const topicMap = {};
  for (const sub of submissions) {
    const topic = sub?.topicTitle || "General";
    if (!topicMap[topic]) {
      topicMap[topic] = { topic, attempts: 0, accepted: 0 };
    }
    topicMap[topic].attempts += 1;
    if (isAcceptedSubmissionStatus(sub?.status)) {
      topicMap[topic].accepted += 1;
    }
  }

  const topicAccuracy = Object.values(topicMap)
    .map((entry) => ({
      ...entry,
      accuracy: entry.attempts > 0 ? Math.round((entry.accepted / entry.attempts) * 100) : 0
    }))
    .sort((a, b) => b.attempts - a.attempts);

  const mostAttemptedTopics = topicAccuracy.slice(0, 3);
  const weakTopics = topicAccuracy.filter((t) => t.accuracy < 70);

  return {
    totalSubmissions,
    acceptedSubmissions,
    distinctSolved,
    accuracy,
    topicAccuracy,
    mostAttemptedTopics,
    weakTopics
  };
}

/**
 * Rule-based personalized question recommender using real submission history & user preferences.
 */
export function getRecommendedQuestions(
  questions = [],
  submissions = [],
  preferences = {},
  limit = 3
) {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const statusSets = getQuestionStatusSets(submissions);
  const analytics = calculatePracticeAnalytics(submissions);
  const weakTopicNames = new Set(
    analytics.weakTopics.map((t) => normalizeTopicLabel(t.topic).toLowerCase())
  );
  const preferredCategory = preferences?.preferredCategory || "Arrays";
  const preferredLang = preferences?.preferredLanguage || "JavaScript";

  const unsolved = questions.filter((q) => getQuestionAttemptStatus(q, statusSets) !== "Solved");
  const pool = unsolved.length > 0 ? unsolved : questions;

  // Beginner-friendly recommendation when user has no practice history
  if (submissions.length === 0) {
    const easyOnes = pool.filter((q) => q.difficulty === "Easy");
    const chosen = (easyOnes.length > 0 ? easyOnes : pool).slice(0, limit);
    return chosen.map((q) => ({
      question: q,
      reason: `Beginner-friendly ${q.difficulty} ${q.primaryTopic} problem (${preferredLang} ready).`
    }));
  }

  const scored = pool.map((q) => {
    let score = 0;
    let reason = `Recommended ${q.difficulty} ${q.primaryTopic} practice`;
    const normTopic = normalizeTopicLabel(q.primaryTopic).toLowerCase();
    const qStatus = getQuestionAttemptStatus(q, statusSets);

    if (qStatus === "Attempted") {
      score += 40;
      reason = "Previously attempted—retry to earn an Accepted submission.";
    } else if (weakTopicNames.has(normTopic)) {
      score += 30;
      reason = `Strengthen weak topic: ${q.primaryTopic}.`;
    } else if (
      preferredCategory !== "All Topics" &&
      (q.primaryTopic === preferredCategory || normTopic === preferredCategory.toLowerCase())
    ) {
      score += 20;
      reason = `Matches your preferred ${preferredCategory} track.`;
    }

    // Difficulty progression
    if (analytics.distinctSolved < 3 && q.difficulty === "Easy") score += 15;
    else if (analytics.distinctSolved >= 3 && q.difficulty === "Medium") score += 15;
    else if (analytics.distinctSolved >= 8 && q.difficulty === "Hard") score += 15;

    return { question: q, score, reason };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ question, reason }) => ({ question, reason }));
}

export function normalizeOutput(output = "") {
  return String(output || "")
    .replace(/\r\n/g, "\n")
    .trim();
}

export function evaluateTestCases(testCases = [], actualOutputs = []) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    return {
      total: 0,
      passed: 0,
      allPassed: true,
      results: []
    };
  }

  const results = testCases.map((tc, index) => {
    const expected = normalizeOutput(tc.expectedOutput);
    const actual = normalizeOutput(actualOutputs[index] || "");
    const passed = expected === actual;
    return {
      index: index + 1,
      input: tc.input || "",
      expectedOutput: expected,
      actualOutput: actual,
      passed
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed: passedCount,
    allPassed: passedCount === results.length,
    results
  };
}

export function determineSubmissionStatus(executionState, testSummary = null) {
  if (executionState === "compile-error") return "Compilation Error";
  if (executionState === "runtime-error") return "Runtime Error";
  if (executionState === "timeout") return "Time Limit Exceeded";
  if (executionState === "service-error") return "Execution Unavailable";
  if (executionState === "success") {
    if (testSummary && testSummary.total > 0 && !testSummary.allPassed) {
      return "Wrong Answer";
    }
    return "Accepted";
  }
  return "Execution Unavailable";
}
