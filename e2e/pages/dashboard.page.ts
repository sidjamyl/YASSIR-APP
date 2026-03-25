import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Tableau de bord' });
  }

  async goto() {
    await this.navigate('/dashboard');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }

  /** Verify sidebar navigation items visibility based on role */
  async expectAdminSidebar() {
    await expect(this.getSidebarLink('Tableau de bord')).toBeVisible();
    await expect(this.getSidebarLink('Employés')).toBeVisible();
    await expect(this.getSidebarLink('Formations')).toBeVisible();
    await expect(this.getSidebarLink('Postes')).toBeVisible();
    await expect(this.getSidebarLink('Partenaires')).toBeVisible();
    await expect(this.getSidebarLink('Budget')).toBeVisible();
    await expect(this.getSidebarLink('Sessions')).toBeVisible();
  }

  async expectManagerSidebar() {
    await expect(this.getSidebarLink('Employés')).toBeVisible();
    await expect(this.getSidebarLink('Formations')).toBeVisible();
    await expect(this.getSidebarLink('Sessions')).toBeVisible();
    // Manager should NOT see these:
    await expect(this.getSidebarLink('Tableau de bord')).toBeHidden();
    await expect(this.getSidebarLink('Postes')).toBeHidden();
    await expect(this.getSidebarLink('Partenaires')).toBeHidden();
    await expect(this.getSidebarLink('Budget')).toBeHidden();
  }

  async expectUserInfo(name: string | RegExp) {
    await expect(this.page.locator('aside').getByText(name)).toBeVisible();
  }

  async logout() {
    await this.page.locator('aside').getByRole('button', { name: 'Déconnexion' }).click();
  }
}
