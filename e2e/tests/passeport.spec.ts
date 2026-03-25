import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages';

/**
 * Passeport (employee view) tests.
 * These run with admin auth but navigate to passeport pages to test the view.
 */

test.describe('Passeport / Employee View', () => {

  // ── Navigation from employees page ────────────────────────────────

  test('can navigate to employee passeport from employee list', async ({ page }) => {
    await page.goto('/dashboard/employees');
    await page.waitForLoadState('domcontentloaded');

    // Wait for loading
    await page.waitForTimeout(2000);

    // Find the first employee row with a passeport link
    const passeportLinks = page.getByTitle('Voir le passeport');
    const count = await passeportLinks.count();
    if (count > 0) {
      await passeportLinks.first().click();
      await expect(page).toHaveURL(/passeport\/\d+/, { timeout: 15_000 });
    }
  });

  // ── Passeport page structure ──────────────────────────────────────

  test('passeport page displays employee info and stats', async ({ page }) => {
    await page.goto('/dashboard/employees');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    const passeportLinks = page.getByTitle('Voir le passeport');
    const count = await passeportLinks.count();
    if (count > 0) {
      await passeportLinks.first().click();
      await expect(page).toHaveURL(/passeport\/\d+/, { timeout: 15_000 });
      await page.waitForTimeout(2000);

      // Should show employee dashboard elements
      await expect(page.getByText(/Formations assignées/i)).toBeVisible();
      await expect(page.getByText(/Taux de complétion/i)).toBeVisible();
    }
  });

  test('passeport shows formation stats cards', async ({ page }) => {
    await page.goto('/dashboard/employees');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    const passeportLinks = page.getByTitle('Voir le passeport');
    const count = await passeportLinks.count();
    if (count > 0) {
      await passeportLinks.first().click();
      await expect(page).toHaveURL(/passeport\/\d+/, { timeout: 15_000 });
      await page.waitForTimeout(2000);

      // Verify stat sections exist
      const hasStats = await page.getByText(/Formations assignées|Formations validées/i).first().isVisible().catch(() => false);
      expect(hasStats).toBeTruthy();
    }
  });

  test('passeport shows recent formations section', async ({ page }) => {
    await page.goto('/dashboard/employees');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    const passeportLinks = page.getByTitle('Voir le passeport');
    const count = await passeportLinks.count();
    if (count > 0) {
      await passeportLinks.first().click();
      await expect(page).toHaveURL(/passeport\/\d+/, { timeout: 15_000 });
      await page.waitForTimeout(2000);

      // Should show recent formations or empty state
      const hasFormations = await page.getByText(/Dernières formations assignées/i).isVisible().catch(() => false);
      const hasEmpty = await page.getByText(/Aucune formation assignée/i).isVisible().catch(() => false);
      expect(hasFormations || hasEmpty).toBeTruthy();
    }
  });

  // ── Direct URL access ─────────────────────────────────────────────

  test('accessing nonexistent passeport shows error or redirects', async ({ page }) => {
    await page.goto('/passeport/99999');
    await page.waitForTimeout(3000);
    // Should show error or redirect
    const hasError = await page.getByText(/erreur|introuvable|not found|non autorisé/i).isVisible().catch(() => false);
    const redirected = !page.url().includes('/passeport/99999');
    expect(hasError || redirected).toBeTruthy();
  });
});
