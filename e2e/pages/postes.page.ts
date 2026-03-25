import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class PostesPage extends BasePage {
  readonly heading: Locator;
  readonly addButton: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Gestion des Postes' });
    this.addButton = page.getByRole('button', { name: 'Ajouter un poste' });
    this.searchInput = page.getByPlaceholder('Rechercher un poste...');
  }

  async goto() {
    await this.navigate('/dashboard/postes');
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

  async fillPosteForm(data: { nom: string; description?: string }) {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Nom du poste').fill(data.nom);
    if (data.description) {
      await dialog.getByLabel(/Description/i).fill(data.description);
    }
  }

  async submitForm(mode: 'create' | 'edit' = 'create') {
    const dialog = this.page.getByRole('dialog');
    const buttonName = mode === 'create' ? 'Créer' : 'Modifier';
    await dialog.getByRole('button', { name: buttonName }).click();
  }

  async cancelForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Annuler' }).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async editPoste(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    // First action button in the row is edit (outline variant with Pencil icon)
    await row.getByRole('button').first().click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async deletePoste(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    // Second action button in the row is delete (destructive variant with Trash2 icon)
    await row.getByRole('button').nth(1).click();
  }

  async expectPosteVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeVisible();
  }

  async expectPosteNotVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeHidden();
  }

  async expectDeleteBlockedDialog() {
    await expect(this.page.getByText('Suppression impossible')).toBeVisible();
  }

  async dismissBlockedDialog() {
    await this.page.getByRole('button', { name: 'Compris' }).click();
  }

  getPosteRow(name: string) {
    return this.page.getByRole('row').filter({ hasText: name });
  }
}
