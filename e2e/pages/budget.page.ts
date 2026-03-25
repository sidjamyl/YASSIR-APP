import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class BudgetPage extends BasePage {
  readonly budgetInput: Locator;
  readonly setButton: Locator;
  readonly yearInput: Locator;

  constructor(page: Page) {
    super(page);
    this.budgetInput = page.getByPlaceholder('Définir le budget annuel (DZD)');
    this.setButton = page.getByRole('button', { name: 'Définir / Modifier' });
    this.yearInput = page.locator('input[type="number"][min="2000"]');
  }

  async goto() {
    await this.navigate('/dashboard/budget');
    await this.waitForLoading();
  }

  async expectLoaded() {
    await expect(this.page.getByText(/Budget annuel de formation/i)).toBeVisible();
  }

  async setBudget(amount: number) {
    await this.budgetInput.fill(String(amount));
    await this.setButton.click();
  }

  async changeYear(year: number) {
    await this.yearInput.fill(String(year));
    // Trigger change by pressing Enter or Tab
    await this.yearInput.press('Tab');
  }

  async expectBudgetDisplayed(amount: string) {
    // Budget is displayed as "Budget annuel : X XXX XXX DZD" with locale formatting
    // Check that the amount prefix appears after "Budget annuel :"
    await expect(this.page.getByText(new RegExp(`Budget annuel\\s*:.*${amount}`))).toBeVisible({ timeout: 5000 });
  }

  async expectBudgetNotDefined() {
    await expect(this.page.getByText('Non défini')).toBeVisible();
  }

  async expectSessionInTable(sessionName: string) {
    await expect(this.page.getByRole('cell').filter({ hasText: sessionName })).toBeVisible();
  }

  async expectTotalDisplayed() {
    await expect(this.page.getByText(/Total sessions\s*:/i)).toBeVisible();
  }

  async expectResteDisplayed() {
    await expect(this.page.getByText(/Reste\s*:/i)).toBeVisible();
  }

  getSessionRow(name: string) {
    return this.page.locator('tr').filter({ hasText: name });
  }
}
