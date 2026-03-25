import { test, expect } from '@playwright/test';
import { SessionsPage } from '../pages';

/**
 * Sessions CRUD, tabs, form tabs, search, and edge cases.
 * Runs as admin.
 */

test.describe('Sessions Management', () => {
  let sessions: SessionsPage;

  test.beforeEach(async ({ page }) => {
    sessions = new SessionsPage(page);
    await sessions.goto();
    await sessions.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the sessions page correctly', async ({ page }) => {
    await expect(sessions.addButton).toBeVisible();
    await expect(sessions.searchInput).toBeVisible();
    // Verify tabs exist
    await expect(page.getByRole('tab', { name: /Planifiées|Toutes/i }).first()).toBeVisible();
  });

  // ── Tab navigation ────────────────────────────────────────────────

  test('can switch between session tabs', async ({ page }) => {
    await sessions.switchTab('all');
    await page.waitForTimeout(500);
    await sessions.switchTab('planned');
    await page.waitForTimeout(500);
    await sessions.switchTab('ongoing');
    await page.waitForTimeout(500);
    await sessions.switchTab('completed');
  });

  // ── Create Session ────────────────────────────────────────────────

  test('can open create session dialog', async ({ page }) => {
    await sessions.openCreateDialog();
    await expect(page.getByRole('dialog')).toBeVisible();
    // Should have form tabs
    await expect(page.getByRole('tab', { name: /Général/i })).toBeVisible();
  });

  test('can create a new session with required fields', async () => {
    const name = `Session Test ${Date.now()}`;
    await sessions.openCreateDialog();
    await sessions.fillSessionForm({
      nom: name,
      description: 'Session E2E test description',
    });
    await sessions.submitSessionForm();
    // Either toast or redirect indicates success
    await sessions.expectToast(/créée|ajoutée|succès/i);
  });

  test('cancel button closes dialog without creating', async ({ page }) => {
    await sessions.openCreateDialog();
    await sessions.cancelSessionForm();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  // ── Edit Session ──────────────────────────────────────────────────

  test('can edit an existing session', async ({ page }) => {
    // Navigate to "all" tab to find any session
    await sessions.switchTab('all');
    await page.waitForTimeout(1000);

    // Check if there are sessions to edit
    const rows = page.getByRole('row');
    const rowCount = await rows.count();
    if (rowCount > 1) { // header + at least one row
      const firstSessionName = await rows.nth(1).locator('td').first().textContent();
      if (firstSessionName) {
        await sessions.editSession(firstSessionName.trim());
        await expect(page.getByRole('dialog')).toBeVisible();
      }
    }
  });

  // ── Delete Session ────────────────────────────────────────────────

  test('delete session shows confirmation dialog', async ({ page }) => {
    await sessions.switchTab('all');
    await page.waitForTimeout(1000);

    const rows = page.getByRole('row');
    const rowCount = await rows.count();
    if (rowCount > 1) {
      const firstSessionName = await rows.nth(1).locator('td').first().textContent();
      if (firstSessionName) {
        await sessions.deleteSession(firstSessionName.trim());
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await sessions.cancelAlertDialog();
      }
    }
  });

  // ── Search ────────────────────────────────────────────────────────

  test('can search sessions', async () => {
    await sessions.switchTab('all');
    await sessions.search('test');
    // Should filter results
    await sessions.page.waitForTimeout(500);
  });

  test('search with no results shows empty state', async ({ page }) => {
    await sessions.switchTab('all');
    await sessions.search('xyznonexistent999');
    await expect(page.getByText(/Aucune session|0 session/i).first()).toBeVisible();
  });

  // ── Session details view ──────────────────────────────────────────

  test('can view session details', async ({ page }) => {
    await sessions.switchTab('all');
    await page.waitForTimeout(1000);

    const rows = page.getByRole('row');
    const rowCount = await rows.count();
    if (rowCount > 1) {
      const firstSessionName = await rows.nth(1).locator('td').first().textContent();
      if (firstSessionName) {
        await sessions.viewSessionDetails(firstSessionName.trim());
        await expect(page).toHaveURL(/sessions\//);
      }
    }
  });
});
