import { getUserIdentity, safeReadJson, safeWriteJson } from "./storageUtils";

export const INTERVIEW_CATEGORIES = [
  "Mixed",
  "HR",
  "Java",
  "Python",
  "JavaScript",
  "React",
  "DSA",
  "DBMS",
  "Operating Systems",
  "AI/ML",
  "OOP"
];

export const INTERVIEW_DIFFICULTIES = ["All", "Easy", "Medium", "Hard"];
export const INTERVIEW_DEFAULT_FORMAT = "mixed";
export const INTERVIEW_FORMAT_LABEL = "Mixed Interview Format — Objective + Descriptive";

// Verified objective interview questions for measurable scoring
export const OBJECTIVE_INTERVIEW_BANK = [
  {
    id: "obj_js_1",
    category: "JavaScript",
    difficulty: "Easy",
    type: "objective",
    question: "Which queue runs immediately after the JavaScript call stack empties before the next macrotask?",
    options: ["Macrotask Queue", "Microtask Queue", "Callback Thread Pool", "Render Buffer"],
    correctIndex: 1,
    answer: "The Microtask Queue (Promises, queueMicrotask) is drained immediately after the call stack clears.",
    keyConcepts: ["Event Loop", "Microtask Queue", "Promises"]
  },
  {
    id: "obj_react_1",
    category: "React",
    difficulty: "Easy",
    type: "objective",
    question: "What is the primary purpose of React.memo?",
    options: [
      "Persist state in localStorage",
      "Skip re-rendering a component when its props are shallowly equal",
      "Fetch remote REST APIs",
      "Replace React Router"
    ],
    correctIndex: 1,
    answer: "React.memo memoizes a component so React can reuse the last rendered result when props are shallowly unchanged.",
    keyConcepts: ["React.memo", "Shallow Comparison", "Re-renders"]
  },
  {
    id: "obj_dsa_1",
    category: "DSA",
    difficulty: "Easy",
    type: "objective",
    question: "What is the worst-case time complexity of Binary Search on a sorted array of N elements?",
    options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
    correctIndex: 1,
    answer: "Binary search halves the search interval at each step, resulting in O(log N) worst-case time complexity.",
    keyConcepts: ["Binary Search", "Time Complexity", "O(log N)"]
  },
  {
    id: "obj_dbms_1",
    category: "DBMS",
    difficulty: "Medium",
    type: "objective",
    question: "Which normal form removes transitive dependencies between non-key attributes?",
    options: ["1NF", "2NF", "3NF", "Unnormalized Form"],
    correctIndex: 2,
    answer: "Third Normal Form (3NF) requires 2NF and eliminates transitive functional dependencies on the primary key.",
    keyConcepts: ["Normalization", "3NF", "Transitive Dependency"]
  },
  {
    id: "obj_os_1",
    category: "Operating Systems",
    difficulty: "Medium",
    type: "objective",
    question: "Which of the following is NOT one of the four Coffman conditions for deadlock?",
    options: ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"],
    correctIndex: 2,
    answer: "Deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
    keyConcepts: ["Deadlock", "Coffman Conditions", "OS"]
  },
  {
    id: "obj_py_1",
    category: "Python",
    difficulty: "Easy",
    type: "objective",
    question: "Which Python data structure preserves insertion order and stores unique hashable elements?",
    options: ["tuple", "dict / set", "int", "float"],
    correctIndex: 1,
    answer: "Python dictionaries preserve insertion order (3.7+) and sets store unique hashable elements.",
    keyConcepts: ["Python", "Data Structures", "Hash Table"]
  },
  {
    id: "obj_java_1",
    category: "Java",
    difficulty: "Medium",
    type: "objective",
    question: "Which Java keyword prevents a method from being overridden in a subclass?",
    options: ["static", "final", "abstract", "volatile"],
    correctIndex: 1,
    answer: "Declaring a method as final prevents subclasses from overriding it.",
    keyConcepts: ["Java", "Inheritance", "final keyword"]
  },
  {
    id: "obj_oop_1",
    category: "OOP",
    difficulty: "Easy",
    type: "objective",
    question: "Which OOP principle bundles data and methods together while restricting direct external access?",
    options: ["Encapsulation", "Polymorphism", "Multiple Inheritance", "Recursion"],
    correctIndex: 0,
    answer: "Encapsulation groups state and behavior together and protects internal state via access modifiers.",
    keyConcepts: ["OOP", "Encapsulation", "Access Control"]
  }
];

export function normalizeInterviewQuestion(raw = {}, index = 0) {
  const category = raw.category || "General";
  const inferredDifficulty =
    raw.difficulty || (index % 3 === 0 ? "Easy" : index % 3 === 1 ? "Medium" : "Hard");

  return {
    ...raw,
    id: raw.id ?? `iq_${index}`,
    category,
    difficulty: inferredDifficulty,
    type: raw.type === "objective" && Array.isArray(raw.options) ? "objective" : "descriptive",
    keyConcepts: Array.isArray(raw.keyConcepts)
      ? raw.keyConcepts
      : [category, "Problem Clarity", "Examples"]
  };
}

export function buildCombinedQuestionBank(dbQuestions = []) {
  const normalizedDb = (Array.isArray(dbQuestions) ? dbQuestions : []).map((q, idx) =>
    normalizeInterviewQuestion(q, idx)
  );
  return [...OBJECTIVE_INTERVIEW_BANK.map((q, idx) => normalizeInterviewQuestion(q, idx)), ...normalizedDb];
}

export function buildInterviewQuestionSet(
  questionBank = [],
  { category = "Mixed", difficulty = "All", count = 5 } = {}
) {
  let pool = [...questionBank];

  if (category && category !== "Mixed") {
    pool = pool.filter((q) => q.category === category);
  }
  if (difficulty && difficulty !== "All") {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }

  // Fallback gracefully if difficulty filter narrows to 0 while category has items
  if (pool.length === 0 && category && category !== "Mixed") {
    pool = questionBank.filter((q) => q.category === category);
  }
  if (pool.length === 0) {
    pool = [...questionBank];
  }

  const limit = Math.min(Math.max(1, count), pool.length);
  const objectivePool = pool.filter((q) => q.type === "objective").sort(() => Math.random() - 0.5);
  const descriptivePool = pool.filter((q) => q.type !== "objective").sort(() => Math.random() - 0.5);

  const selected = [];
  let oi = 0;
  let di = 0;

  // Interleave objective and descriptive questions for a balanced mixed session
  while (selected.length < limit && (oi < objectivePool.length || di < descriptivePool.length)) {
    if (oi < objectivePool.length && selected.length < limit) {
      selected.push(objectivePool[oi++]);
    }
    if (di < descriptivePool.length && selected.length < limit) {
      selected.push(descriptivePool[di++]);
    }
  }

  return selected;
}

export function evaluateInterviewSubmission(
  interviewQuestions = [],
  answersMap = {},
  selfAssessmentsMap = {},
  durationSeconds = 0,
  setup = {}
) {
  let objectiveTotal = 0;
  let objectiveCorrect = 0;
  const topicStats = {};

  const results = interviewQuestions.map((item) => {
    const rawAns = answersMap[item.id];
    const cat = item.category || "General";
    if (!topicStats[cat]) {
      topicStats[cat] = { total: 0, attempted: 0, objectiveTotal: 0, objectiveCorrect: 0 };
    }
    topicStats[cat].total += 1;

    if (item.type === "objective") {
      const selectedIdx =
        typeof rawAns === "number" ? rawAns : rawAns !== undefined && rawAns !== "" ? Number(rawAns) : -1;
      const isAttempted = selectedIdx >= 0 && selectedIdx < (item.options || []).length;
      const isCorrect = isAttempted && selectedIdx === item.correctIndex;
      objectiveTotal += 1;
      topicStats[cat].objectiveTotal += 1;
      if (isAttempted) topicStats[cat].attempted += 1;
      if (isCorrect) {
        objectiveCorrect += 1;
        topicStats[cat].objectiveCorrect += 1;
      }

      return {
        id: item.id,
        type: "objective",
        category: cat,
        difficulty: item.difficulty || "Medium",
        question: item.question,
        options: item.options,
        correctIndex: item.correctIndex,
        selectedIndex: isAttempted ? selectedIdx : -1,
        isCorrect,
        userAnswer: isAttempted ? item.options[selectedIdx] : "",
        suggestedAnswer: item.answer,
        keyConcepts: item.keyConcepts || [],
        wordCount: isAttempted ? 1 : 0
      };
    }

    const text = String(rawAns || "").trim();
    const isAttempted = Boolean(text);
    if (isAttempted) topicStats[cat].attempted += 1;
    const selfRating = selfAssessmentsMap[item.id] || (isAttempted ? "Reviewed" : "Needs Revision");

    return {
      id: item.id,
      type: "descriptive",
      category: cat,
      difficulty: item.difficulty || "Medium",
      question: item.question,
      userAnswer: text,
      suggestedAnswer: item.answer,
      keyConcepts: item.keyConcepts || [],
      selfAssessment: selfRating,
      wordCount: text ? text.split(/\s+/).length : 0
    };
  });

  const attemptedCount = results.filter((r) => Boolean(r.userAnswer)).length;
  const skippedCount = Math.max(0, results.length - attemptedCount);
  const completionPercentage = results.length > 0 ? Math.round((attemptedCount / results.length) * 100) : 0;
  const objectiveScore =
    objectiveTotal > 0 ? Math.round((objectiveCorrect / objectiveTotal) * 100) : null;

  const assessmentType =
    objectiveTotal === results.length && results.length > 0
      ? "Objective"
      : objectiveTotal === 0
      ? "Self-Assessed"
      : "Mixed";

  const weakTopics = Object.entries(topicStats)
    .filter(([, st]) => {
      if (st.objectiveTotal > 0 && st.objectiveCorrect / st.objectiveTotal < 0.7) return true;
      return st.attempted < st.total;
    })
    .map(([topic]) => topic);

  const suggestions = [];
  if (skippedCount > 0) {
    suggestions.push(`Attempt all questions—${skippedCount} question(s) were skipped.`);
  }
  if (objectiveScore !== null && objectiveScore < 70) {
    suggestions.push("Review core concepts in your missed objective questions and retry.");
  }
  if (weakTopics.length > 0) {
    suggestions.push(`Focus revision on: ${weakTopics.join(", ")}.`);
  }
  if (suggestions.length === 0) {
    suggestions.push("Great completion! Compare your answers with the reference answers for depth.");
  }

  return {
    category: setup.category || "Mixed",
    difficulty: setup.difficulty || "All",
    assessmentType,
    totalQuestions: results.length,
    attemptedCount,
    skippedCount,
    completionPercentage,
    objectiveTotal,
    objectiveCorrect,
    objectiveScore,
    durationSeconds,
    totalWords: results.reduce((acc, r) => acc + (r.wordCount || 0), 0),
    topicStats,
    weakTopics,
    suggestions,
    results
  };
}

export function calculateInterviewAnalytics(attempts = []) {
  const totalInterviews = attempts.length;
  const withObjective = attempts.filter((a) => typeof a?.objectiveScore === "number");
  const averageObjectiveScore =
    withObjective.length > 0
      ? Math.round(withObjective.reduce((sum, a) => sum + a.objectiveScore, 0) / withObjective.length)
      : null;
  const bestObjectiveScore =
    withObjective.length > 0
      ? Math.max(...withObjective.map((a) => a.objectiveScore))
      : null;

  const categoryCounts = {};
  const revisionTopics = new Set();

  for (const att of attempts) {
    const cat = att.category || "Mixed";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    if (Array.isArray(att.weakTopics)) {
      att.weakTopics.forEach((t) => revisionTopics.add(t));
    }
  }

  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, count]) => ({ category, count }));

  return {
    totalInterviews,
    objectiveEvaluatedCount: withObjective.length,
    averageObjectiveScore,
    bestObjectiveScore,
    topCategories,
    revisionTopics: Array.from(revisionTopics)
  };
}

export function filterAndSortInterviews(
  attempts = [],
  { search = "", category = "All", difficulty = "All", sortBy = "newest" } = {}
) {
  const q = search.trim().toLowerCase();
  const filtered = attempts.filter((item) => {
    if (category !== "All" && (item.category || "Mixed") !== category) return false;
    if (difficulty !== "All" && (item.difficulty || "All") !== difficulty) return false;
    if (q) {
      const cat = (item.category || "").toLowerCase();
      const title = (item.title || "").toLowerCase();
      if (!cat.includes(q) && !title.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const tA = Date.parse(a.completedAt || a.date || 0) || 0;
    const tB = Date.parse(b.completedAt || b.date || 0) || 0;
    return sortBy === "oldest" ? tA - tB : tB - tA;
  });
}

export function loadUserInterviewPrefs(currentUser, keyPrefix, fallback = []) {
  const identity = getUserIdentity(currentUser);
  const scoped = safeReadJson(`nextoffer_${keyPrefix}_${identity}`, null);
  if (Array.isArray(scoped)) return scoped;
  return safeReadJson(`nextoffer-${keyPrefix}`, fallback);
}

export function saveUserInterviewPrefs(currentUser, keyPrefix, list) {
  const identity = getUserIdentity(currentUser);
  return safeWriteJson(`nextoffer_${keyPrefix}_${identity}`, list);
}
