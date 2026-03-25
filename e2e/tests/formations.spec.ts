import { test, expect } from '@playwright/test';
import { FormationsPage } from '../pages';

/**
 * Formations CRUD, search, filter, import, validation flow, and edge cases.
 * Runs as admin (chromium project with admin storageState).
 */

test.describe('Formations Management', () => {
  let formations: FormationsPage;

  test.beforeEach(async ({ page }) => {
    formations = new FormationsPage(page);
    await formations.goto();
    await formations.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the formations page correctly', async () => {
    await expect(formations.addButton).toBeVisible();
    await expect(formations.searchInput).toBeVisible();
    await expect(formations.listeTab).toBeVisible();
    await expect(formations.validationTab).toBeVisible();
  });

  // ── Create Formation ──────────────────────────────────────────────

  test('can create a new formation with all fields', async () => {
    const name = `Test Formation ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: name,
      description: 'Description de test pour la formation E2E',
      type: 'Interne',
      obligatoire: true,
      generique: true,
    });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);
    await formations.expectFormationVisible(name);
  });

  test('can create an external formation', async () => {
    const name = `Formation Externe ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: name,
      description: 'Formation externe test',
      type: 'Externe',
      obligatoire: false,
      generique: true, // Must be generique to avoid requiring poste selection
    });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);
    await formations.expectFormationVisible(name);
  });

  test('can create a formation with long description', async () => {
    const name = `Formation Long Desc ${Date.now()}`;
    const longDesc = 'A'.repeat(3000);
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: name,
      description: longDesc,
    });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);
  });

  test('can create a formation with validation delay', async () => {
    const name = `Formation Delai ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: name,
      description: 'Formation avec délai',
      delai_validation: '30',
    });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);
  });

  // ── Form validation ───────────────────────────────────────────────

  test('cannot create a formation without name', async ({ page }) => {
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: '',
      description: 'Some desc',
    });
    await formations.submitFormationForm();
    // Should stay on dialog (not close) or show error
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('cancel button closes the dialog without creating', async ({ page }) => {
    await formations.openAddDialog();
    await formations.fillFormationForm({
      nom: 'Should not be created',
      description: 'test',
    });
    await formations.cancelFormationForm();
    await expect(page.getByRole('dialog')).toBeHidden();
    await formations.expectFormationNotVisible('Should not be created');
  });

  // ── Edit Formation ────────────────────────────────────────────────

  test('can edit an existing formation', async ({ page }) => {
    // First create one
    const original = `Edit Target ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({ nom: original, description: 'to edit' });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);
    await formations.expectFormationVisible(original);

    // Now edit it
    const updated = `Edited ${Date.now()}`;
    await formations.editFormation(original);
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nom').fill(updated);
    await formations.submitFormationForm();
    await formations.expectToast(/modifiée|mise à jour|succès/i);
    await formations.expectFormationVisible(updated);
  });

  // ── Delete Formation ──────────────────────────────────────────────

  test('can delete a formation with confirmation', async () => {
    const name = `Delete Target ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({ nom: name, description: 'to delete' });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);

    await formations.deleteFormation(name);
    await formations.confirmAlertDialog('Supprimer');
    await formations.expectToast(/supprimée|succès/i);
    await formations.expectFormationNotVisible(name);
  });

  test('can cancel formation deletion', async () => {
    const name = `Keep Me ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({ nom: name, description: 'keep' });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);

    await formations.deleteFormation(name);
    await formations.cancelAlertDialog();
    await formations.expectFormationVisible(name);
  });

  // ── Search & Filter ───────────────────────────────────────────────

  test('can search formations by name', async () => {
    const name = `Searchable ${Date.now()}`;
    await formations.openAddDialog();
    await formations.fillFormationForm({ nom: name, description: 'search test' });
    await formations.submitFormationForm();
    await formations.expectToast(/créée|ajoutée|succès/i);

    await formations.search(name);
    await formations.expectFormationVisible(name);
  });

  test('search with no results shows empty state', async () => {
    await formations.search('xyznonexistent123456789');
    await expect(formations.page.getByText(/Aucune formation/i)).toBeVisible();
  });

  test('clearing search shows all formations again', async ({ page }) => {
    await formations.search('xyznonexistent');
    await formations.search('');
    // Should show formations again (at least one row)
    const rows = page.getByRole('row');
    await expect(rows.first()).toBeVisible();
  });

  // ── Tabs navigation ───────────────────────────────────────────────

  test('can switch between Liste and Validation tabs', async ({ page }) => {
    await formations.validationTab.click();
    await expect(page.getByText(/formation\(s\) à valider|Aucune formation en attente/i)).toBeVisible();

    await formations.listeTab.click();
    await expect(formations.addButton).toBeVisible();
  });

  // ── Import button ─────────────────────────────────────────────────

  test('import button is visible', async () => {
    await expect(formations.importButton).toBeVisible();
  });
});
