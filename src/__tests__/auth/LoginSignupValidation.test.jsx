import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import Login from "../../Login";
import NotFound from "../../pages/NotFound";
import { AuthProvider, loadUsersFromStorage } from "../../context/AuthContext";
import {
  validateFullName,
  evaluatePasswordRequirements,
  validateSignupForm,
  validateLoginForm
} from "../../utils/validationUtils";
import { createTestUser, renderWithProviders, seedTestAuth } from "../../testUtils/renderWithProviders";

describe("Authentication Validation, Protected Routes & 404 Page", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("validates signup full name, email, password complexity, and login rules", () => {
    expect(validateFullName("   ").isValid).toBe(false);
    expect(validateFullName("A").isValid).toBe(false);
    expect(validateFullName("1234").isValid).toBe(false);
    expect(validateFullName("  Jean-Luc O'Connor  ").isValid).toBe(true);
    expect(validateFullName("  Jean-Luc O'Connor  ").normalized).toBe("Jean-Luc O'Connor");

    const weakPw = evaluatePasswordRequirements("abc");
    expect(weakPw.allMet).toBe(false);
    expect(weakPw.minLength).toBe(false);

    const strongPw = evaluatePasswordRequirements("StrongPass1!");
    expect(strongPw.allMet).toBe(true);

    const badSignup = validateSignupForm({
      name: "R",
      email: "bad-email",
      password: "weak",
      confirmPassword: "other"
    });
    expect(badSignup.isValid).toBe(false);
    expect(badSignup.errors.name).toBeTruthy();
    expect(badSignup.errors.email).toBeTruthy();
    expect(badSignup.errors.password).toBeTruthy();
    expect(badSignup.errors.confirmPassword).toBeTruthy();

    expect(validateLoginForm({ email: "", password: "   " }).isValid).toBe(false);
    expect(validateLoginForm({ email: "user@college.edu", password: "StrongPass1!" }).isValid).toBe(true);
  });

  test("renders interactive Signup password checklist, Show/Hide password, stores salted digest instead of plaintext, and rejects invalid login", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </MemoryRouter>
    );

    // Reject empty login submission
    await user.click(screen.getByRole("button", { name: /sign in →/i }));
    expect(screen.getByText(/email address is required/i)).toBeInTheDocument();

    // Generic invalid credential message on wrong password / non-existent user
    await user.type(screen.getByLabelText(/email address/i), "nobody@college.edu");
    await user.type(screen.getByLabelText(/^password/i), "WrongPass1!");
    await user.click(screen.getByRole("button", { name: /sign in →/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/invalid email or password/i);

    // Switch to Signup
    await user.click(screen.getByRole("button", { name: /sign up/i }));
    expect(screen.getByRole("list", { name: /password requirements/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), "  Ananya Nair  ");
    await user.clear(screen.getByLabelText(/email address/i));
    await user.type(screen.getByLabelText(/email address/i), "ananya@college.edu");

    const pwInput = screen.getByLabelText(/^password \*/i);
    await user.clear(pwInput);
    await user.type(pwInput, "SecurePass1!");

    // Show/Hide password toggle
    expect(pwInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /^show password$/i }));
    expect(pwInput).toHaveAttribute("type", "text");

    await user.type(screen.getByLabelText(/confirm password \*/i), "SecurePass1!");
    await user.click(screen.getByRole("button", { name: /create account →/i }));

    // Verify plaintext password is NOT stored in localStorage
    const savedUsers = loadUsersFromStorage();
    expect(savedUsers).toHaveLength(1);
    expect(savedUsers[0].name).toBe("Ananya Nair");
    expect(savedUsers[0].password).toBeUndefined();
    expect(savedUsers[0].passwordHash).toBeTruthy();
  });

  test("protects private routes and renders custom 404 NotFound page for invalid URLs", async () => {
    const user = userEvent.setup();

    // Unauthenticated user visiting unknown route sees 404 with Go to Login
    const guestRender = renderWithProviders(<NotFound />, { route: "/unknown-page" });
    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /go to login/i })).toBeInTheDocument();
    guestRender.unmount();

    // Authenticated user visiting unknown route via App sees 404 with Go to Dashboard
    const alice = createTestUser({ id: "u_auth_404", email: "alice404@college.edu" });
    seedTestAuth([alice], alice.email);
    render(
      <MemoryRouter initialEntries={["/does-not-exist"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /go to dashboard/i }));
    await waitFor(() => {
      expect(screen.getByText(/welcome back, test/i)).toBeInTheDocument();
    });
  });
});
