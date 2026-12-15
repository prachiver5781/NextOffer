import {
  isValidEmail,
  isValidUrl,
  sanitizePhoneInput,
  validatePlatformLink,
  PLATFORM_RULES
} from "../ValidationInputs";

export {
  isValidEmail,
  isValidUrl,
  sanitizePhoneInput,
  validatePlatformLink,
  PLATFORM_RULES
};

export const INDIAN_PHONE_ERROR = "Please enter a valid 10-digit Indian mobile number.";
export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Validates an Indian mobile number (exactly 10 numeric digits starting with 6-9).
 * Returns { isValid, normalized, error }.
 */
export function validatePhone(phone = "", { required = false } = {}) {
  const raw = String(phone ?? "").trim();
  if (!raw) {
    return required
      ? { isValid: false, normalized: "", error: INDIAN_PHONE_ERROR }
      : { isValid: true, normalized: "", error: "" };
  }

  if (!INDIAN_MOBILE_REGEX.test(raw)) {
    return { isValid: false, normalized: raw, error: INDIAN_PHONE_ERROR };
  }

  return { isValid: true, normalized: raw, error: "" };
}

export function isValidPhone(phone) {
  return validatePhone(phone, { required: false }).isValid;
}

/**
 * Validates an email address with format and whitespace checks.
 */
export function validateEmail(email = "", { required = true } = {}) {
  const raw = String(email ?? "");
  const trimmed = raw.trim().toLowerCase();

  if (!trimmed) {
    return required
      ? { isValid: false, normalized: "", error: "Email address is required." }
      : { isValid: true, normalized: "", error: "" };
  }

  if (/\s/.test(raw.trim()) || !isValidEmail(trimmed)) {
    return {
      isValid: false,
      normalized: trimmed,
      error: "Please enter a valid email address (e.g. student@college.edu)."
    };
  }

  return { isValid: true, normalized: trimmed, error: "" };
}

/**
 * Validates full name: trimmed, >= 2 meaningful characters, letters/spaces/hyphens/apostrophes/dots only.
 */
export function validateName(rawName = "", { required = true } = {}) {
  const normalized = String(rawName || "").trim().replace(/\s+/g, " ");
  if (!normalized) {
    return required
      ? { isValid: false, normalized: "", error: "Full name is required." }
      : { isValid: true, normalized: "", error: "" };
  }

  const meaningfulChars = normalized.replace(/[\s'’.-]/g, "");
  if (meaningfulChars.length < 2) {
    return {
      isValid: false,
      normalized,
      error: "Full name must contain at least 2 meaningful characters."
    };
  }

  const validPattern = /^[\p{L}\s'’.-]{2,80}$/u;
  if (!validPattern.test(normalized)) {
    return {
      isValid: false,
      normalized,
      error: "Full name can contain letters, spaces, hyphens, and apostrophes only."
    };
  }

  return { isValid: true, normalized, error: "" };
}

export const validateFullName = validateName;

/**
 * Validates an optional strict HTTP(S) URL and blocks unsafe schemes like javascript: or data:.
 */
export function isValidHttpUrl(url) {
  if (!url || !String(url).trim()) return true;
  const trimmed = String(url).trim();
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) {
    return isValidUrl(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(url) {
  if (!url || !String(url).trim()) return "";
  const clean = String(url).trim();
  if (/^(javascript|data|vbscript):/i.test(clean)) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

export function isValidAvatarUrl(url) {
  if (!url || !String(url).trim()) return true;
  return isValidHttpUrl(url);
}

export function validateGitHubUrl(url = "", { required = false } = {}) {
  const clean = String(url || "").trim();
  if (!clean) {
    return required
      ? { isValid: false, normalized: "", error: "GitHub profile URL is required." }
      : { isValid: true, normalized: "", error: "" };
  }
  if (/^(javascript|data|vbscript):/i.test(clean)) {
    return { isValid: false, normalized: clean, error: "Unsafe URL scheme is not allowed." };
  }
  const check = validatePlatformLink("github", clean);
  return {
    isValid: check.isValid,
    normalized: check.isValid ? PLATFORM_RULES.github.normalize(clean) : clean,
    error: check.isValid ? "" : check.message
  };
}

export function validateLinkedInUrl(url = "", { required = false } = {}) {
  const clean = String(url || "").trim();
  if (!clean) {
    return required
      ? { isValid: false, normalized: "", error: "LinkedIn profile URL is required." }
      : { isValid: true, normalized: "", error: "" };
  }
  if (/^(javascript|data|vbscript):/i.test(clean)) {
    return { isValid: false, normalized: clean, error: "Unsafe URL scheme is not allowed." };
  }
  const check = validatePlatformLink("linkedin", clean);
  return {
    isValid: check.isValid,
    normalized: check.isValid ? PLATFORM_RULES.linkedin.normalize(clean) : clean,
    error: check.isValid ? "" : check.message
  };
}

export function validateProjectUrl(url = "", { platform = "general", required = false } = {}) {
  const clean = String(url || "").trim();
  if (!clean) {
    return required
      ? { isValid: false, normalized: "", error: "URL is required." }
      : { isValid: true, normalized: "", error: "" };
  }
  if (/^(javascript|data|vbscript):/i.test(clean)) {
    return { isValid: false, normalized: clean, error: "Unsafe URL scheme is not allowed." };
  }
  if (platform === "github") {
    const valid = /^(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_.-]+(\/[a-zA-Z0-9_.-]+)*\/?$/i.test(clean);
    return {
      isValid: valid,
      normalized: valid ? normalizeExternalUrl(clean) : clean,
      error: valid ? "" : "Enter a valid GitHub repository URL (e.g. https://github.com/user/repo)."
    };
  }
  const valid = isValidHttpUrl(clean);
  return {
    isValid: valid,
    normalized: valid ? normalizeExternalUrl(clean) : clean,
    error: valid ? "" : "Enter a valid website URL starting with https:// or http://."
  };
}

function parseYearField(rawValue) {
  const clean = String(rawValue || "").trim();
  if (!clean) return { empty: true, years: [] };
  if (/[a-zA-Z]/.test(clean)) {
    return { empty: false, invalid: "Year fields cannot contain letters (use 4-digit years like 2024 or 2024 - 2028)." };
  }
  if (!/^\d{4}(\s*[-–]\s*\d{4})?$/.test(clean)) {
    return { empty: false, invalid: "Enter a 4-digit year or range (e.g. 2024 or 2024 - 2028)." };
  }
  const years = clean.split(/[-–]/).map((part) => Number(part.trim()));
  const maxAllowedYear = new Date().getFullYear() + 10;
  for (const yr of years) {
    if (yr < 1950 || yr > maxAllowedYear) {
      return { empty: false, invalid: `Year must be between 1950 and ${maxAllowedYear}.` };
    }
  }
  if (years.length === 2 && years[1] < years[0]) {
    return { empty: false, invalid: "End year cannot be earlier than start year." };
  }
  return { empty: false, years };
}

/**
 * Validates an education entry: institution, degree, admission/graduation years, and CGPA/percentage.
 */
export function validateEducation(edu = {}, { requireCore = true } = {}) {
  const errors = {};
  const degree = String(edu.degree || "").trim();
  const institution = String(edu.institution || "").trim();
  const specialization = String(edu.specialization || "").trim();
  const batch = String(edu.batch || "").trim();
  const year = String(edu.year || "").trim();
  const score = String(edu.score || "").trim();

  const hasAny = Boolean(degree || institution || specialization || batch || year || score);

  if (requireCore || hasAny) {
    if (!degree || degree.length < 2 || /^\d+$/.test(degree)) {
      errors.degree = "Please enter a valid degree (e.g. B.Tech CSE).";
    }
    if (!institution || institution.length < 2 || /^\d+$/.test(institution)) {
      errors.institution = "Please enter a valid college or institution name.";
    }
  }

  const parsedBatch = parseYearField(batch);
  if (parsedBatch.invalid) {
    errors.batch = parsedBatch.invalid;
  }

  const parsedYear = parseYearField(year);
  if (parsedYear.invalid) {
    errors.year = parsedYear.invalid;
  }

  if (!errors.batch && !errors.year && parsedBatch.years.length > 0 && parsedYear.years.length > 0) {
    const admissionYear = parsedBatch.years[0];
    const gradYear = parsedYear.years[parsedYear.years.length - 1];
    if (gradYear < admissionYear) {
      errors.year = "Graduation year cannot be earlier than admission year.";
    }
  }

  if (score) {
    if (/-/.test(score)) {
      errors.score = "Score cannot be negative.";
    } else if (/^.*%.*$/.test(score) || /percent/i.test(score)) {
      const match = score.match(/^(\d+(?:\.\d+)?)\s*(?:%|percent)?$/i);
      const val = match ? Number(match[1]) : NaN;
      if (Number.isNaN(val) || val < 0 || val > 100) {
        errors.score = "Percentage must be between 0% and 100%.";
      }
    } else if (/cgpa|gpa|\/4|\/10/i.test(score)) {
      const isScale4 = /\/4\b/i.test(score);
      const maxScale = isScale4 ? 4 : 10;
      const match = score.match(/^(\d+(?:\.\d+)?)\s*(?:\/\s*(?:4|10)|cgpa|gpa)?$/i);
      const val = match ? Number(match[1]) : NaN;
      if (Number.isNaN(val) || val < 0 || val > maxScale) {
        errors.score = `CGPA must be between 0 and ${maxScale}.`;
      }
    } else if (/^\d+(?:\.\d+)?$/.test(score)) {
      const val = Number(score);
      if (val < 0 || val > 100) {
        errors.score = "Enter a valid CGPA (0–10) or percentage (0–100%).";
      }
    } else {
      errors.score = "Enter a valid CGPA (e.g. 8.9 CGPA) or percentage (e.g. 88%).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export const validateEducationEntry = validateEducation;

/**
 * Validates all editable fields of the Profile form.
 */
export function validateProfileForm(data = {}) {
  const errors = {};

  const nameCheck = validateName(data.name || "");
  if (!nameCheck.isValid) {
    errors.name = nameCheck.error;
  }

  const emailCheck = validateEmail(data.email || "", { required: true });
  if (!emailCheck.isValid) {
    errors.email = emailCheck.error;
  }

  const phoneCheck = validatePhone(data.phone || "", { required: false });
  if (!phoneCheck.isValid) {
    errors.phone = phoneCheck.error;
  }

  if (data.avatarUrl && !isValidAvatarUrl(data.avatarUrl)) {
    errors.avatarUrl = "Please enter a valid image URL starting with https:// or http://.";
  }

  if (data.about && data.about.trim().length > 600) {
    errors.about = "Professional bio must be 600 characters or fewer.";
  }

  const eduCheck = validateEducation(
    {
      degree: data.educationDegree,
      institution: data.educationInstitution,
      specialization: data.educationSpecialization,
      batch: data.educationBatch,
      year: data.educationYear,
      score: data.educationScore
    },
    { requireCore: false }
  );
  if (!eduCheck.isValid) {
    if (eduCheck.errors.degree) errors.educationDegree = eduCheck.errors.degree;
    if (eduCheck.errors.institution) errors.educationInstitution = eduCheck.errors.institution;
    if (eduCheck.errors.batch) errors.educationBatch = eduCheck.errors.batch;
    if (eduCheck.errors.year) errors.educationYear = eduCheck.errors.year;
    if (eduCheck.errors.score) errors.educationScore = eduCheck.errors.score;
  }

  const links = data.links || {};
  const ghCheck = validateGitHubUrl(links.github || "");
  if (!ghCheck.isValid) errors.github = `Invalid GitHub URL: ${ghCheck.error}`;

  const liCheck = validateLinkedInUrl(links.linkedin || "");
  if (!liCheck.isValid) errors.linkedin = `Invalid LinkedIn URL: ${liCheck.error}`;

  for (const [key, label] of [
    ["leetcode", "LeetCode"],
    ["hackerrank", "HackerRank"],
    ["portfolio", "Portfolio"]
  ]) {
    const val = links[key];
    if (val && val.trim()) {
      const result = validatePlatformLink(key, val);
      if (!result.isValid) {
        errors[key] = `Invalid ${label} URL: ${result.message}`;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Evaluates password strength rules individually for interactive checklist UI.
 */
export function evaluatePasswordRequirements(password = "") {
  const str = String(password || "");
  const notWhitespaceOnly = str.length > 0 && str.trim().length > 0;
  const minLength = str.length >= 8;
  const hasUppercase = /[A-Z]/.test(str);
  const hasLowercase = /[a-z]/.test(str);
  const hasNumber = /\d/.test(str);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(str);

  return {
    notWhitespaceOnly,
    minLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecial,
    allMet:
      notWhitespaceOnly &&
      minLength &&
      hasUppercase &&
      hasLowercase &&
      hasNumber &&
      hasSpecial
  };
}

/**
 * Validates password complexity and optional confirmation match.
 */
export function validatePassword(password = "", confirmPassword, { checkConfirm = false } = {}) {
  const errors = {};
  const rules = evaluatePasswordRequirements(password);

  if (!password || !rules.notWhitespaceOnly) {
    errors.password = "Password is required and cannot be spaces only.";
  } else if (!rules.allMet) {
    errors.password =
      "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.";
  }

  if (checkConfirm) {
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    rules,
    errors
  };
}

/**
 * Validates Signup form fields and returns { isValid, errors, clean }.
 */
export function validateSignupForm({
  name = "",
  email = "",
  phone = "",
  password = "",
  confirmPassword = ""
} = {}) {
  const errors = {};
  const nameResult = validateName(name, { required: true });
  if (!nameResult.isValid) {
    errors.name = nameResult.error;
  }

  const emailResult = validateEmail(email, { required: true });
  if (!emailResult.isValid) {
    errors.email = emailResult.error;
  }

  const phoneResult = validatePhone(phone, { required: false });
  if (!phoneResult.isValid) {
    errors.phone = phoneResult.error;
  }

  const pwResult = validatePassword(password, confirmPassword, { checkConfirm: true });
  if (pwResult.errors.password) errors.password = pwResult.errors.password;
  if (pwResult.errors.confirmPassword) errors.confirmPassword = pwResult.errors.confirmPassword;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    pwRules: pwResult.rules,
    clean: {
      name: nameResult.normalized,
      email: emailResult.normalized,
      phone: phoneResult.normalized
    }
  };
}

/**
 * Validates Login form fields before credential lookup.
 */
export function validateLoginForm({ email = "", password = "" } = {}) {
  const errors = {};
  const emailResult = validateEmail(email, { required: true });
  if (!emailResult.isValid) {
    errors.email = emailResult.error;
  }

  if (!password || !String(password).trim()) {
    errors.password = "Password is required.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    clean: {
      email: emailResult.normalized,
      password: String(password || "")
    }
  };
}

/**
 * Validates numeric learning preferences goals (positive whole integers within practical limits).
 */
export function validateLearningPreferences(prefs = {}) {
  const errors = {};
  const rules = [
    {
      key: "dailyPracticeGoal",
      label: "Daily practice target",
      min: 1,
      max: 20
    },
    {
      key: "dailyTimeTargetMinutes",
      label: "Daily learning time target",
      min: 5,
      max: 240
    },
    {
      key: "weeklyInterviewGoal",
      label: "Weekly mock interview target",
      min: 1,
      max: 14
    }
  ];

  for (const rule of rules) {
    const raw = prefs[rule.key];
    const str = String(raw ?? "").trim();
    if (!str || !/^\d+$/.test(str)) {
      errors[rule.key] = `${rule.label} must be a whole number between ${rule.min} and ${rule.max}.`;
      continue;
    }
    const num = Number(str);
    if (num < rule.min || num > rule.max) {
      errors[rule.key] = `${rule.label} must be between ${rule.min} and ${rule.max}.`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Focuses the first invalid field based on an ordered field-to-element-id map.
 */
export function focusFirstInvalidField(errors = {}, fieldIdMap = {}) {
  if (typeof document === "undefined") return;
  for (const [key, elementId] of Object.entries(fieldIdMap)) {
    if (errors[key]) {
      const el = document.getElementById(elementId);
      if (el && typeof el.focus === "function") {
        el.focus();
        break;
      }
    }
  }
}

export function hashPasswordClient(password, salt = "") {
  const input = `${salt}:${String(password || "")}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let round = 0; round < 3; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `nh1_${part1}${part2}`;
}

export function verifyPasswordClient(userRecord, candidatePassword) {
  if (!userRecord || !candidatePassword) return false;
  if (userRecord.passwordHash) {
    const computed = hashPasswordClient(candidatePassword, userRecord.passwordSalt || "");
    return computed === userRecord.passwordHash;
  }
  return userRecord.password === candidatePassword;
}
