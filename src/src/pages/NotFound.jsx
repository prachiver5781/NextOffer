import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function NotFound() {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const currentUser = auth?.currentUser || null;

  return (
    <main
      className="not-found-page"
      style={{
        minHeight: "72vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px"
      }}
    >
      <div
        className="dashboard-panel-card"
        style={{
          maxWidth: 460,
          width: "100%",
          textAlign: "center",
          padding: "36px 28px",
          borderRadius: "var(--radius-xl)"
        }}
      >
        <div
          aria-hidden="true"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 68,
            height: 68,
            borderRadius: "50%",
            background: "rgba(99, 102, 241, 0.14)",
            border: "1px solid rgba(99, 102, 241, 0.35)",
            fontSize: 22,
            fontWeight: 800,
            color: "var(--cyan)",
            marginBottom: 14
          }}
        >
          404
        </div>

        <h1
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: "var(--text-main)",
            margin: "0 0 8px"
          }}
        >
          Page Not Found
        </h1>

        <p
          style={{
            fontSize: 13.5,
            color: "var(--text-muted)",
            lineHeight: 1.6,
            margin: "0 0 22px"
          }}
        >
          The page you are looking for does not exist or may have moved. Use the buttons below to return safely.
        </p>

        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            flexWrap: "wrap"
          }}
        >
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={() => navigate(currentUser ? "/dashboard" : "/login")}
          >
            {currentUser ? "Go to Dashboard →" : "Go to Login →"}
          </button>
          <button
            type="button"
            className="btn-secondary-dark"
            onClick={() => navigate(-1)}
          >
            ← Go Back
          </button>
        </div>
      </div>
    </main>
  );
}
