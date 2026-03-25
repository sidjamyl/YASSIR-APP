import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class FormationsPage extends BasePage {
  readonly heading: Locator;
  readonly addButton: Locator;
  readonly importButton: Locator;
  readonly searchInput: Locator;
  readonly listeTab: Locator;
  readonly validationTab: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Formations' });
    this.addButton = page.getByRole('button', { name: 'Ajouter une formation' });
    this.importButton = page.getByRole('button', { name: 'Importer' });
    this.searchInput = page.getByPlaceholder('Rechercher une formation...');
    this.listeTab = page.getByRole('tab', { name: 'Liste des formations' });
    this.validationTab = page.getByRole('tab', { name: 'Validation' });
  }

  async goto() {
    await this.navigate('/dashboard/formations');
    await this.waitForLoading();
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }

  // --- Formation CRUD via dialog ---

  async openAddDialog() {
    await this.addButton.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async fillFormationForm(data: {
    nom: string;
    description: string;
    type?: 'Interne' | 'Externe';
    obligatoire?: boolean;
    generique?: boolean;
    delai_validation?: string;
  }) {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Nom').fill(data.nom);
    await dialog.getByLabel('Description').fill(data.description);

    if (data.type) {
      await dialog.locator('#type').click();
      await this.page.getByRole('option', { name: data.type }).click();
    }

    if (data.obligatoire !== undefined) {
      const checkbox = dialog.getByLabel('Obligatoire');
      if (data.obligatoire) {
        await checkbox.check();
      } else {
        await checkbox.uncheck();
      }
    }

    if (data.generique !== undefined) {
      const checkbox = dialog.getByLabel('Générique');
      if (data.generique) {
        await checkbox.check();
      } else {
        await checkbox.uncheck();
      }
    }

    if (data.delai_validation) {
      await dialog.getByLabel('Délai de validation').fill(data.delai_validation);
    }
  }

  async submitFormationForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Créer|Mettre à jour/i }).click();
  }

  async cancelFormationForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Annuler' }).click();
  }

  /** Search for a formation in the list */
  async search(term: string) {
    await this.searchInput.fill(term);
  }

  /** Click edit on a formation row */
  async editFormation(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByTitle('Modifier').click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  /** Click delete on a formation row */
  async deleteFormation(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByTitle('Supprimer').click();
  }

  /** Click details on a formation row */
  async viewFormationDetails(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByTitle('Voir les détails').click();
  }

  /** Check a formation exists in the table */
  async expectFormationVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeVisible();
  }

  /** Check a formation does NOT exist in the table */
  async expectFormationNotVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeHidden();
  }

  /** Get the count of visible formations */
  async getFormationCount(): Promise<number> {
    // table body rows excluding header
    return this.page.locator('tbody tr').count();
  }
}
