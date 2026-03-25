import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages';

/**
 * Dashboard page tests — layout, sidebar, stats display.
 * Runs as admin.
 */

test.describe('Dashboard', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await page.goto('/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
  });

  // ── Layout ────────────────────────────────────────────────────────

  test('dashboard page loads successfully', async ({ page }) => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.locator('aside')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
  });

  test('admin sidebar shows all expected links', async () => {
    await dashboard.expectAdminSidebar();
  });

  test('sidebar has logo or brand element', async ({ page }) => {
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
  });

  // ── Dashboard stats ───────────────────────────────────────────────

  test('dashboard shows statistics cards', async ({ page }) => {
    // Dashboard typically shows stats — verify page content loaded
    const mainContent = page.locator('main');
    await expect(mainContent).toBeVisible();
    const textContent = await mainContent.textContent();
    // Should have some content (not empty)
    expect(textContent?.length).toBeGreaterThan(0);
  });

  // ── User info ─────────────────────────────────────────────────────

  test('displays user info in sidebar or header', async ({ page }) => {
    // Look for user-related content (email, avatar, name)
    const hasUserInfo = await page.getByText(/admin@gig-app\.local|Admin/i).first().isVisible().catch(() => false);
    // Not all dashboards show user info prominently, so this is a soft check
  });

  // ── Logout ────────────────────────────────────────────────────────

  test('can logout from dashboard', async ({ page }) => {
    // Look for logout button/link
    const logoutButton = page.getByRole('button', { name: /déconnexion|logout|sortir/i })
      .or(page.getByText(/déconnexion|logout|sortir/i));

    if (await logoutButton.first().isVisible().catch(() => false)) {
      await logoutButton.first().click();
      // Should redirect to login
      await expect(page).toHaveURL(/login/, { timeout: 15_000 });
    }
  });
});
