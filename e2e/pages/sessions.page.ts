import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class SessionsPage extends BasePage {
  readonly heading: Locator;
  readonly createButton: Locator;
  readonly importButton: Locator;
  readonly searchInput: Locator;
  readonly plannedTab: Locator;
  readonly ongoingTab: Locator;
  readonly completedTab: Locator;
  readonly allTab: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Sessions de formations' });
    this.createButton = page.getByRole('button', { name: 'Créer une session' });
    this.importButton = page.getByRole('button', { name: 'Importer' });
    this.searchInput = page.getByPlaceholder('Rechercher une session...');
    this.plannedTab = page.getByRole('tab', { name: 'Planifiées' });
    this.ongoingTab = page.getByRole('tab', { name: 'En cours' });
    this.completedTab = page.getByRole('tab', { name: 'Terminées' });
    this.allTab = page.getByRole('tab', { name: 'Toutes' });
  }

  async goto() {
    await this.navigate('/dashboard/sessions');
    await this.waitForLoading();
    // Wait for formation data to be loaded (needed for create session check)
    await this.page.waitForTimeout(2000);
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }

  async openCreateDialog() {
    await this.createButton.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async fillSessionForm(data: {
    nom: string;
    formationName?: string;
    quota?: string;
    duree?: string;
    budget?: string;
    lieu?: string;
    description?: string;
    date_debut?: string;
    date_fin?: string;
    date_ouverture_inscription?: string;
    date_fermeture_inscription?: string;
  }) {
    const dialog = this.page.getByRole('dialog');

    // General tab
    if (data.formationName) {
      await dialog.locator('[role="combobox"]').first().click();
      await this.page.getByRole('option', { name: data.formationName }).click();
    }
    await dialog.getByLabel('Nom de la session').fill(data.nom);
    if (data.quota) await dialog.getByLabel(/Nombre de participants/i).fill(data.quota);
    if (data.duree) await dialog.getByLabel(/Durée effective/i).fill(data.duree);
    if (data.budget) await dialog.getByLabel(/Budget de la session/i).fill(data.budget);

    // Dates tab
    await dialog.getByRole('tab', { name: 'Dates' }).click();
    if (data.date_debut) await dialog.getByLabel(/Date de début de la session/i).fill(data.date_debut);
    if (data.date_fin) await dialog.getByLabel(/Date de fin de la session/i).fill(data.date_fin);
    if (data.date_ouverture_inscription) {
      await dialog.getByLabel(/Ouverture des inscriptions/i).fill(data.date_ouverture_inscription);
    }
    if (data.date_fermeture_inscription) {
      await dialog.getByLabel(/Fermeture des inscriptions/i).fill(data.date_fermeture_inscription);
    }

    // Details tab
    if (data.lieu || data.description) {
      await dialog.getByRole('tab', { name: 'Détails' }).click();
      if (data.lieu) await dialog.getByLabel('Lieu').fill(data.lieu);
      if (data.description) await dialog.getByLabel('Description').fill(data.description);
    }
  }

  async submitSessionForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Créer|Modifier/i }).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async deleteSession(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name }).first();
    await row.getByTitle('Supprimer').click();
  }

  async editSession(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name }).first();
    await row.getByTitle('Modifier').click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async viewSessionDetails(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name }).first();
    await row.getByRole('link').first().click();
  }

  async expectSessionVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeVisible();
  }

  async expectSessionNotVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeHidden();
  }

  get addButton() { return this.createButton; }

  async switchTab(tab: 'planned' | 'ongoing' | 'completed' | 'all') {
    const tabMap = {
      planned: this.plannedTab,
      ongoing: this.ongoingTab,
      completed: this.completedTab,
      all: this.allTab,
    };
    await tabMap[tab].click();
  }

  async cancelSessionForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Annuler|Fermer/i }).click();
  }
}
