import React from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { createAppStore } from "../store/store";
import { hydrateGoalsForUser } from "../store/slices/goalsSlice";
import { syncProgressFromUser } from "../store/slices/progressSlice";
import {
  AuthProvider,
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY
} from "../context/AuthContext";

export function createTestUser(overrides = {}) {
  const email = overrides.email || "student@college.edu";
  const name = overrides.name || "Test Student";
  return {
    id: overrides.id || "user_test_1",
    name,
    email,
    password: overrides.password || "pass123",
    activeDates: overrides.activeDates || [],
    completed: overrides.completed || [],
    submissions: overrides.submissions || [],
    projects: overrides.projects || [],
    profile: {
      name,
      email,
      phone: "",
      targetRole: "Software Engineer",
      location: "India",
      about: "",
      skills: ["JavaScript", "React"],
      education: [{ id: "edu_1", degree: "B.Tech CSE", institution: "College", year: "2024 - 2028" }],
      links: {},
      stats: { problems: 0, projects: 0 },
      ...(overrides.profile || {})
    },
    ...overrides
  };
}

export function seedTestAuth(users = [], activeEmail = null) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  if (activeEmail) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(activeEmail));
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

export function renderWithProviders(
  ui,
  {
    route = "/",
    withAuthProvider = false,
    users = null,
    activeEmail = null,
    store = null,
    preloadedState = undefined,
    user = null
  } = {}
) {
  if (Array.isArray(users)) {
    seedTestAuth(users, activeEmail);
  }

  const appStore = store || createAppStore(preloadedState);
  const targetUser =
    user ||
    (Array.isArray(users) && activeEmail
      ? users.find((u) => u.email?.toLowerCase() === activeEmail.toLowerCase()) || null
      : null);

  if (targetUser) {
    appStore.dispatch(hydrateGoalsForUser({ user: targetUser }));
    appStore.dispatch(syncProgressFromUser({ user: targetUser }));
  }

  const wrapped = withAuthProvider ? <AuthProvider>{ui}</AuthProvider> : ui;
  const result = render(
    <Provider store={appStore}>
      <MemoryRouter initialEntries={[route]}>{wrapped}</MemoryRouter>
    </Provider>
  );

  return { ...result, store: appStore };
}
