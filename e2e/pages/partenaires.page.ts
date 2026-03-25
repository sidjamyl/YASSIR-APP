import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class PartenairesPage extends BasePage {
  readonly heading: Locator;
  readonly addButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Partenaires' });
    this.addButton = page.getByRole('button', { name: 'Ajouter un partenaire' });
  }

  async goto() {
    await this.navigate('/dashboard/partenaires');
    await this.waitForLoading();
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }

  // --- CRUD ---

  async openAddDialog() {
    await this.addButton.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async fillPartenaireForm(data: {
    nom: string;
    type?: string;
    description?: string;
    rc?: string;
    nif?: string;
    nis?: string;
    rib?: string;
  }) {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Nom').fill(data.nom);

    if (data.type) {
      // Type Select has default value "entreprise", so placeholder text is not shown.
      // Click the single combobox in the dialog to open it.
      await dialog.getByRole('combobox').click();
      await this.page.getByRole('option', { name: data.type }).click();
    }

    if (data.description) {
      await dialog.getByLabel('Description').fill(data.description);
    }
    if (data.rc) {
      await dialog.getByLabel(/RC/i).fill(data.rc);
    }
    if (data.nif) {
      await dialog.getByLabel(/NIF/i).fill(data.nif);
    }
    if (data.nis) {
      await dialog.getByLabel(/NIS/i).fill(data.nis);
    }
    if (data.rib) {
      await dialog.getByLabel(/RIB/i).fill(data.rib);
    }
  }

  async submitForm(mode: 'add' | 'edit' = 'add') {
    const dialog = this.page.getByRole('dialog');
    const buttonName = mode === 'add' ? 'Ajouter' : 'Mettre à jour';
    await dialog.getByRole('button', { name: buttonName }).click();
  }

  async cancelForm() {
    await this.page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click();
  }

  getPartenaireCard(name: string) {
    return this.page.locator('[data-slot="card"]').filter({ hasText: name });
  }

  async editPartenaire(name: string) {
    const card = this.getPartenaireCard(name);
    await card.getByRole('button', { name: 'Modifier' }).click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async deletePartenaire(name: string) {
    const card = this.getPartenaireCard(name);
    await card.getByRole('button', { name: 'Supprimer' }).click();
  }

  async expectPartenaireVisible(name: string) {
    await expect(this.getPartenaireCard(name)).toBeVisible();
  }

  async expectPartenaireNotVisible(name: string) {
    await expect(this.getPartenaireCard(name)).toBeHidden();
  }

  async expectPartenaireType(name: string, type: string) {
    const card = this.getPartenaireCard(name);
    await expect(card.getByText(type)).toBeVisible();
  }
}
