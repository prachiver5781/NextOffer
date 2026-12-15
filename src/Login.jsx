import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StrictEmailInput, StrictPhoneInput } from "./ValidationInputs";
import {
  useAuth,
  loadUsersFromStorage,
  saveUsersToStorage,
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY
} from "./context/AuthContext";
import {
  evaluatePasswordRequirements,
  focusFirstInvalidField,
  validateLoginForm,
  validatePhone,
  validateSignupForm
} from "./utils/validationUtils";

export { USERS_STORAGE_KEY, SESSION_STORAGE_KEY, loadUsersFromStorage, saveUsersToStorage };

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const { login, signup } = useAuth();

  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const pwRules = useMemo(() => evaluatePasswordRequirements(password), [password]);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;

    setFormError("");
    setFieldErrors({});

    if (mode === "create") {
      const validation = validateSignupForm({
        name,
        email,
        phone,
        password,
        confirmPassword
      });

      if (!validation.isValid) {
        setFieldErrors(validation.errors);
        focusFirstInvalidField(validation.errors, {
          name: "auth-fullname",
          email: "auth-email",
          phone: "auth-phone",
          password: "auth-password",
          confirmPassword: "auth-confirm-password"
        });
        return;
      }

      submitLockRef.current = true;
      setIsSubmitting(true);

      const res = signup({
        name: validation.clean.name,
        email: validation.clean.email,
        phone: validation.clean.phone,
        password
      });

      if (!res.success) {
        setFormError(res.error);
        submitLockRef.current = false;
        setIsSubmitting(false);
        return;
      }

      if (onLoginSuccess) onLoginSuccess(res.user);
      submitLockRef.current = false;
      setIsSubmitting(false);
      navigate("/dashboard");
      return;
    }

    const loginCheck = validateLoginForm({ email, password });
    if (!loginCheck.isValid) {
      setFieldErrors(loginCheck.errors);
      focusFirstInvalidField(loginCheck.errors, {
        email: "auth-email",
        password: "auth-password"
      });
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    const res = login(loginCheck.clean.email, loginCheck.clean.password);
    if (!res.success) {
      setFormError(res.error);
      submitLockRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (onLoginSuccess) onLoginSuccess(res.user);
    submitLockRef.current = false;
    setIsSubmitting(false);
    navigate("/dashboard");
  };

  return (
    <div className="login-screen-wrapper">
      <div className="auth-form-card">
        <div className="auth-brand-header">
          <div className="brand-icon-box">⚡</div>
          <div>
            <h2 style={{ fontSize: "20px", fontWeight: 800 }}>
              Next<span>Offer</span>
            </h2>
            <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Student Placement Prep Portal
            </p>
          </div>
        </div>

        <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "6px" }}>
          {mode === "login" ? "Welcome back" : "Create Student Account"}
        </h3>
        <p style={{ color: "var(--text-muted)", fontSize: "13.5px", marginBottom: "18px" }}>
          {mode === "login"
            ? "Sign in to access your Dashboard, Practice Library, Roadmaps, and Submissions."
            : "Register your student account with a valid email address and strong password."}
        </p>

        <form onSubmit={handleSubmit} className="custom-form" noValidate>
          {mode === "create" && (
            <div className="form-field-group">
              <label htmlFor="auth-fullname">Full Name *</label>
              <input
                id="auth-fullname"
                type="text"
                className={`custom-input ${fieldErrors.name ? "invalid" : ""}`}
                placeholder="e.g. Ruhani Sharma"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "auth-fullname-err" : undefined}
              />
              {fieldErrors.name && (
                <span id="auth-fullname-err" className="field-error-msg" role="alert">
                  {fieldErrors.name}
                </span>
              )}
            </div>
          )}

          <div className="form-field-group">
            <label htmlFor="auth-email">
              <span>Email Address *</span>
              <span className="field-constraint-tag">Valid email format</span>
            </label>
            <StrictEmailInput
              id="auth-email"
              value={email}
              onChange={(val) => {
                setEmail(val);
                clearFieldError("email");
              }}
              className={`custom-input ${fieldErrors.email ? "invalid" : ""}`}
              placeholder="e.g. ruhani@student.edu"
              showStatus={!fieldErrors.email}
            />
            {fieldErrors.email && (
              <span className="field-error-msg" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          {mode === "create" && (
            <div className="form-field-group">
              <label htmlFor="auth-phone">
                <span>Phone Number</span>
                <span className="field-constraint-tag">Optional · 10-digit Indian mobile</span>
              </label>
              <StrictPhoneInput
                id="auth-phone"
                value={phone}
                onChange={(val) => {
                  setPhone(val);
                  if (!val) {
                    clearFieldError("phone");
                  } else {
                    const check = validatePhone(val, { required: false });
                    if (!check.isValid) {
                      setFieldErrors((prev) => ({ ...prev, phone: check.error }));
                    } else {
                      clearFieldError("phone");
                    }
                  }
                }}
                className={`custom-input ${fieldErrors.phone ? "invalid" : phone && validatePhone(phone).isValid ? "valid" : ""}`}
                placeholder="e.g. 9876543210"
                ariaInvalid={Boolean(fieldErrors.phone)}
              />
              {fieldErrors.phone && (
                <span className="field-error-msg" role="alert">
                  {fieldErrors.phone}
                </span>
              )}
              {!fieldErrors.phone && phone && validatePhone(phone).isValid && (
                <span className="field-validation-msg success">
                  ✓ Valid 10-digit Indian mobile number
                </span>
              )}
            </div>
          )}

          <div className="form-field-group">
            <label htmlFor="auth-password">Password *</label>
            <div className="auth-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                className={`custom-input ${fieldErrors.password ? "invalid" : ""}`}
                placeholder={mode === "create" ? "Create a strong password" : "Enter your password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="field-error-msg" role="alert">
                {fieldErrors.password}
              </span>
            )}

            {mode === "create" && (
              <ul className="auth-password-checklist" aria-label="Password requirements">
                <li className={pwRules.minLength ? "met" : ""}>
                  {pwRules.minLength ? "✓" : "○"} Minimum 8 characters
                </li>
                <li className={pwRules.hasUppercase ? "met" : ""}>
                  {pwRules.hasUppercase ? "✓" : "○"} At least 1 uppercase letter (A-Z)
                </li>
                <li className={pwRules.hasLowercase ? "met" : ""}>
                  {pwRules.hasLowercase ? "✓" : "○"} At least 1 lowercase letter (a-z)
                </li>
                <li className={pwRules.hasNumber ? "met" : ""}>
                  {pwRules.hasNumber ? "✓" : "○"} At least 1 number (0-9)
                </li>
                <li className={pwRules.hasSpecial ? "met" : ""}>
                  {pwRules.hasSpecial ? "✓" : "○"} At least 1 special character (!@#$...)
                </li>
              </ul>
            )}
          </div>

          {mode === "create" && (
            <div className="form-field-group">
              <label htmlFor="auth-confirm-password">Confirm Password *</label>
              <div className="auth-password-wrap">
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  className={`custom-input ${fieldErrors.confirmPassword ? "invalid" : ""}`}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError("confirmPassword");
                  }}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <span className="field-error-msg" role="alert">
                  {fieldErrors.confirmPassword}
                </span>
              )}
            </div>
          )}

          {formError && (
            <div className="auth-form-alert" role="alert">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary-gradient"
            style={{ width: "100%", justifyContent: "center", padding: "12px", marginTop: "4px" }}
          >
            {isSubmitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
              ? "Sign In →"
              : "Create Account →"}
          </button>

          <div style={{ textAlign: "center", marginTop: "14px", fontSize: "13px", color: "var(--text-muted)" }}>
            {mode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  style={{ background: "none", border: "none", color: "#818cf8", fontWeight: 700, cursor: "pointer" }}
                  onClick={() => handleModeSwitch("create")}
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already registered?{" "}
                <button
                  type="button"
                  style={{ background: "none", border: "none", color: "#818cf8", fontWeight: 700, cursor: "pointer" }}
                  onClick={() => handleModeSwitch("login")}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
