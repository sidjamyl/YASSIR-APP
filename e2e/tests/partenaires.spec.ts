import { test, expect } from '@playwright/test';
import { PartenairesPage } from '../pages';

/**
 * Partenaires CRUD, card display, form validation, and edge cases.
 * Runs as admin.
 */

test.describe('Partenaires Management', () => {
  let partenaires: PartenairesPage;

  test.beforeEach(async ({ page }) => {
    partenaires = new PartenairesPage(page);
    await partenaires.goto();
    await partenaires.expectLoaded();
  });

  // ── Page Load ─────────────────────────────────────────────────────

  test('displays the partenaires page correctly', async () => {
    await expect(partenaires.addButton).toBeVisible();
  });

  // ── Create Partenaire ─────────────────────────────────────────────

  test('can create a partenaire with all fields', async () => {
    const name = `Partenaire Full ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({
      nom: name,
      type: 'Entreprise',
      description: 'Partenaire de test complet',
      rc: 'RC-123456',
      nif: 'NIF-789012',
      nis: 'NIS-345678',
      rib: 'RIB-901234',
    });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
    await partenaires.expectPartenaireVisible(name);
  });

  test('can create a partenaire type "Particulier"', async () => {
    const name = `Particulier ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({
      nom: name,
      type: 'Particulier',
    });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
    await partenaires.expectPartenaireVisible(name);
  });

  test('can create a partenaire type "Autre"', async () => {
    const name = `Autre Type ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({
      nom: name,
      type: 'Autre',
    });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
    await partenaires.expectPartenaireVisible(name);
  });

  test('can create a partenaire with only required fields', async () => {
    const name = `Minimal ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: name });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
    await partenaires.expectPartenaireVisible(name);
  });

  test('can create a partenaire with long description', async () => {
    const name = `Long Desc ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({
      nom: name,
      description: 'A'.repeat(3000),
    });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
  });

  // ── Form validation ───────────────────────────────────────────────

  test('cannot create partenaire without name', async ({ page }) => {
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: '' });
    await partenaires.submitForm('add');
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('cancel button closes dialog', async ({ page }) => {
    await partenaires.openAddDialog();
    await partenaires.cancelForm();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  // ── Edit Partenaire ───────────────────────────────────────────────

  test('can edit an existing partenaire', async ({ page }) => {
    const original = `EditTarget ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: original, type: 'Entreprise' });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);

    // Edit
    await partenaires.editPartenaire(original);
    const dialog = page.getByRole('dialog');
    const updated = `Updated ${Date.now()}`;
    await dialog.getByLabel('Nom').fill(updated);
    await partenaires.submitForm('edit');
    await partenaires.expectToast(/modifié|mis à jour|succès/i);
    await partenaires.expectPartenaireVisible(updated);
  });

  // ── Delete Partenaire ─────────────────────────────────────────────

  test('can delete a partenaire with confirmation', async () => {
    const name = `DeleteTarget ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: name });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);

    await partenaires.deletePartenaire(name);
    await partenaires.confirmAlertDialog('Supprimer');
    await partenaires.expectToast(/supprimé|succès/i);
    await partenaires.expectPartenaireNotVisible(name);
  });

  test('can cancel partenaire deletion', async () => {
    const name = `KeepMe ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: name });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);

    await partenaires.deletePartenaire(name);
    await partenaires.cancelAlertDialog();
    await partenaires.expectPartenaireVisible(name);
  });

  // ── Card display ──────────────────────────────────────────────────

  test('partenaire card shows type badge', async () => {
    const name = `BadgeTest ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({ nom: name, type: 'Entreprise' });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);
    await partenaires.expectPartenaireType(name, 'entreprise');
  });

  test('partenaire card shows financial info when provided', async () => {
    const name = `FinInfo ${Date.now()}`;
    await partenaires.openAddDialog();
    await partenaires.fillPartenaireForm({
      nom: name,
      rc: 'RC-TEST',
      nif: 'NIF-TEST',
    });
    await partenaires.submitForm('add');
    await partenaires.expectToast(/créé|ajouté|succès/i);

    const card = partenaires.getPartenaireCard(name);
    await expect(card.getByText('RC-TEST')).toBeVisible();
    await expect(card.getByText('NIF-TEST')).toBeVisible();
  });
});
