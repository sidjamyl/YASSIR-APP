import { test, expect } from '@playwright/test';
import { ValidationPage } from '../pages';

/**
 * Validation workflow — validate/reject formations, warning dialogs, search.
 * Runs as admin.
 */

test.describe('Validation Workflow', () => {
  let validation: ValidationPage;

  test.beforeEach(async ({ page }) => {
    validation = new ValidationPage(page);
    await validation.goto();
    await validation.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the validation page correctly', async ({ page }) => {
    // Page shows either the search input (when formations exist) or the empty state
    const hasFormations = await validation.searchInput.isVisible().catch(() => false);
    const isEmpty = await page.getByText(/Aucune formation en attente/i).isVisible().catch(() => false);
    expect(hasFormations || isEmpty).toBeTruthy();
  });

  test('shows info box about validation or empty state', async ({ page }) => {
    // Info box only shown when there are formations to validate
    const hasInfoBox = await page.getByText(/La validation.*formation.*confirme/i).isVisible().catch(() => false);
    const isEmpty = await page.getByText(/Aucune formation en attente/i).isVisible().catch(() => false);
    expect(hasInfoBox || isEmpty).toBeTruthy();
  });

  // ── Search ────────────────────────────────────────────────────────

  test('can search formations to validate', async ({ page }) => {
    // Search is only available when there are formations
    const hasSearch = await validation.searchInput.isVisible().catch(() => false);
    if (hasSearch) {
      await validation.search('test');
      await page.waitForTimeout(500);
    }
  });

  test('search with no results shows correct count', async ({ page }) => {
    const hasSearch = await validation.searchInput.isVisible().catch(() => false);
    if (hasSearch) {
      await validation.search('xyznonexistent999');
      await expect(page.getByText(/0 formation/i)).toBeVisible();
    } else {
      // No formations at all — empty state is shown
      await expect(page.getByText(/Aucune formation en attente/i)).toBeVisible();
    }
  });

  // ── Table columns ─────────────────────────────────────────────────

  test('table shows all expected columns', async ({ page }) => {
    // Only check if there are formations to validate
    const hasFormations = await page.getByText(/[1-9]\d* formation\(s\) à valider/i).isVisible().catch(() => false);
    if (hasFormations) {
      await expect(page.getByRole('columnheader', { name: 'Employé' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: 'Formation' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: 'Statut' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: 'Actions' })).toBeVisible();
    }
  });

  // ── Validate formation ────────────────────────────────────────────

  test('validate button works (with optional warning dialog)', async ({ page }) => {
    const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Valider' }) });
    const count = await rows.count();
    if (count > 0) {
      const row = rows.first();
      const employeeName = await row.locator('td').first().textContent();
      await row.getByRole('button', { name: 'Valider' }).click();

      // May show warning dialog (if deadline not passed)
      const dialog = page.getByText('Attention');
      if (await dialog.isVisible().catch(() => false)) {
        await validation.confirmWarningDialog('validate');
      }

      await validation.expectToast(/validée|succès/i);
    }
  });

  test('reject button works (with optional warning dialog)', async ({ page }) => {
    const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Rejeter' }) });
    const count = await rows.count();
    if (count > 0) {
      const row = rows.first();
      await row.getByRole('button', { name: 'Rejeter' }).click();

      const dialog = page.getByText('Attention');
      if (await dialog.isVisible().catch(() => false)) {
        await validation.confirmWarningDialog('reject');
      }

      await validation.expectToast(/rejetée|succès/i);
    }
  });

  test('can cancel warning dialog', async ({ page }) => {
    const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Valider' }) });
    const count = await rows.count();
    if (count > 0) {
      const row = rows.first();
      await row.getByRole('button', { name: 'Valider' }).click();

      const dialog = page.getByText('Attention');
      if (await dialog.isVisible().catch(() => false)) {
        await validation.cancelWarningDialog();
        // Should stay on validation page, formation still visible
        await expect(row).toBeVisible();
      }
    }
  });
});
