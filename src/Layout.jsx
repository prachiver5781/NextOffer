// Layout Component
// Main shell containing the persistent Sidebar, Topbar navigation, Breadcrumbs, and Notifications

import React, { useState, useMemo, useRef, useEffect } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { calculateStreak, useTimeTracker } from "./hooks";
import { topics as topicModules } from "./data/topics";

const GLOBAL_SEARCH_ITEMS = [
  { label: "Dashboard", category: "Workspace", path: "/dashboard" },
  { label: "Career Roadmaps", category: "Roadmap", path: "/roadmap" },
  { label: "Frontend Developer Roadmap", category: "Roadmap", path: "/careers/Frontend%20Developer" },
  { label: "Backend Developer Roadmap", category: "Roadmap", path: "/careers/Backend%20Developer" },
  { label: "Software Engineer Roadmap", category: "Roadmap", path: "/careers/Software%20Engineer" },
  { label: "AI/ML Engineer Roadmap", category: "Roadmap", path: "/careers/AI%2FML%20Engineer" },
  { label: "Practice Library & Coding Questions", category: "Practice", path: "/topics" },
  { label: "Mock Interview Simulation", category: "Interview", path: "/mock-interview" },
  { label: "Submissions & Activity History", category: "Submissions", path: "/submissions" },
  { label: "Projects & Resume Builder", category: "Resume", path: "/projects" },
  { label: "Quick Notes & Revision", category: "Notes", path: "/notes" },
  { label: "Student Profile & Skills", category: "Profile", path: "/profile" },
  { label: "Settings & Learning Preferences", category: "Settings", path: "/settings" },
  ...topicModules.map((t) => ({
    label: `${t.title} (${t.questions?.length || 0} problems)`,
    category: "Topic",
    path: `/topics/${t.id}`
  }))
];

export default function Layout({ currentUser, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const userKey = currentUser?.id || currentUser?.email || "guest";
  useTimeTracker(userKey);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef(null);

  const streak = calculateStreak(currentUser?.activeDates || []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return GLOBAL_SEARCH_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const handleSelectSearchResult = (path) => {
    setSearchFocused(false);
    setSearchQuery("");
    navigate(path);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (searchResults.length > 0) {
      handleSelectSearchResult(searchResults[0].path);
    } else if (searchQuery.trim()) {
      setSearchFocused(false);
      navigate("/topics");
    }
  };

  // Helper to show a temporary toast message
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  // Determine current breadcrumb label based on active route URL
  const currentPath = location.pathname;
  let breadcrumbLabel = "HOME";
  let pageTitle = "Dashboard";

  if (currentPath.includes("settings")) {
    breadcrumbLabel = "SETTINGS";
    pageTitle = "Settings";
  } else if (currentPath.includes("notes")) {
    breadcrumbLabel = "QUICK NOTES";
    pageTitle = "Quick Notes & Revision";
  } else if (currentPath.includes("profile")) {
    breadcrumbLabel = "PROFILE";
    pageTitle = "Profile";
  } else if (currentPath.includes("topics")) {
    breadcrumbLabel = "PRACTICE LIBRARY";
    pageTitle = "Practice Library";
  } else if (currentPath.includes("submissions") || currentPath.includes("progress-hub")) {
    breadcrumbLabel = "SUBMISSIONS";
    pageTitle = "Submissions";
  } else if (currentPath.includes("roadmap")) {
    breadcrumbLabel = "ROADMAP";
    pageTitle = "Learning Roadmap";
  } else if (currentPath.includes("mock")) {
    breadcrumbLabel = "MOCK INTERVIEW";
    pageTitle = "Mock Interview Simulation";
  } else if (currentPath.includes("projects") || currentPath.includes("resume")) {
    breadcrumbLabel = "PROJECTS";
    pageTitle = "Projects & Resume";
  }

  // Calculate avatar initials from user's full name
  const userInitials = useMemo(() => {
    const name = currentUser?.profile?.name || currentUser?.name || "SD";
    return name
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }, [currentUser]);

  return (
    <div className="devsphere-layout">
      {/* Sidebar Navigation */}
      <aside className={`devsphere-sidebar ${mobileMenuOpen ? "open" : ""}`}>
        {/* Brand logo link */}
        <Link className="sidebar-brand" to="/dashboard">
          <div className="brand-icon-box">⚡</div>
          <div className="brand-info">
            <h2>Next<span>Offer</span></h2>
            <p>Placement Preparation</p>
          </div>
        </Link>

        {/* User preview card */}
        <Link className="sidebar-user-card" to="/profile">
          <div className="user-card-left">
            <div className="avatar-initials-small">{userInitials}</div>
            <div className="user-card-details">
              <h4>{currentUser?.profile?.name || currentUser?.name || "Student Developer"}</h4>
              <p>{currentUser?.profile?.title?.split("·")[0] || "Student"}</p>
            </div>
          </div>
          <div className="online-dot" title="Active" />
        </Link>

        {/* Workspace navigation links */}
        <div className="sidebar-section-label">WORKSPACE</div>
        <button
          type="button"
          className="mobile-sidebar-close"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        >✕</button>
        <nav
          className="sidebar-nav"
          aria-label="Main navigation"
          onClick={(event) => {
            if (event.target.closest("a")) setMobileMenuOpen(false);
          }}
        >
          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/dashboard"
          >
            <span className="nav-icon" aria-hidden="true">📊</span>
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/roadmap"
          >
            <span className="nav-icon" aria-hidden="true">🗺️</span>
            <span>Roadmap</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/topics"
          >
            <span className="nav-icon" aria-hidden="true">📚</span>
            <span>Practice Library</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/mock-interview"
          >
            <span className="nav-icon" aria-hidden="true">🎤</span>
            <span>Mock Interview</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/submissions"
          >
            <span className="nav-icon" aria-hidden="true">📝</span>
            <span>Submissions</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/projects"
          >
            <span className="nav-icon" aria-hidden="true">📁</span>
            <span>Projects & Resume</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/notes"
          >
            <span className="nav-icon" aria-hidden="true">💡</span>
            <span>Quick Notes</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/profile"
          >
            <span className="nav-icon" aria-hidden="true">👤</span>
            <span>Profile</span>
          </NavLink>

          <NavLink
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            to="/settings"
          >
            <span className="nav-icon" aria-hidden="true">⚙️</span>
            <span>Settings</span>
          </NavLink>
        </nav>

        {/* Sidebar Footer with Logout */}
        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={() => { setMobileMenuOpen(false); onLogout(); }}
            style={{ width: "100%", justifyContent: "center" }}
            title="Log out of NextOffer"
          >
            <span>🚪 Log out</span>
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="main-content-wrapper">
        <header className="topbar-header">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >{mobileMenuOpen ? "✕" : "☰"}</button>
          {/* Breadcrumb Path */}
          <div className="breadcrumbs-container">
            <span className="breadcrumb-path">NEXTOFFER / {breadcrumbLabel}</span>
            {breadcrumbLabel !== "HOME" && <span className="breadcrumb-title">{pageTitle}</span>}
          </div>

          <div className="topbar-right">
            {/* Streak flame indicator */}
            <div
              className="topbar-streak-pill"
              title={`${streak} Day Active Streak`}
            >
              <span>🔥</span>
              <span>{streak} {streak === 1 ? "Day" : "Days"}</span>
            </div>

            {/* Global search bar */}
            <form
              ref={searchBoxRef}
              className="topbar-search-box"
              role="search"
              onSubmit={handleSearchSubmit}
            >
              <button
                type="submit"
                className="topbar-search-icon-btn"
                aria-label="Submit search"
              >
                🔍
              </button>
              <input
                type="search"
                aria-label="Search topics, questions, and resources"
                placeholder="Search topics, questions, and resources..."
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearchFocused(false);
                    setSearchQuery("");
                  }
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
              />

              {searchFocused && searchQuery.trim() && (
                <div className="topbar-search-dropdown" role="listbox" aria-label="Search results">
                  {searchResults.length === 0 ? (
                    <div className="topbar-search-empty">
                      No direct matches. Press Enter to browse Practice Library.
                    </div>
                  ) : (
                    searchResults.map((item) => (
                      <button
                        key={`${item.path}-${item.label}`}
                        type="button"
                        className="topbar-search-result"
                        onClick={() => handleSelectSearchResult(item.path)}
                      >
                        <span className="topbar-search-result-label">{item.label}</span>
                        <span className="topbar-search-result-cat">{item.category}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </form>

            {/* Profile Avatar Icon */}
            <Link to="/profile" className="topbar-avatar" title="View Profile">
              {userInitials}
            </Link>
          </div>
        </header>

        {/* Nested route content */}
        <main className="page-container">
          <Outlet context={{ showToast, searchQuery }} />
        </main>
      </div>

      {/* Floating toast notification */}
      {toastMessage && <div className="toast-popup">✓ {toastMessage}</div>}
    </div>
  );
}
