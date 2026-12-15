import React, { useState, useMemo, useCallback, useContext, useEffect } from "react";
import { ReactReduxContext } from "react-redux";
import "./styles/Roadmap.css";
import { AuthContext } from "./context/AuthContext";
import RoadmapCard from "./components/roadmap/RoadmapCard";
import {
  getActiveRoadmap,
  setActiveRoadmap,
  loadUserRoadmapProgress,
  calculateRoadmapStats
} from "./utils/roadmapUtils";
import { updateRoadmapProgressPercent } from "./store/slices/progressSlice";

const careers = [
  {
    title: "Frontend Developer",
    icon: "🎨",
    description: "Build websites and interactive user interfaces.",
    skills: "HTML, CSS, JavaScript, React",
    roadmap: "https://roadmap.sh/frontend",
    projects: "https://roadmap.sh/frontend/projects"
  },
  {
    title: "Backend Developer",
    icon: "⚙️",
    description: "Build APIs, server logic and database systems.",
    skills: "Node.js, APIs, SQL, databases",
    roadmap: "https://roadmap.sh/backend",
    projects: "https://roadmap.sh/backend/projects"
  },
  {
    title: "Full-Stack Developer",
    icon: "💻",
    description: "Develop both the frontend and backend of applications.",
    skills: "React, Node.js, APIs, databases",
    roadmap: "https://roadmap.sh/full-stack",
    projects: "https://roadmap.sh/projects"
  },
  {
    title: "Software Engineer",
    icon: "🧩",
    description: "Design, develop, test and maintain software.",
    skills: "Programming, DSA, OOP, testing",
    roadmap: "https://roadmap.sh/computer-science",
    projects: "https://roadmap.sh/computer-science"
  },
  {
    title: "AI/ML Engineer",
    icon: "🤖",
    description: "Build applications using AI and machine learning.",
    skills: "Python, ML, data, AI tools",
    roadmap: "https://roadmap.sh/ai-data-scientist",
    projects: "https://roadmap.sh/ai-data-scientist/projects"
  },
  {
    title: "Data Analyst / Data Scientist",
    icon: "📊",
    description: "Analyze data and find useful patterns and insights.",
    skills: "SQL, Python, statistics, visualization",
    roadmap: "https://roadmap.sh/data-analyst",
    projects: "https://roadmap.sh/data-analyst/projects"
  },
  {
    title: "Cybersecurity Engineer",
    icon: "🔐",
    description: "Help protect systems, applications and information.",
    skills: "Networking, Linux, security fundamentals",
    roadmap: "https://roadmap.sh/cyber-security",
    projects: "https://roadmap.sh/cyber-security/projects"
  }
];

export default function Roadmap({ currentUser: propsUser }) {
  const auth = useContext(AuthContext);
  const reduxCtx = useContext(ReactReduxContext);
  const currentUser = propsUser || auth?.currentUser || null;
  const userKey = currentUser?.id || currentUser?.email || "guest";

  const [search, setSearch] = useState("");
  const [targetCareer, setTargetCareer] = useState(() => getActiveRoadmap(currentUser));

  useEffect(() => {
    setTargetCareer(getActiveRoadmap(currentUser));
  }, [userKey, currentUser]);

  const syncTargetPercentToStore = useCallback(
    (nextTitle) => {
      if (!reduxCtx?.store || !nextTitle) return;
      const progress = loadUserRoadmapProgress(currentUser, nextTitle);
      const pct = calculateRoadmapStats(nextTitle, progress).overallPercent;
      reduxCtx.store.dispatch(updateRoadmapProgressPercent(pct));
    },
    [reduxCtx, currentUser]
  );

  const handleSetTarget = useCallback(
    (title) => {
      setTargetCareer(title);
      setActiveRoadmap(currentUser, title);
      syncTargetPercentToStore(title);
    },
    [currentUser, syncTargetPercentToStore]
  );

  const handleRemoveTarget = useCallback(() => {
    setTargetCareer("");
    setActiveRoadmap(currentUser, "");
    if (reduxCtx?.store) {
      reduxCtx.store.dispatch(updateRoadmapProgressPercent(0));
    }
  }, [currentUser, reduxCtx]);

  const careerProgressMap = useMemo(() => {
    const map = {};
    for (const career of careers) {
      const progress = loadUserRoadmapProgress(currentUser, career.title);
      map[career.title] = calculateRoadmapStats(career.title, progress).overallPercent;
    }
    return map;
  }, [currentUser, userKey]);

  const filteredCareers = useMemo(
    () =>
      careers.filter((career) =>
        `${career.title} ${career.description} ${career.skills}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [search]
  );

  return (
    <main className="roadmap-page">
      <section className="roadmap-heading">
        <p className="roadmap-label">NEXTOFFER CAREER GUIDANCE</p>
        <h1>Choose Your Career Roadmap</h1>
        <p>
          Explore learning paths, select or remove your active career target, and track topic-by-topic progress.
        </p>

        <p
          role="status"
          style={{
            color: targetCareer ? "var(--cyan)" : "var(--text-muted)",
            fontWeight: 700,
            fontSize: 13.5,
            marginBottom: 12
          }}
        >
          {targetCareer
            ? `Active Career Target: ${targetCareer}`
            : "No active career target selected."}
        </p>

        <input
          className="roadmap-search"
          type="search"
          placeholder="Search a career or skill..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search career roadmaps"
        />
      </section>

      <section className="career-grid">
        {filteredCareers.map((career) => (
          <RoadmapCard
            key={career.title}
            career={career}
            progressPercent={careerProgressMap[career.title] || 0}
            isTarget={targetCareer === career.title}
            onSetTarget={handleSetTarget}
            onRemoveTarget={handleRemoveTarget}
          />
        ))}
      </section>

      {filteredCareers.length === 0 && (
        <p className="roadmap-empty">
          No matching careers found. Try another search.
        </p>
      )}

      <footer className="roadmap-footer">
        Project inspiration and additional resources are available at{" "}
        <a href="https://roadmap.sh/" target="_blank" rel="noopener noreferrer">
          roadmap.sh
        </a>
        .
      </footer>
    </main>
  );
}
