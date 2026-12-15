import React from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Settings from "../../Settings";
import { normalizeThemePreference } from "../../hooks/useTheme";
import { createTestUser, renderWithProviders } from "../../testUtils/renderWithProviders";

describe("Prachi Settings Utilities & UI", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("migrates legacy system theme preference safely to light or dark mode", () => {
    expect(normalizeThemePreference("light")).toBe("light");
    expect(normalizeThemePreference("dark")).toBe("dark");
    expect(["light", "dark"]).toContain(normalizeThemePreference("system"));
  });

  test("keeps only Light/Dark modes and Learning Preferences while removing Data Management & Reset", async () => {
    const user = userEvent.setup();
    localStorage.setItem("nextoffer_theme", "system");

    const student = createTestUser({
      id: "u_set_ui",
      email: "prachi@college.edu",
      submissions: [{ id: "s1", questionTitle: "Two Sum", status: "Accepted" }]
    });

    renderWithProviders(<Settings theme="dark" toggleTheme={jest.fn()} />, {
      withAuthProvider: true,
      users: [student],
      activeEmail: "prachi@college.edu"
    });

    // Only Light Mode and Dark Mode remain in Appearance
    expect(screen.getByRole("radio", { name: /dark mode/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /light mode/i })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /system default/i })).not.toBeInTheDocument();

    // Data Export, Data Import, and Reset Preferences are removed from Settings
    expect(screen.queryByRole("button", { name: /export my data/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/import nextoffer json backup/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /reset preferences/i })).not.toBeInTheDocument();

    // Switch theme to Light Mode
    await user.click(screen.getByRole("radio", { name: /light mode/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("nextoffer_theme")).toBe("light");

    // Rejects invalid whole numbers / out-of-range targets without saving
    const goalInput = screen.getByLabelText(/daily practice question target/i);
    await user.clear(goalInput);
    await user.type(goalInput, "99");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));
    expect(screen.getByText(/must be between 1 and 20/i)).toBeInTheDocument();

    // Update daily practice goal validly
    await user.clear(goalInput);
    await user.type(goalInput, "6");
    await user.selectOptions(screen.getByLabelText(/preferred programming language/i), "Python");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/learning preferences saved/i);
  });
});
