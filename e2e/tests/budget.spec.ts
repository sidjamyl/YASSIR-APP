import { test, expect } from '@playwright/test';
import { BudgetPage } from '../pages';

/**
 * Budget management: set/modify budget, year navigation, session table display.
 * Runs as admin.
 */

test.describe('Budget Management', () => {
  let budget: BudgetPage;

  test.beforeEach(async ({ page }) => {
    budget = new BudgetPage(page);
    await budget.goto();
    await budget.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the budget page correctly', async () => {
    await expect(budget.budgetInput).toBeVisible();
    await expect(budget.setButton).toBeVisible();
    await expect(budget.yearInput).toBeVisible();
  });

  test('shows budget statistics', async () => {
    await budget.expectTotalDisplayed();
    await budget.expectResteDisplayed();
  });

  // ── Set Budget ────────────────────────────────────────────────────

  test('can set a budget amount', async () => {
    await budget.setBudget(1000000);
    await budget.expectToast(/budget|défini|modifié|succès/i);
    await budget.expectBudgetDisplayed('1');
  });

  test('can modify existing budget', async () => {
    await budget.setBudget(2000000);
    await budget.expectToast(/budget|défini|modifié|succès/i);
    await budget.expectBudgetDisplayed('2');
  });

  test('can set budget to zero', async () => {
    await budget.setBudget(0);
    await budget.expectToast(/budget|défini|modifié|succès/i);
  });

  test('can set a large budget', async () => {
    await budget.setBudget(999999999);
    await budget.expectToast(/budget|défini|modifié|succès/i);
  });

  // ── Year Navigation ───────────────────────────────────────────────

  test('can change the year', async ({ page }) => {
    const nextYear = new Date().getFullYear() + 1;
    await budget.changeYear(nextYear);
    await page.waitForTimeout(1000);
    await expect(page.getByText(new RegExp(String(nextYear)))).toBeVisible();
  });

  test('can navigate to previous year', async ({ page }) => {
    const prevYear = new Date().getFullYear() - 1;
    await budget.changeYear(prevYear);
    await page.waitForTimeout(1000);
    await expect(page.getByText(new RegExp(String(prevYear)))).toBeVisible();
  });

  // ── Sessions Table ────────────────────────────────────────────────

  test('sessions table has correct columns', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: 'Session' }).or(page.locator('th').filter({ hasText: 'Session' }))).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Formation' }).or(page.locator('th').filter({ hasText: 'Formation' }))).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Budget' }).or(page.locator('th').filter({ hasText: 'Budget' }))).toBeVisible();
  });
});
