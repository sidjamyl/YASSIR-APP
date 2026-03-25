import { test, expect } from '@playwright/test';
import { LoginPage, DashboardPage } from '../pages';

/**
 * Authentication tests — covers all login flows, error states and redirects.
 * These tests run WITHOUT stored auth state (fresh browser context).
 */

test.use({ storageState: { cookies: [], origins: [] } }); // Clear auth state

test.describe('Authentication', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // ── Successful logins ──────────────────────────────────────────────

  test('admin can login and is redirected to dashboard', async ({ page }) => {
    await loginPage.login('admin@gig-app.local', 'Admin@2024!GIG');
    await loginPage.expectRedirectToDashboard();
    const dashboard = new DashboardPage(page);
    await dashboard.expectAdminSidebar();
  });

  test('manager can login and is redirected to dashboard', async ({ page }) => {
    await loginPage.login('manager@gig-app.local', 'Manager@2024!GIG');
    await loginPage.expectRedirectToDashboard();
    const dashboard = new DashboardPage(page);
    await dashboard.expectManagerSidebar();
  });

  // ── Invalid credentials ────────────────────────────────────────────

  test('shows error with invalid email', async () => {
    await loginPage.login('invalid@test.com', 'SomePassword123');
    await loginPage.expectError(/Email ou mot de passe incorrect|Identifiants invalides|erreur/i);
  });

  test('shows error with invalid password', async () => {
    await loginPage.login('admin@gig-app.local', 'WrongPassword');
    await loginPage.expectError(/Email ou mot de passe incorrect|Identifiants invalides|erreur/i);
  });

  test('shows error with empty email', async ({ page }) => {
    await loginPage.passwordInput.fill('SomePassword');
    await loginPage.submitButton.click();
    // HTML5 validation or custom error
    const emailInput = loginPage.emailInput;
    await expect(emailInput).toHaveAttribute('required', '');
  });

  test('shows error with empty password', async ({ page }) => {
    await loginPage.emailInput.fill('admin@gig-app.local');
    await loginPage.submitButton.click();
    const pwdInput = loginPage.passwordInput;
    await expect(pwdInput).toHaveAttribute('required', '');
  });

  test('shows error with completely empty form', async () => {
    await loginPage.submitButton.click();
    const emailInput = loginPage.emailInput;
    await expect(emailInput).toHaveAttribute('required', '');
  });

  // ── UI elements ────────────────────────────────────────────────────

  test('login form has all expected elements', async () => {
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
  });

  test('forgot password link navigates correctly', async ({ page }) => {
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/forgot-password/);
  });

  // ── Redirect protection ────────────────────────────────────────────

  test('unauthenticated user is redirected from dashboard to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/login/, { timeout: 15_000 });
  });

  test('unauthenticated user is redirected from dashboard subpages', async ({ page }) => {
    await page.goto('/dashboard/formations');
    await expect(page).toHaveURL(/login/, { timeout: 15_000 });
  });

  // ── Session persistence ────────────────────────────────────────────

  test('logged in user stays authenticated across page navigations', async ({ page }) => {
    await loginPage.login('admin@gig-app.local', 'Admin@2024!GIG');
    await loginPage.expectRedirectToDashboard();

    // Navigate to a subpage
    await page.goto('/dashboard/formations');
    await expect(page).toHaveURL(/formations/);
    await expect(page.getByRole('heading', { name: 'Formations' })).toBeVisible();
  });
});
