import React, { useState, useEffect } from "react";
import { StrictPhoneInput } from "../../ValidationInputs";
import {
  validateProfileForm,
  validateEmail,
  validatePhone,
  isValidAvatarUrl,
  focusFirstInvalidField
} from "../../utils/validationUtils";

const LIVE_FIELDS = new Set([
  "name",
  "email",
  "phone",
  "avatarUrl",
  "about",
  "educationDegree",
  "educationInstitution",
  "educationBatch",
  "educationYear",
  "educationScore",
  "github",
  "linkedin",
  "leetcode",
  "hackerrank",
  "portfolio"
]);

const PROFILE_FIELD_IDS = {
  name: "profile-name",
  email: "profile-email",
  phone: "profile-phone",
  avatarUrl: "profile-avatar",
  educationDegree: "profile-edu-degree",
  educationInstitution: "profile-edu-inst",
  educationBatch: "profile-edu-batch",
  educationYear: "profile-edu-year",
  educationScore: "profile-edu-score",
  about: "profile-about",
  github: "profile-github",
  linkedin: "profile-linkedin",
  leetcode: "profile-leetcode",
  hackerrank: "profile-hackerrank",
  portfolio: "profile-portfolio"
};

export default function ProfileForm({ isOpen, initialData, onSave, onCancel }) {
  const [formState, setFormState] = useState(initialData);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormState(initialData);
      setTouched({});
      setPreviewFailed(false);

      // Validate pre-existing non-empty data without silently clearing saved values
      const check = validateProfileForm(initialData);
      const initialErrors = {};
      if (initialData?.name?.trim() && check.errors.name) initialErrors.name = check.errors.name;
      if (initialData?.email?.trim() && check.errors.email) initialErrors.email = check.errors.email;
      if (initialData?.phone?.trim() && check.errors.phone) initialErrors.phone = check.errors.phone;
      if (initialData?.avatarUrl?.trim() && check.errors.avatarUrl) initialErrors.avatarUrl = check.errors.avatarUrl;
      for (const linkKey of ["github", "linkedin", "leetcode", "hackerrank", "portfolio"]) {
        if (initialData?.links?.[linkKey]?.trim() && check.errors[linkKey]) {
          initialErrors[linkKey] = check.errors[linkKey];
        }
      }
      for (const eduKey of ["educationDegree", "educationInstitution", "educationBatch", "educationYear", "educationScore"]) {
        if (check.errors[eduKey]) initialErrors[eduKey] = check.errors[eduKey];
      }
      setErrors(initialErrors);
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const syncFieldValidation = (nextState, field, forceValidate = false) => {
    if (!LIVE_FIELDS.has(field)) return;
    if (!forceValidate && !touched[field] && !errors[field]) return;

    const result = validateProfileForm(nextState);
    const eduKeys = [
      "educationDegree",
      "educationInstitution",
      "educationBatch",
      "educationYear",
      "educationScore"
    ];
    const keysToSync = eduKeys.includes(field) ? eduKeys : [field];

    setErrors((prev) => {
      const next = { ...prev };
      keysToSync.forEach((k) => {
        if (result.errors[k]) {
          next[k] = result.errors[k];
        } else {
          delete next[k];
        }
      });
      return next;
    });
  };

  const handleFieldChange = (field, value) => {
    let cleanValue = value;
    if (field === "email") {
      cleanValue = value.replace(/\s/g, "");
    }
    const nextState = { ...formState, [field]: cleanValue };
    setFormState(nextState);

    if (field === "avatarUrl") {
      setPreviewFailed(false);
    }

    const shouldValidateNow =
      field === "email" ||
      field === "phone" ||
      field === "avatarUrl" ||
      field === "about" ||
      field === "educationBatch" ||
      field === "educationYear" ||
      field === "educationScore";
    syncFieldValidation(nextState, field, shouldValidateNow);
  };

  const handleLinkChange = (platform, value) => {
    const nextState = {
      ...formState,
      links: { ...(formState.links || {}), [platform]: value }
    };
    setFormState(nextState);
    syncFieldValidation(nextState, platform, true);
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    syncFieldValidation(formState, field, true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateProfileForm(formState);
    if (!result.isValid) {
      setErrors(result.errors);
      focusFirstInvalidField(result.errors, PROFILE_FIELD_IDS);
      return;
    }
    onSave(formState);
  };

  const links = formState.links || {};
  const emailValidNow = Boolean(formState.email?.trim()) && validateEmail(formState.email).isValid;
  const phoneValidNow = Boolean(formState.phone?.trim()) && validatePhone(formState.phone).isValid;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-profile-heading">
      <div className="modal-dialog-card wide">
        <div className="modal-header-row">
          <div>
            <span className="badge-tag-purple" style={{ marginBottom: "6px" }}>PROFILE SETTINGS</span>
            <h3 id="edit-profile-heading" style={{ margin: 0 }}>Edit Personal & Professional Profile</h3>
          </div>
          <button
            type="button"
            className="close-modal-btn"
            aria-label="Close edit profile modal"
            onClick={onCancel}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="custom-form" noValidate>
          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-name">Full Name *</label>
              <input
                id="profile-name"
                type="text"
                className={`custom-input ${errors.name ? "invalid" : ""}`}
                value={formState.name || ""}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                onBlur={() => handleBlur("name")}
                aria-invalid={Boolean(errors.name)}
                placeholder="e.g. Ruhani Sharma"
              />
              {errors.name && <span className="field-validation-msg error" role="alert">{errors.name}</span>}
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-email">Email Address *</label>
              <input
                id="profile-email"
                type="email"
                className={`custom-input ${errors.email ? "invalid" : emailValidNow ? "valid" : ""}`}
                value={formState.email || ""}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                aria-invalid={Boolean(errors.email)}
                placeholder="e.g. ruhani@college.edu"
              />
              {errors.email ? (
                <span className="field-validation-msg error" role="alert">{errors.email}</span>
              ) : emailValidNow && touched.email ? (
                <span className="field-validation-msg success">✓ Valid email format</span>
              ) : null}
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-role">Target Job Role</label>
              <input
                id="profile-role"
                type="text"
                className="custom-input"
                value={formState.targetRole || ""}
                onChange={(e) => handleFieldChange("targetRole", e.target.value)}
                placeholder="e.g. Frontend Developer / Software Engineer"
              />
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-phone">
                <span>Phone Number</span>
                <span className="field-constraint-tag">Optional · 10 digits (6–9 start)</span>
              </label>
              <StrictPhoneInput
                id="profile-phone"
                value={formState.phone || ""}
                onChange={(val) => handleFieldChange("phone", val)}
                onBlur={() => handleBlur("phone")}
                className={`custom-input ${errors.phone ? "invalid" : phoneValidNow ? "valid" : ""}`}
                ariaInvalid={Boolean(errors.phone)}
                placeholder="e.g. 9876543210"
              />
              {errors.phone ? (
                <span className="field-validation-msg error" role="alert">{errors.phone}</span>
              ) : phoneValidNow ? (
                <span className="field-validation-msg success">✓ Valid 10-digit Indian mobile number</span>
              ) : null}
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-location">Location & Availability</label>
              <input
                id="profile-location"
                type="text"
                className="custom-input"
                value={formState.location || ""}
                onChange={(e) => handleFieldChange("location", e.target.value)}
                placeholder="e.g. Delhi, India · Open to internships"
              />
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-avatar">Profile Picture URL (Optional)</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <input
                  id="profile-avatar"
                  type="url"
                  className={`custom-input ${errors.avatarUrl ? "invalid" : ""}`}
                  value={formState.avatarUrl || ""}
                  onChange={(e) => handleFieldChange("avatarUrl", e.target.value)}
                  onBlur={() => handleBlur("avatarUrl")}
                  aria-invalid={Boolean(errors.avatarUrl)}
                  placeholder="https://avatars.githubusercontent.com/..."
                />
                {formState.avatarUrl && isValidAvatarUrl(formState.avatarUrl) && !previewFailed && (
                  <img
                    src={formState.avatarUrl.trim()}
                    alt="Avatar preview"
                    onError={() => setPreviewFailed(true)}
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: "1px solid var(--border-main)",
                      flexShrink: 0
                    }}
                  />
                )}
              </div>
              {errors.avatarUrl && <span className="field-validation-msg error" role="alert">{errors.avatarUrl}</span>}
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-interests">Career Interests</label>
              <input
                id="profile-interests"
                type="text"
                className="custom-input"
                value={formState.careerInterests || ""}
                onChange={(e) => handleFieldChange("careerInterests", e.target.value)}
                placeholder="e.g. Web Development, System Design, Cloud"
              />
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-edu-degree">Current Degree / Education</label>
              <input
                id="profile-edu-degree"
                type="text"
                className={`custom-input ${errors.educationDegree ? "invalid" : ""}`}
                value={formState.educationDegree || ""}
                onChange={(e) => handleFieldChange("educationDegree", e.target.value)}
                onBlur={() => handleBlur("educationDegree")}
                aria-invalid={Boolean(errors.educationDegree)}
                placeholder="e.g. B.Tech in Computer Science"
              />
              {errors.educationDegree && (
                <span className="field-validation-msg error" role="alert">{errors.educationDegree}</span>
              )}
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-edu-inst">College / Institution</label>
              <input
                id="profile-edu-inst"
                type="text"
                className={`custom-input ${errors.educationInstitution ? "invalid" : ""}`}
                value={formState.educationInstitution || ""}
                onChange={(e) => handleFieldChange("educationInstitution", e.target.value)}
                onBlur={() => handleBlur("educationInstitution")}
                aria-invalid={Boolean(errors.educationInstitution)}
                placeholder="e.g. XYZ Institute of Technology"
              />
              {errors.educationInstitution && (
                <span className="field-validation-msg error" role="alert">{errors.educationInstitution}</span>
              )}
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-edu-spec">Specialization (Optional)</label>
              <input
                id="profile-edu-spec"
                type="text"
                className="custom-input"
                value={formState.educationSpecialization || ""}
                onChange={(e) => handleFieldChange("educationSpecialization", e.target.value)}
                placeholder="e.g. Artificial Intelligence"
              />
            </div>
          </div>

          <div className="profile-form-grid-2">
            <div className="form-field-group">
              <label htmlFor="profile-edu-batch">Admission Year / Batch</label>
              <input
                id="profile-edu-batch"
                type="text"
                className={`custom-input ${errors.educationBatch ? "invalid" : ""}`}
                value={formState.educationBatch || ""}
                onChange={(e) => handleFieldChange("educationBatch", e.target.value)}
                onBlur={() => handleBlur("educationBatch")}
                aria-invalid={Boolean(errors.educationBatch)}
                placeholder="e.g. 2024 or 2024 - 2028"
              />
              {errors.educationBatch && (
                <span className="field-validation-msg error" role="alert">{errors.educationBatch}</span>
              )}
            </div>

            <div className="form-field-group">
              <label htmlFor="profile-edu-year">Graduation Year</label>
              <input
                id="profile-edu-year"
                type="text"
                className={`custom-input ${errors.educationYear ? "invalid" : ""}`}
                value={formState.educationYear || ""}
                onChange={(e) => handleFieldChange("educationYear", e.target.value)}
                onBlur={() => handleBlur("educationYear")}
                aria-invalid={Boolean(errors.educationYear)}
                placeholder="e.g. 2028"
              />
              {errors.educationYear && (
                <span className="field-validation-msg error" role="alert">{errors.educationYear}</span>
              )}
            </div>
          </div>

          <div className="form-field-group">
            <label htmlFor="profile-edu-score">CGPA / Percentage (Optional)</label>
            <input
              id="profile-edu-score"
              type="text"
              className={`custom-input ${errors.educationScore ? "invalid" : ""}`}
              value={formState.educationScore || ""}
              onChange={(e) => handleFieldChange("educationScore", e.target.value)}
              onBlur={() => handleBlur("educationScore")}
              aria-invalid={Boolean(errors.educationScore)}
              placeholder="e.g. 8.9 CGPA or 88%"
            />
            {errors.educationScore && (
              <span className="field-validation-msg error" role="alert">{errors.educationScore}</span>
            )}
          </div>

          <div className="form-field-group">
            <label htmlFor="profile-about">
              <span>Professional Bio</span>
              <span className="field-constraint-tag">{(formState.about || "").length}/600</span>
            </label>
            <textarea
              id="profile-about"
              rows={3}
              className={`custom-textarea ${errors.about ? "invalid" : ""}`}
              value={formState.about || ""}
              onChange={(e) => handleFieldChange("about", e.target.value)}
              onBlur={() => handleBlur("about")}
              aria-invalid={Boolean(errors.about)}
              placeholder="Summarize your technical interests, strengths, and placement goals..."
            />
            {errors.about && <span className="field-validation-msg error" role="alert">{errors.about}</span>}
          </div>

          <div style={{ borderTop: "1px solid var(--border-main)", paddingTop: "14px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 12px", color: "var(--text-main)" }}>
              Professional Links
            </h4>

            <div className="profile-form-grid-2">
              <div className="form-field-group">
                <label htmlFor="profile-github">GitHub Profile URL</label>
                <input
                  id="profile-github"
                  type="text"
                  className={`custom-input ${errors.github ? "invalid" : ""}`}
                  value={links.github || ""}
                  onChange={(e) => handleLinkChange("github", e.target.value)}
                  onBlur={() => handleBlur("github")}
                  aria-invalid={Boolean(errors.github)}
                  placeholder="https://github.com/username"
                />
                {errors.github && <span className="field-validation-msg error" role="alert">{errors.github}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="profile-linkedin">LinkedIn Profile URL</label>
                <input
                  id="profile-linkedin"
                  type="text"
                  className={`custom-input ${errors.linkedin ? "invalid" : ""}`}
                  value={links.linkedin || ""}
                  onChange={(e) => handleLinkChange("linkedin", e.target.value)}
                  onBlur={() => handleBlur("linkedin")}
                  aria-invalid={Boolean(errors.linkedin)}
                  placeholder="https://linkedin.com/in/username"
                />
                {errors.linkedin && <span className="field-validation-msg error" role="alert">{errors.linkedin}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="profile-leetcode">LeetCode Profile URL</label>
                <input
                  id="profile-leetcode"
                  type="text"
                  className={`custom-input ${errors.leetcode ? "invalid" : ""}`}
                  value={links.leetcode || ""}
                  onChange={(e) => handleLinkChange("leetcode", e.target.value)}
                  onBlur={() => handleBlur("leetcode")}
                  aria-invalid={Boolean(errors.leetcode)}
                  placeholder="https://leetcode.com/u/username"
                />
                {errors.leetcode && <span className="field-validation-msg error" role="alert">{errors.leetcode}</span>}
              </div>

              <div className="form-field-group">
                <label htmlFor="profile-hackerrank">HackerRank Profile URL</label>
                <input
                  id="profile-hackerrank"
                  type="text"
                  className={`custom-input ${errors.hackerrank ? "invalid" : ""}`}
                  value={links.hackerrank || ""}
                  onChange={(e) => handleLinkChange("hackerrank", e.target.value)}
                  onBlur={() => handleBlur("hackerrank")}
                  aria-invalid={Boolean(errors.hackerrank)}
                  placeholder="https://hackerrank.com/profile/username"
                />
                {errors.hackerrank && <span className="field-validation-msg error" role="alert">{errors.hackerrank}</span>}
              </div>
            </div>

            <div className="form-field-group" style={{ marginTop: "12px" }}>
              <label htmlFor="profile-portfolio">Portfolio Website URL</label>
              <input
                id="profile-portfolio"
                type="text"
                className={`custom-input ${errors.portfolio ? "invalid" : ""}`}
                value={links.portfolio || ""}
                onChange={(e) => handleLinkChange("portfolio", e.target.value)}
                onBlur={() => handleBlur("portfolio")}
                aria-invalid={Boolean(errors.portfolio)}
                placeholder="https://yourportfolio.dev"
              />
              {errors.portfolio && <span className="field-validation-msg error" role="alert">{errors.portfolio}</span>}
            </div>
          </div>

          {Object.keys(errors).length > 0 && (
            <div className="form-error-banner" role="alert">
              ⚠️ Please fix the highlighted validation errors before saving.
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
            <button type="button" className="btn-secondary-dark" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-gradient">
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
