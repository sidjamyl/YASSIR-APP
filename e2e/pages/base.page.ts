import { Page, Locator, expect } from '@playwright/test';

/**
 * Base Page Object — shared helpers for all pages.
 */
export abstract class BasePage {
  constructor(public readonly page: Page) {}

  async navigate(path: string) {
    await this.page.goto(path);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** Wait for a toast notification to appear */
  async expectToast(text: string | RegExp) {
    const toast = this.page.locator('[data-sonner-toast]').filter({ hasText: text });
    await expect(toast.first()).toBeVisible({ timeout: 10_000 });
  }

  /** Wait for loading to finish (no "Chargement" text visible) */
  async waitForLoading() {
    await this.page.waitForFunction(() => {
      return !document.body.textContent?.includes('Chargement');
    }, { timeout: 15_000 }).catch(() => {});
  }

  /** Click an AlertDialog confirmation button */
  async confirmAlertDialog(buttonText: string = 'Supprimer') {
    const dialog = this.page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: buttonText }).click();
  }

  /** Cancel an AlertDialog */
  async cancelAlertDialog() {
    const dialog = this.page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Annuler' }).click();
  }

  /** Get sidebar navigation link */
  getSidebarLink(name: string): Locator {
    return this.page.locator('aside').getByRole('link', { name });
  }

  /** Navigate via sidebar */
  async navigateViaSidebar(linkText: string) {
    await this.getSidebarLink(linkText).click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** Fill a Select component (Radix UI) */
  async fillSelect(triggerText: string | RegExp, optionText: string) {
    await this.page.getByRole('combobox').filter({ hasText: triggerText }).click();
    await this.page.getByRole('option', { name: optionText }).click();
  }

  /** Fill a Select by clicking the trigger then selecting an option */
  async selectOption(trigger: Locator, optionText: string) {
    await trigger.click();
    await this.page.getByRole('option', { name: optionText }).click();
  }

  /** Click a Select trigger and pick the first available option */
  async selectFirstOption(trigger: Locator) {
    await trigger.click();
    await this.page.getByRole('option').first().click();
  }
}
