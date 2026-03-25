import { test, expect } from '@playwright/test';
import { PostesPage } from '../pages';

/**
 * Postes CRUD, search, deletion constraints, and edge cases.
 * Runs as admin.
 */

test.describe('Postes Management', () => {
  let postes: PostesPage;

  test.beforeEach(async ({ page }) => {
    postes = new PostesPage(page);
    await postes.goto();
    await postes.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the postes page correctly', async () => {
    await expect(postes.addButton).toBeVisible();
    await expect(postes.searchInput).toBeVisible();
  });

  // ── Create Poste ──────────────────────────────────────────────────

  test('can create a new poste', async () => {
    const name = `Poste Test ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name, description: 'Test description' });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);
    await postes.expectPosteVisible(name);
  });

  test('can create a poste without description', async () => {
    const name = `Poste NoDesc ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);
    await postes.expectPosteVisible(name);
  });

  test('can create a poste with long description', async () => {
    const name = `Poste LongDesc ${Date.now()}`;
    const longDesc = 'Lorem ipsum dolor sit amet. '.repeat(100);
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name, description: longDesc });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);
  });

  // ── Form validation ───────────────────────────────────────────────

  test('cannot create poste without name', async ({ page }) => {
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: '' });
    await postes.submitForm('create');
    // Dialog stays open
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('cancel button closes dialog', async ({ page }) => {
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: 'Should not create' });
    await postes.cancelForm();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  // ── Edit Poste ────────────────────────────────────────────────────

  test('can edit an existing poste', async ({ page }) => {
    // Create one first
    const original = `EditTarget ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: original, description: 'to edit' });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);

    // Edit it
    const updated = `Updated ${Date.now()}`;
    await postes.editPoste(original);
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nom du poste').fill(updated);
    await postes.submitForm('edit');
    await postes.expectToast(/modifié|mis à jour|succès/i);
    await postes.expectPosteVisible(updated);
  });

  // ── Delete Poste ──────────────────────────────────────────────────

  test('can delete a poste with no employees', async () => {
    const name = `DeleteTarget ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);

    await postes.deletePoste(name);
    await postes.confirmAlertDialog('Supprimer');
    await postes.expectToast(/supprimé|succès/i);
    await postes.expectPosteNotVisible(name);
  });

  test('can cancel poste deletion', async () => {
    const name = `KeepMe ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);

    await postes.deletePoste(name);
    await postes.cancelAlertDialog();
    await postes.expectPosteVisible(name);
  });

  // ── Search ────────────────────────────────────────────────────────

  test('can search postes by name', async () => {
    const name = `Searchable ${Date.now()}`;
    await postes.openAddDialog();
    await postes.fillPosteForm({ nom: name });
    await postes.submitForm('create');
    await postes.expectToast(/créé|ajouté|succès/i);

    await postes.search(name);
    await postes.expectPosteVisible(name);
  });

  test('search filters results correctly', async ({ page }) => {
    await postes.search('xyznonexistent99');
    await expect(page.getByText('Aucun poste trouvé')).toBeVisible();
  });

  test('clearing search restores all results', async ({ page }) => {
    await postes.search('xyznonexistent');
    await postes.search('');
    const rows = page.getByRole('row');
    await expect(rows.first()).toBeVisible();
  });

  // ── Table display ─────────────────────────────────────────────────

  test('table shows all columns', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: 'Nom' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Descriptions?/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Effectif' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Actions' })).toBeVisible();
  });
});
