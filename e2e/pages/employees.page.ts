import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class EmployeesPage extends BasePage {
  readonly heading: Locator;
  readonly addButton: Locator;
  readonly importButton: Locator;
  readonly searchInput: Locator;
  readonly showInactiveButton: Locator;
  readonly manageSiegesButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Employés' });
    this.addButton = page.getByRole('button', { name: 'Ajouter un employé' });
    this.importButton = page.getByRole('button', { name: 'Importer' });
    this.searchInput = page.getByPlaceholder('Rechercher un employé...');
    this.showInactiveButton = page.getByRole('button', { name: /Voir inactifs|Employés inactifs/i });
    this.manageSiegesButton = page.getByRole('button', { name: 'Gérer les sièges' });
  }

  async goto() {
    await this.navigate('/dashboard/employees');
    await this.waitForLoading();
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
  }

  // --- Employee CRUD ---

  async openAddDialog() {
    await this.addButton.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async fillAddEmployeeForm(data: {
    prenom: string;
    nom: string;
    email: string;
    matricule: string;
    mot_de_passe: string;
    date_recrutement?: string;
    poste?: string;
    raison?: string;
    droits?: string;
    siege?: string;
  }) {
    const dialog = this.page.getByRole('dialog');

    // Info tab (default)
    await dialog.getByLabel('Prénom').fill(data.prenom);
    await dialog.getByLabel('Nom', { exact: true }).fill(data.nom);
    await dialog.getByLabel('Email').fill(data.email);
    await dialog.getByLabel('Matricule').fill(data.matricule);
    await dialog.getByLabel('Mot de passe').fill(data.mot_de_passe);

    if (data.siege) {
      const siegeTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner un siège/i });
      await this.selectOption(siegeTrigger, data.siege);
    }

    // Poste & Accès tab
    await dialog.getByRole('tab', { name: /Poste|Accès/i }).click();

    if (data.date_recrutement) {
      await dialog.getByLabel('Date de recrutement').fill(data.date_recrutement);
    }

    if (data.droits) {
      const droitsTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner un type/i });
      await this.selectOption(droitsTrigger, data.droits);
    }

    if (data.poste) {
      const posteTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner un poste/i });
      await this.selectOption(posteTrigger, data.poste);
    }

    if (data.raison) {
      const raisonTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner une raison/i });
      await this.selectOption(raisonTrigger, data.raison);
    }
  }

  async submitAddForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Créer l'employé/i }).click();
  }

  /**
   * Fill all required Select fields (siege, poste) and date that are needed for form submission.
   * Should be called after fillAddEmployeeForm to ensure all required fields are set.
   */
  async fillRequiredSelects() {
    const dialog = this.page.getByRole('dialog');

    // Switch to Info tab first (siege is on this tab)
    await dialog.getByRole('tab', { name: /Informations/i }).click();
    await this.page.waitForTimeout(300);

    // Tab 1: Select first siege if not already set
    const siegeTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner un siège/i });
    if (await siegeTrigger.isVisible().catch(() => false)) {
      await this.selectFirstOption(siegeTrigger);
    }

    // Switch to Poste & Accès tab
    await dialog.getByRole('tab', { name: /Poste|Accès/i }).click();
    await this.page.waitForTimeout(300);

    // Fill date_recrutement if empty
    const dateInput = dialog.getByLabel('Date de recrutement');
    const dateValue = await dateInput.inputValue().catch(() => '');
    if (!dateValue) {
      await dateInput.fill('2025-01-15');
    }

    // Select first poste if not already set
    const posteTrigger = dialog.locator('[role="combobox"]').filter({ hasText: /Sélectionner un poste/i });
    if (await posteTrigger.isVisible().catch(() => false)) {
      await this.selectFirstOption(posteTrigger);
    }
  }

  async submitEditForm() {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Mettre à jour/i }).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async editEmployee(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByRole('button').filter({ has: this.page.locator('svg.lucide-pencil') }).click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async viewEmployeeDetails(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByRole('link').first().click();
  }

  async viewEmployeePasseport(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByTitle('Voir le passeport').click();
  }

  async deleteEmployee(name: string) {
    const row = this.page.getByRole('row').filter({ hasText: name });
    await row.getByTitle('Supprimer définitivement').click();
  }

  async expectEmployeeVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeVisible();
  }

  async expectEmployeeNotVisible(name: string) {
    await expect(this.page.getByRole('row').filter({ hasText: name })).toBeHidden();
  }

  // --- Siege management ---

  async openSiegeDialog() {
    await this.manageSiegesButton.click();
    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async addSiege(nom: string, code: string) {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Nom du siège').fill(nom);
    await dialog.getByLabel('Code du siège').fill(code);
    await dialog.getByRole('button', { name: 'Ajouter le siège' }).click();
  }

  async closeSiegeDialog() {
    await this.page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).click();
  }
}
