// Global Authentication & Theme Context

import React, { createContext, useContext, useState, useMemo, useCallback, useRef } from "react";
import { useLocalStorage, useTheme, getTodayDateString } from "../hooks";
import { hashPasswordClient, verifyPasswordClient } from "../utils/validationUtils";

// Storage keys
export const USERS_STORAGE_KEY = "nextoffer_users_list";
export const SESSION_STORAGE_KEY = "nextoffer_active_session";

// Helper function to read registered users from localStorage
export function loadUsersFromStorage() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    return parsed;
  } catch (err) {
    console.error("Could not load users list from localStorage:", err);
    return [];
  }
}

// Helper function to save users back to localStorage
export function saveUsersToStorage(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.error("Failed to save users to localStorage:", err);
  }
}

// Create the Context object
export const AuthContext = createContext(null);

// Custom hook to consume the AuthContext cleanly
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Provider Component wrapping the app tree
export function AuthProvider({ children }) {
  // Theme state: 'dark' | 'light'
  const [theme, toggleTheme, themePreference, setThemePreference] = useTheme();

  // Active student session email in localStorage
  const [currentEmail, setCurrentEmail] = useLocalStorage(SESSION_STORAGE_KEY, null);

  // Registered students list in localStorage
  const [users, setUsers] = useState(() => loadUsersFromStorage());
  const usersRef = useRef(users);
  usersRef.current = users;

  // Find active student user object
  const currentUser = useMemo(() => {
    if (!currentEmail) return null;
    return users.find((u) => u.email.toLowerCase() === currentEmail.toLowerCase()) || null;
  }, [users, currentEmail]);

  // Synchronize state and localStorage when user profile updates (matches by id first so email edits persist safely)
  const updateUser = useCallback((updatedUser) => {
    if (!updatedUser) return;
    const prevUsers = usersRef.current;
    const matchIndex = prevUsers.findIndex((u) =>
      updatedUser.id && u.id
        ? u.id === updatedUser.id
        : u.email.toLowerCase() === (updatedUser.email || "").toLowerCase()
    );
    if (matchIndex === -1) return;

    const existingUser = prevUsers[matchIndex];
    const candidateEmail = (updatedUser.email || existingUser.email || "").trim().toLowerCase();
    const emailTakenByOther = prevUsers.some(
      (u, idx) => idx !== matchIndex && u.email.toLowerCase() === candidateEmail
    );

    const safeUser = emailTakenByOther
      ? {
          ...updatedUser,
          email: existingUser.email,
          profile: updatedUser.profile
            ? { ...updatedUser.profile, email: existingUser.email }
            : updatedUser.profile
        }
      : updatedUser;

    const updatedList = prevUsers.map((u, idx) => (idx === matchIndex ? safeUser : u));
    usersRef.current = updatedList;
    saveUsersToStorage(updatedList);
    setUsers(updatedList);

    if (existingUser.email.toLowerCase() !== safeUser.email.toLowerCase()) {
      setCurrentEmail((prevSessionEmail) =>
        prevSessionEmail && prevSessionEmail.toLowerCase() === existingUser.email.toLowerCase()
          ? safeUser.email
          : prevSessionEmail
      );
    }
  }, [setCurrentEmail]);

  // Login handler (uses generic invalid credentials message; preserves legacy account verification)
  const login = useCallback((email, password) => {
    const normalized = String(email || "").trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === normalized);

    if (!existing || !verifyPasswordClient(existing, password)) {
      return { success: false, error: "Invalid email or password." };
    }

    // Update active practice date for streak tracking without mutating state object
    const today = getTodayDateString();
    const activeDates = new Set(existing.activeDates || []);
    activeDates.add(today);
    const updatedUser = {
      ...existing,
      activeDates: Array.from(activeDates)
    };

    updateUser(updatedUser);
    setCurrentEmail(updatedUser.email);
    return { success: true, user: updatedUser };
  }, [users, updateUser, setCurrentEmail]);

  // Signup / registration handler (stores salted client digest instead of plaintext password)
  const signup = useCallback((newUserData) => {
    const normalized = String(newUserData.email || "").trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === normalized);

    if (existing) {
      return { success: false, error: "An account with this email already exists." };
    }

    const salt = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const passwordHash = hashPasswordClient(newUserData.password, salt);
    const cleanName = String(newUserData.name || "").trim().replace(/\s+/g, " ");

    const newUser = {
      id: `user_${Date.now()}`,
      name: cleanName,
      email: normalized,
      passwordSalt: salt,
      passwordHash,
      profile: {
        name: cleanName,
        email: normalized,
        phone: (newUserData.phone || "").trim(),
        title: "Frontend Developer · Student Developer",
        location: "India · Open to internships",
        about: "Enthusiastic student developer learning web development and preparing for tech placements.",
        skills: ["JavaScript", "React", "Python", "DSA", "HTML5", "CSS3"],
        links: {
          github: "",
          linkedin: "",
          leetcode: "",
          hackerrank: "",
          portfolio: ""
        },
        education: [
          {
            id: `edu_${Date.now()}`,
            degree: "B.Tech in Computer Science",
            institution: "College of Engineering",
            year: "2024 - 2028",
            score: "Current Student"
          }
        ],
        experience: [],
        stats: {
          problems: 0,
          projects: 0
        }
      },
      completed: [],
      submissions: [],
      projects: [],
      activeDates: [getTodayDateString()]
    };

    const updated = [...users, newUser];
    usersRef.current = updated;
    setUsers(updated);
    saveUsersToStorage(updated);
    setCurrentEmail(newUser.email);
    return { success: true, user: newUser };
  }, [users, setCurrentEmail]);

  // Logout handler
  const logout = useCallback(() => {
    setCurrentEmail(null);
  }, [setCurrentEmail]);

  // Value object provided to consumer components
  const value = useMemo(
    () => ({
      currentUser,
      users,
      updateUser,
      login,
      signup,
      logout,
      theme,
      toggleTheme,
      themePreference,
      setThemePreference
    }),
    [currentUser, users, updateUser, login, signup, logout, theme, toggleTheme, themePreference, setThemePreference]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
