import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class ValidationPage extends BasePage {
  readonly heading: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByText(/Validation des Formations/i);
    this.searchInput = page.getByPlaceholder(/Rechercher une formation/i);
  }

  async goto() {
    await this.navigate('/dashboard/formations/validation');
    await this.waitForLoading();
    await this.page.waitForTimeout(1000);
  }

  async expectLoaded() {
    await expect(this.heading.first()).toBeVisible();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async expectFormationCount(count: number) {
    await expect(this.page.getByText(`${count} formation(s) à valider`)).toBeVisible();
  }

  getFormationRow(employeeName: string) {
    return this.page.getByRole('row').filter({ hasText: employeeName });
  }

  async validateFormation(employeeName: string) {
    const row = this.getFormationRow(employeeName);
    await row.getByRole('button', { name: 'Valider' }).click();
  }

  async rejectFormation(employeeName: string) {
    const row = this.getFormationRow(employeeName);
    await row.getByRole('button', { name: 'Rejeter' }).click();
  }

  async expectWarningDialog() {
    await expect(this.page.getByText('Attention')).toBeVisible();
  }

  async confirmWarningDialog(action: 'validate' | 'reject') {
    if (action === 'validate') {
      await this.page.getByRole('button', { name: 'Valider quand même' }).click();
    } else {
      await this.page.getByRole('button', { name: 'Rejeter quand même' }).click();
    }
  }

  async cancelWarningDialog() {
    await this.page.getByRole('button', { name: 'Annuler' }).click();
  }

  async expectEmptyState() {
    await expect(this.page.getByText('Aucune formation en attente de validation')).toBeVisible();
  }

  async expectFormationVisible(text: string) {
    await expect(this.page.getByRole('row').filter({ hasText: text })).toBeVisible();
  }

  async expectFormationNotVisible(text: string) {
    await expect(this.page.getByRole('row').filter({ hasText: text })).toBeHidden();
  }
}
