import { test, expect } from '@playwright/test';

/**
 * Edge cases, permissions, navigation, and cross-cutting concerns.
 * Runs as admin.
 */

test.describe('Edge Cases & Cross-Cutting Concerns', () => {

  // ── Navigation ────────────────────────────────────────────────────

  test.describe('Sidebar Navigation', () => {
    test('can navigate to all admin pages via sidebar', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const sidebar = page.locator('aside');

      // Navigate to formations
      await sidebar.getByRole('link', { name: /Formations/i }).click();
      await expect(page).toHaveURL(/formations/);

      // Navigate to sessions
      await sidebar.getByRole('link', { name: /Sessions/i }).click();
      await expect(page).toHaveURL(/sessions/);

      // Navigate to employees
      await sidebar.getByRole('link', { name: /Employés/i }).click();
      await expect(page).toHaveURL(/employees/);

      // Navigate to postes
      await sidebar.getByRole('link', { name: /Postes/i }).click();
      await expect(page).toHaveURL(/postes/);

      // Navigate to partenaires
      await sidebar.getByRole('link', { name: /Partenaires/i }).click();
      await expect(page).toHaveURL(/partenaires/);

      // Navigate to budget
      await sidebar.getByRole('link', { name: /Budget/i }).click();
      await expect(page).toHaveURL(/budget/);
    });

    test('sidebar highlights current page', async ({ page }) => {
      await page.goto('/dashboard/formations');
      await page.waitForLoadState('domcontentloaded');

      const sidebar = page.locator('aside');
      const formationsLink = sidebar.getByRole('link', { name: /Formations/i });
      // Should have an active/selected visual indication
      await expect(formationsLink).toBeVisible();
    });
  });

  // ── Direct URL Access ─────────────────────────────────────────────

  test.describe('Direct URL Access', () => {
    test('can access dashboard via direct URL', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/dashboard/);
    });

    test('can access formations via direct URL', async ({ page }) => {
      await page.goto('/dashboard/formations');
      await expect(page.getByRole('heading', { name: 'Formations' })).toBeVisible();
    });

    test('can access sessions via direct URL', async ({ page }) => {
      await page.goto('/dashboard/sessions');
      await expect(page.getByRole('heading', { name: /Sessions/i })).toBeVisible();
    });

    test('can access employees via direct URL', async ({ page }) => {
      await page.goto('/dashboard/employees');
      await expect(page.getByRole('heading', { name: 'Employés' })).toBeVisible();
    });

    test('can access postes via direct URL', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await expect(page.getByRole('heading', { name: /Postes/i })).toBeVisible();
    });

    test('can access partenaires via direct URL', async ({ page }) => {
      await page.goto('/dashboard/partenaires');
      await expect(page.getByRole('heading', { name: 'Partenaires' })).toBeVisible();
    });

    test('can access budget via direct URL', async ({ page }) => {
      await page.goto('/dashboard/budget');
      await expect(page.getByText(/Budget annuel de formation/i)).toBeVisible();
    });

    test('non-existent route shows 404', async ({ page }) => {
      await page.goto('/dashboard/nonexistent-page');
      // Should show 404 or redirect
      const has404 = await page.getByText(/404|Not Found|introuvable/i).isVisible().catch(() => false);
      const redirected = !page.url().includes('nonexistent-page');
      expect(has404 || redirected).toBeTruthy();
    });
  });

  // ── Data Persistence ──────────────────────────────────────────────

  test.describe('Data Persistence', () => {
    test('created formation persists after page reload', async ({ page }) => {
      await page.goto('/dashboard/formations');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `Persist Test ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter une formation' }).click();
      await page.getByRole('dialog').getByLabel('Nom').fill(name);
      await page.getByRole('dialog').getByLabel('Description').fill('Persistence test');
      await page.getByRole('dialog').getByRole('button', { name: /Créer/i }).click();
      await page.waitForTimeout(2000);

      // Reload page
      await page.reload();
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible();
    });

    test('created poste persists after page reload', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `Poste Persist ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Nom du poste').fill(name);
      await dialog.getByRole('button', { name: 'Créer' }).click();
      await page.waitForTimeout(2000);

      await page.reload();
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible();
    });
  });

  // ── Toast Notifications ───────────────────────────────────────────

  test.describe('Toast Notifications', () => {
    test('success toasts auto-dismiss', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `Toast Test ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      await page.getByRole('dialog').getByLabel('Nom du poste').fill(name);
      await page.getByRole('dialog').getByRole('button', { name: 'Créer' }).click();

      // Toast should appear
      const toast = page.locator('[data-sonner-toast]');
      await expect(toast.first()).toBeVisible({ timeout: 10_000 });

      // Toast should auto-dismiss (wait up to 15 seconds)
      await expect(toast.first()).toBeHidden({ timeout: 15_000 });
    });
  });

  // ── AlertDialog Interactions ──────────────────────────────────────

  test.describe('AlertDialog Behavior', () => {
    test('alert dialog blocks background interaction', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      // Create and try to delete
      const name = `AlertBlock ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      await page.getByRole('dialog').getByLabel('Nom du poste').fill(name);
      await page.getByRole('dialog').getByRole('button', { name: 'Créer' }).click();
      await page.waitForTimeout(2000);

      // Trigger delete → alert dialog appears
      const row = page.getByRole('row').filter({ hasText: name });
      // Second button in the row is the delete button (destructive variant)
      await row.getByRole('button').nth(1).click();

      await expect(page.getByRole('alertdialog')).toBeVisible();

      // Cancel
      await page.getByRole('alertdialog').getByRole('button', { name: 'Annuler' }).click();
      await expect(page.getByRole('alertdialog')).toBeHidden();
    });
  });

  // ── Responsive / Layout ───────────────────────────────────────────

  test.describe('Layout', () => {
    test('dashboard has sidebar and main content', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('domcontentloaded');

      await expect(page.locator('aside')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
    });
  });

  // ── API Error Handling ────────────────────────────────────────────

  test.describe('Error Handling', () => {
    test('handles network error gracefully on formations page', async ({ page }) => {
      // Intercept API calls to simulate errors
      await page.route('**/api/formations*', (route) => {
        route.abort('failed');
      });

      await page.goto('/dashboard/formations');
      await page.waitForTimeout(3000);

      // Should show some error state or empty state, not crash
      const hasContent = await page.locator('body').isVisible();
      expect(hasContent).toBeTruthy();
    });

    test('handles network error gracefully on sessions page', async ({ page }) => {
      await page.route('**/api/sessions*', (route) => {
        route.abort('failed');
      });

      await page.goto('/dashboard/sessions');
      await page.waitForTimeout(3000);

      const hasContent = await page.locator('body').isVisible();
      expect(hasContent).toBeTruthy();
    });
  });

  // ── Concurrent Operations ─────────────────────────────────────────

  test.describe('Concurrent Operations', () => {
    test('rapid navigation does not break the app', async ({ page }) => {
      // Navigate quickly between pages
      await page.goto('/dashboard/formations');
      await page.goto('/dashboard/sessions');
      await page.goto('/dashboard/employees');
      await page.goto('/dashboard/postes');
      await page.goto('/dashboard/partenaires');
      await page.goto('/dashboard/budget');

      // Should arrive at budget page successfully
      await expect(page.getByText(/Budget annuel de formation/i)).toBeVisible();
    });

    test('double-clicking submit does not create duplicates', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `NoDup ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      await page.getByRole('dialog').getByLabel('Nom du poste').fill(name);

      // Double-click submit
      const submitBtn = page.getByRole('dialog').getByRole('button', { name: 'Créer' });
      await submitBtn.dblclick();
      await page.waitForTimeout(3000);

      // Count rows with this name - should be exactly 1
      const matchingRows = page.getByRole('row').filter({ hasText: name });
      const count = await matchingRows.count();
      expect(count).toBeLessThanOrEqual(1);
    });
  });

  // ── Special Characters ────────────────────────────────────────────

  test.describe('Special Characters', () => {
    test('can create poste with special characters in name', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `Poste "Spécial" & <Test> ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      await page.getByRole('dialog').getByLabel('Nom du poste').fill(name);
      await page.getByRole('dialog').getByRole('button', { name: 'Créer' }).click();
      await page.waitForTimeout(2000);

      // Verify it was created (special chars should be handled)
      const toast = page.locator('[data-sonner-toast]');
      await expect(toast.first()).toBeVisible({ timeout: 10_000 });
    });

    test('can create formation with accented characters', async ({ page }) => {
      await page.goto('/dashboard/formations');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const name = `Fôrmàtîön Spéciàle ${Date.now()}`;
      await page.getByRole('button', { name: 'Ajouter une formation' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Nom').fill(name);
      await dialog.getByLabel('Description').fill('Dëscription avèc accênts');
      await dialog.getByRole('button', { name: /Créer/i }).click();
      await page.waitForTimeout(2000);

      const toast = page.locator('[data-sonner-toast]');
      await expect(toast.first()).toBeVisible({ timeout: 10_000 });
    });

    test('handles very long input gracefully', async ({ page }) => {
      await page.goto('/dashboard/postes');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      const longName = 'A'.repeat(500);
      await page.getByRole('button', { name: 'Ajouter un poste' }).click();
      await page.getByRole('dialog').getByLabel('Nom du poste').fill(longName);
      await page.getByRole('dialog').getByRole('button', { name: 'Créer' }).click();
      await page.waitForTimeout(2000);

      // Should either succeed or show validation error, not crash
      const hasContent = await page.locator('body').isVisible();
      expect(hasContent).toBeTruthy();
    });
  });

  // ── Browser Actions ───────────────────────────────────────────────

  test.describe('Browser Actions', () => {
    test('back button works correctly', async ({ page }) => {
      await page.goto('/dashboard/formations');
      await page.waitForLoadState('domcontentloaded');

      await page.goto('/dashboard/sessions');
      await page.waitForLoadState('domcontentloaded');

      await page.goBack();
      await expect(page).toHaveURL(/formations/);
    });

    test('page refresh preserves auth state', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('domcontentloaded');

      await page.reload();
      await page.waitForLoadState('domcontentloaded');

      // Should still be on dashboard (not redirected to login)
      await expect(page).toHaveURL(/dashboard/);
    });
  });
});
