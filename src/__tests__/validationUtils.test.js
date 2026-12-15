import {
  isValidEmail,
  isValidPhone,
  isValidHttpUrl,
  validateName,
  validateEmail,
  validatePhone,
  validatePassword,
  validateGitHubUrl,
  validateLinkedInUrl,
  validateProjectUrl,
  validateEducation,
  validateLearningPreferences,
  validatePlatformLink,
  validateProfileForm
} from "../utils/validationUtils";
import { validateResumePersonal, syncResumeFromProfile, buildInitialResumeFromProfile } from "../utils/resumeUtils";
import { validateProjectForm } from "../utils/projectUtils";
import {
  safeReadJson,
  safeWriteJson,
  getUserStorageKey
} from "../utils/storageUtils";

describe("validationUtils", () => {
  test("validates email addresses accurately", () => {
    expect(isValidEmail("ruhani@college.edu")).toBe(true);
    expect(isValidEmail("student.dev+1@gmail.com")).toBe(true);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(isValidEmail("user@domain")).toBe(false);
    expect(isValidEmail("bad..dots@college.edu")).toBe(false);
    expect(validateEmail("bad email@test.com").isValid).toBe(false);
  });

  test("validates strict 10-digit Indian mobile phone numbers", () => {
    expect(isValidPhone("")).toBe(true);
    expect(isValidPhone("9876543210")).toBe(true);
    expect(isValidPhone("6123456789")).toBe(true);
    expect(isValidPhone("5123456789")).toBe(false);
    expect(isValidPhone("+91 98765-43210")).toBe(false);
    expect(isValidPhone("123")).toBe(false);
    expect(isValidPhone("abc1234567")).toBe(false);
    expect(isValidPhone("98765432109")).toBe(false);
    expect(validatePhone("1234567890").error).toBe("Please enter a valid 10-digit Indian mobile number.");
  });

  test("validates full names, passwords, and unsafe URL schemes", () => {
    expect(validateName("Ruhani Sharma").isValid).toBe(true);
    expect(validateName("Jean-Luc O'Connor").isValid).toBe(true);
    expect(validateName("   ").isValid).toBe(false);
    expect(validateName("Student 123").isValid).toBe(false);

    expect(validatePassword("StrongPass1!", "WrongConfirm", { checkConfirm: true }).errors.confirmPassword).toMatch(/do not match/i);
    expect(validatePassword("weak", "weak", { checkConfirm: true }).isValid).toBe(false);
    expect(validatePassword("StrongPass1!", "StrongPass1!", { checkConfirm: true }).isValid).toBe(true);

    expect(validateGitHubUrl("https://github.com/ruhani").isValid).toBe(true);
    expect(validateGitHubUrl("ruhani").isValid).toBe(true);
    expect(validateGitHubUrl("javascript:alert(1)").isValid).toBe(false);
    expect(validateLinkedInUrl("https://linkedin.com/in/ruhani-sharma").isValid).toBe(true);
    expect(validateLinkedInUrl("https://github.com/ruhani").isValid).toBe(false);
    expect(validateProjectUrl("javascript:void(0)").isValid).toBe(false);
    expect(validateProjectUrl("https://github.com/ruhani/nextoffer", { platform: "github" }).isValid).toBe(true);
    expect(validateProjectUrl("https://gitlab.com/ruhani/nextoffer", { platform: "github" }).isValid).toBe(false);

    expect(validatePlatformLink("github", "https://github.com/ruhani").isValid).toBe(true);
    expect(isValidHttpUrl("https://ruhani.dev")).toBe(true);
    expect(isValidHttpUrl("not a url")).toBe(false);
  });

  test("validates education years, graduation >= admission, and CGPA/percentage scales", () => {
    expect(
      validateEducation({
        degree: "B.Tech CSE",
        institution: "DTU",
        batch: "2024",
        year: "2028",
        score: "8.9 CGPA"
      }).isValid
    ).toBe(true);

    const alphaYear = validateEducation({ degree: "B.Tech", institution: "DTU", year: "abcd" });
    expect(alphaYear.isValid).toBe(false);
    expect(alphaYear.errors.year).toMatch(/letters/i);

    const invertedYears = validateEducation({ degree: "B.Tech", institution: "DTU", batch: "2026", year: "2024" });
    expect(invertedYears.isValid).toBe(false);
    expect(invertedYears.errors.year).toMatch(/earlier than admission/i);

    expect(validateEducation({ degree: "B.Tech", institution: "DTU", score: "12 CGPA" }).isValid).toBe(false);
    expect(validateEducation({ degree: "B.Tech", institution: "DTU", score: "105%" }).isValid).toBe(false);
    expect(validateEducation({ degree: "B.Tech", institution: "DTU", score: "-8.5" }).isValid).toBe(false);
    expect(validateEducation({ degree: "B.Tech", institution: "DTU", score: "88%" }).isValid).toBe(true);
  });

  test("validates resume personal, projects, settings goals, and prevents syncing invalid data", () => {
    expect(validateResumePersonal({ name: "Ruhani", email: "bad..email@test.com", phone: "5123456789" }, {}).isValid).toBe(false);
    expect(validateResumePersonal({ name: "Ruhani", email: "ruhani@test.com", phone: "9876543210" }, {}).isValid).toBe(true);

    expect(validateProjectForm({ name: "   ", technologies: "React", shortDescription: "Built a React placement tool." }).isValid).toBe(false);
    expect(validateLearningPreferences({ dailyPracticeGoal: "-1", dailyTimeTargetMinutes: "30", weeklyInterviewGoal: "2" }).isValid).toBe(false);
    expect(validateLearningPreferences({ dailyPracticeGoal: "5", dailyTimeTargetMinutes: "45", weeklyInterviewGoal: "3" }).isValid).toBe(true);

    const userWithBadPhone = {
      name: "Ruhani",
      email: "ruhani@college.edu",
      profile: {
        name: "Ruhani",
        email: "ruhani@college.edu",
        phone: "12345",
        links: { github: "https://evil.com/fake" }
      }
    };
    const resume = buildInitialResumeFromProfile({
      name: "Ruhani",
      email: "ruhani@college.edu",
      profile: { name: "Ruhani", email: "ruhani@college.edu", phone: "9876543210", links: {} }
    });
    const synced = syncResumeFromProfile(resume, userWithBadPhone);
    expect(synced.resume.personal.phone).toBe("9876543210");
    expect(synced.resume.links.github).toBe("");
  });

  test("validateProfileForm returns clear errors for invalid fields", () => {
    const invalidResult = validateProfileForm({
      name: "",
      email: "bad-email",
      phone: "1234567890",
      links: {
        github: "https://evil.com/notgithub",
        portfolio: "invalid"
      }
    });

    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.errors.name).toMatch(/required/i);
    expect(invalidResult.errors.email).toMatch(/valid email/i);
    expect(invalidResult.errors.phone).toMatch(/10-digit Indian mobile/i);
    expect(invalidResult.errors.github).toBeDefined();
    expect(invalidResult.errors.portfolio).toBeDefined();

    const validResult = validateProfileForm({
      name: "Ruhani",
      email: "ruhani@example.com",
      phone: "9876543210",
      links: {
        github: "https://github.com/ruhani",
        linkedin: "https://linkedin.com/in/ruhani",
        portfolio: "https://ruhani.dev"
      }
    });
    expect(validResult.isValid).toBe(true);
    expect(validResult.errors).toEqual({});
  });
});

describe("storageUtils safe localStorage handling", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("handles missing and corrupted localStorage data safely", () => {
    expect(safeReadJson("missing_key", [])).toEqual([]);
    localStorage.setItem("corrupted_json", "{not-valid-json");
    expect(safeReadJson("corrupted_json", { ok: true })).toEqual({ ok: true });

    localStorage.setItem("wrong_type", JSON.stringify({ a: 1 }));
    expect(safeReadJson("wrong_type", [])).toEqual([]);
  });

  test("writes and reads valid JSON and isolates per-user keys", () => {
    expect(safeWriteJson("test_key", { count: 3 })).toBe(true);
    expect(safeReadJson("test_key", {})).toEqual({ count: 3 });

    const keyA = getUserStorageKey({ id: "u1", email: "a@test.com" }, "resume");
    const keyB = getUserStorageKey({ id: "u2", email: "b@test.com" }, "resume");
    expect(keyA).not.toBe(keyB);
  });
});
