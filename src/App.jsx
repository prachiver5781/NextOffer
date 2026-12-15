// Main application router and state wrapper for NextOffer

import React, { Suspense, useContext, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Provider, ReactReduxContext } from "react-redux";
import store from "./store/store";
import { hydrateGoalsForUser, clearGoalsState } from "./store/slices/goalsSlice";
import { syncProgressFromUser, resetProgressState } from "./store/slices/progressSlice";

// Global Context Provider
import { AuthProvider, useAuth } from "./context/AuthContext";

// Page & Layout Components
import Layout from "./Layout";
import Login from "./Login";
import ProtectedRoute from "./ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./pages/NotFound";

// Lazy-loaded Route Pages for Code Splitting
const Dashboard = React.lazy(() => import("./Dashboard"));
const Library = React.lazy(() => import("./Library"));
const Practice = React.lazy(() => import("./Practice"));
const Roadmap = React.lazy(() => import("./Roadmap"));
const CareerDetails = React.lazy(() => import("./CareerDetails"));
const MockInterview = React.lazy(() => import("./MockInterview"));
const Submissions = React.lazy(() => import("./Submissions"));
const Settings = React.lazy(() => import("./Settings"));
const QuickNotes = React.lazy(() => import("./QuickNotes"));
const Profile = React.lazy(() => import("./Profile"));
const Resume = React.lazy(() => import("./Resume"));

function ModuleSuspense({ title, children }) {
  return (
    <ErrorBoundary title={`Unable to load ${title}`}>
      <Suspense
        fallback={
          <div className="dashboard-panel-card" role="status" style={{ padding: "32px", textAlign: "center" }}>
            <p style={{ margin: 0, fontWeight: 600, color: "var(--text-muted)" }}>
              Loading {title}...
            </p>
          </div>
        }
      >
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

// Inner router component that consumes AuthContext & synchronizes Redux user slices
function AppRoutes() {
  const {
    currentUser,
    updateUser,
    logout,
    theme,
    toggleTheme
  } = useAuth();
  const reduxCtx = useContext(ReactReduxContext);

  useEffect(() => {
    const appStore = reduxCtx?.store;
    if (!appStore) return;
    if (currentUser) {
      appStore.dispatch(hydrateGoalsForUser({ user: currentUser }));
      appStore.dispatch(syncProgressFromUser({ user: currentUser }));
    } else {
      appStore.dispatch(clearGoalsState());
      appStore.dispatch(resetProgressState());
    }
  }, [currentUser, reduxCtx]);

  return (
    <Routes>
      {/* Login / Auth Route */}
      <Route
        path="/login"
        element={
          currentUser ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Login
              onLoginSuccess={(user) => {
                // Handled via context session
              }}
            />
          )
        }
      />

      {/* Main Workspace Layout Routes */}
      <Route
        element={
          <Layout
            currentUser={currentUser}
            onLogout={logout}
          />
        }
      >
        {/* Index route: redirect to dashboard if logged in, otherwise login */}
        <Route
          index
          element={<Navigate to={currentUser ? "/dashboard" : "/login"} replace />}
        />

        {/* Protected Routes (Require Student Authentication) */}
        <Route element={<ProtectedRoute currentUser={currentUser} />}>
          <Route
            path="dashboard"
            element={
              <ModuleSuspense title="Dashboard">
                <Dashboard currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="topics"
            element={
              <ModuleSuspense title="Practice Library">
                <Library currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="topics/:topicId"
            element={
              <ModuleSuspense title="Coding Practice">
                <Practice currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="submissions"
            element={
              <ModuleSuspense title="Submissions">
                <Submissions currentUser={currentUser} />
              </ModuleSuspense>
            }
          />
          <Route path="progress-hub" element={<Navigate to="/submissions" replace />} />
          <Route
            path="roadmap"
            element={
              <ModuleSuspense title="Career Roadmap">
                <Roadmap currentUser={currentUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="mock-interview"
            element={
              <ModuleSuspense title="Mock Interview">
                <MockInterview currentUser={currentUser} />
              </ModuleSuspense>
            }
          />
          {/* Keep the previous URL working for saved links. */}
          <Route path="mock" element={<Navigate to="/mock-interview" replace />} />
          <Route
            path="notes"
            element={
              <ModuleSuspense title="Quick Notes">
                <QuickNotes currentUser={currentUser} />
              </ModuleSuspense>
            }
          />
          <Route path="quick-notes" element={<Navigate to="/notes" replace />} />
          <Route
            path="careers/:title"
            element={
              <ModuleSuspense title="Roadmap Details">
                <CareerDetails currentUser={currentUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="profile"
            element={
              <ModuleSuspense title="Profile">
                <Profile currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="settings"
            element={
              <ModuleSuspense title="Settings">
                <Settings theme={theme} toggleTheme={toggleTheme} />
              </ModuleSuspense>
            }
          />
          <Route
            path="projects"
            element={
              <ModuleSuspense title="Projects & Resume">
                <Resume currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
          <Route
            path="resume"
            element={
              <ModuleSuspense title="Resume Builder">
                <Resume currentUser={currentUser} updateUser={updateUser} />
              </ModuleSuspense>
            }
          />
        </Route>
      </Route>

      {/* Custom 404 Catch-All Route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

// Root export wrapping AppRoutes in AuthProvider (and default Redux Provider when standalone)
export default function App() {
  const existingRedux = useContext(ReactReduxContext);
  const content = (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );

  if (existingRedux?.store) {
    return content;
  }

  return <Provider store={store}>{content}</Provider>;
}

// Re-export common inputs & validation for backward compatibility
export * from "./ValidationInputs";
export * from "./context/AuthContext";