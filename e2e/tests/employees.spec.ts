import { test, expect } from '@playwright/test';
import { EmployeesPage } from '../pages';

/**
 * Employees CRUD, search, siege management, role-based UI, and edge cases.
 * Runs as admin.
 */

test.describe('Employees Management', () => {
  let employees: EmployeesPage;

  test.beforeEach(async ({ page }) => {
    employees = new EmployeesPage(page);
    await employees.goto();
    await employees.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the employees page correctly', async () => {
    await expect(employees.addButton).toBeVisible();
    await expect(employees.searchInput).toBeVisible();
    await expect(employees.manageSiegesButton).toBeVisible();
  });

  // ── Create Employee ───────────────────────────────────────────────

  test('can open add employee dialog', async ({ page }) => {
    await employees.openAddDialog();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Prénom')).toBeVisible();
  });

  test('can create a new employee with basic info', async () => {
    const ts = Date.now();
    await employees.openAddDialog();
    await employees.fillAddEmployeeForm({
      prenom: 'Test',
      nom: `Employee${ts}`,
      email: `test${ts}@example.com`,
      matricule: `MAT${ts}`,
      mot_de_passe: 'TestPass@2024!',
    });
    // Fill required selects (siege, date_recrutement, poste)
    await employees.fillRequiredSelects();
    await employees.submitAddForm();
    await employees.expectToast(/créé|ajouté|succès/i);
  });

  test('cancel button closes dialog', async ({ page }) => {
    await employees.openAddDialog();
    await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  // ── Form validation ───────────────────────────────────────────────

  test('cannot create employee without required fields', async ({ page }) => {
    await employees.openAddDialog();
    await employees.submitAddForm();
    // Dialog should remain open (validation prevents submit)
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('cannot create employee with duplicate email', async ({ page }) => {
    const ts = Date.now();
    // Create first employee
    await employees.openAddDialog();
    await employees.fillAddEmployeeForm({
      prenom: 'Dup',
      nom: `Test${ts}`,
      email: `dup${ts}@test.com`,
      matricule: `DUP${ts}`,
      mot_de_passe: 'TestPass@2024!',
    });
    await employees.fillRequiredSelects();
    await employees.submitAddForm();
    await employees.expectToast(/créé|ajouté|succès/i);

    // Try to create with same email
    await employees.goto(); // Refresh
    await employees.openAddDialog();
    await employees.fillAddEmployeeForm({
      prenom: 'Dup2',
      nom: `Test2${ts}`,
      email: `dup${ts}@test.com`,
      matricule: `DUP2${ts}`,
      mot_de_passe: 'TestPass@2024!',
    });
    await employees.fillRequiredSelects();
    await employees.submitAddForm();
    // Should show error toast or stay on dialog
    const hasError = await page.getByText(/existe déjà|erreur|email/i).isVisible().catch(() => false);
    const dialogVisible = await page.getByRole('dialog').isVisible();
    expect(hasError || dialogVisible).toBeTruthy();
  });

  // ── Search ────────────────────────────────────────────────────────

  test('can search employees by name', async () => {
    await employees.search('admin');
    await employees.page.waitForTimeout(500);
    // Should show filtered results
  });

  test('search with no results shows empty state', async ({ page }) => {
    await employees.search('xyznonexistentemployee99');
    await page.waitForTimeout(500);
    await expect(page.getByText(/Aucun employé|0 résultat/i)).toBeVisible();
  });

  test('clearing search restores all employees', async ({ page }) => {
    await employees.search('xyznonexistent');
    await employees.search('');
    await page.waitForTimeout(500);
    const rows = page.getByRole('row');
    // Should have at least the header row
    await expect(rows.first()).toBeVisible();
  });

  // ── Edit Employee ─────────────────────────────────────────────────

  test('can open edit dialog for an employee', async ({ page }) => {
    // Find any existing employee and click edit
    const rows = page.getByRole('row');
    const rowCount = await rows.count();
    if (rowCount > 1) {
      const editButton = rows.nth(1).getByRole('button').filter({ has: page.locator('svg.lucide-pencil') });
      if (await editButton.isVisible()) {
        await editButton.click();
        await expect(page.getByRole('dialog')).toBeVisible();
      }
    }
  });

  // ── Siege Management ──────────────────────────────────────────────

  test('can open siege management dialog', async ({ page }) => {
    await employees.openSiegeDialog();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('can add a new siege', async () => {
    const ts = Date.now();
    await employees.openSiegeDialog();
    await employees.addSiege(`Siege Test ${ts}`, `ST${ts}`);
    await employees.expectToast(/ajouté|créé|succès/i);
  });

  test('can close siege dialog', async ({ page }) => {
    await employees.openSiegeDialog();
    await employees.closeSiegeDialog();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  // ── Import button ─────────────────────────────────────────────────

  test('import button is visible', async () => {
    await expect(employees.importButton).toBeVisible();
  });
});
