import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly forgotPasswordLink: Locator;
  readonly showPasswordButton: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Mot de passe');
    this.submitButton = page.getByRole('button', { name: /Se connecter|Connexion en cours/i });
    this.errorMessage = page.locator('.text-destructive');
    this.forgotPasswordLink = page.getByRole('link', { name: /Mot de passe oublié/i });
    this.showPasswordButton = page.locator('button').filter({ has: page.locator('svg') }).last();
  }

  async goto() {
    await this.navigate('/login');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async expectError(text: string | RegExp) {
    await expect(this.errorMessage).toContainText(text);
  }

  async expectRedirectToDashboard() {
    await expect(this.page).toHaveURL(/.*dashboard/, { timeout: 15_000 });
  }

  async expectRedirectToPasseport() {
    await expect(this.page).toHaveURL(/.*passeport/, { timeout: 15_000 });
  }
}
