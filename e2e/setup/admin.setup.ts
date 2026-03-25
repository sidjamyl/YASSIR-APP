import { test as setup, expect } from '@playwright/test';
import path from 'path';

const adminAuthFile = path.join(__dirname, '../../.auth/admin.json');

setup('authenticate as admin', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Email').fill('admin@gig-app.local');
  await page.getByLabel('Mot de passe').fill('Admin@2024!GIG');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  // Wait for redirect to dashboard
  await expect(page).toHaveURL(/.*dashboard/, { timeout: 15_000 });

  // Save authenticated state
  await page.context().storageState({ path: adminAuthFile });
});
