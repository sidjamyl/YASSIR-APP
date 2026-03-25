import { test as setup, expect } from '@playwright/test';
import path from 'path';

const managerAuthFile = path.join(__dirname, '../../.auth/manager.json');

setup('authenticate as manager', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Email').fill('manager@gig-app.local');
  await page.getByLabel('Mot de passe').fill('Manager@2024!GIG');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  // Wait for redirect to dashboard
  await expect(page).toHaveURL(/.*dashboard/, { timeout: 15_000 });

  // Save authenticated state
  await page.context().storageState({ path: managerAuthFile });
});
