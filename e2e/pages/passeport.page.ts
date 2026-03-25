import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class PasseportPage extends BasePage {
  readonly userName: Locator;

  constructor(page: Page) {
    super(page);
    this.userName = page.locator('.font-bold.text-lg');
  }

  async goto(userId: number) {
    await this.navigate(`/passeport/${userId}`);
    await this.waitForLoading();
  }

  async expectLoaded() {
    await expect(this.page.getByText(/Formations assignées/i)).toBeVisible();
  }

  async expectUserName(name: string) {
    await expect(this.page.getByText(name)).toBeVisible();
  }

  async expectCompletionRate() {
    await expect(this.page.getByText(/Taux de complétion/i)).toBeVisible();
  }

  async expectFormationListed(name: string) {
    await expect(this.page.getByText(name)).toBeVisible();
  }

  async expectEmptyFormations() {
    await expect(this.page.getByText('Aucune formation assignée.')).toBeVisible();
  }

  // Session inscription
  async openInscriptionDialog() {
    const button = this.page.getByRole('button', { name: /S'inscrire/i });
    await button.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async expectNoSessions() {
    await expect(this.page.getByText('Aucune session disponible pour votre poste.')).toBeVisible();
  }

  async inscribeToSession(sessionName: string) {
    const dialog = this.page.getByRole('dialog');
    const sessionItem = dialog.locator('div').filter({ hasText: sessionName });
    await sessionItem.getByRole('button', { name: "S'inscrire" }).click();
  }
}
