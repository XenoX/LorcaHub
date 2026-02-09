import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login/);
    // The login page should have a Discord login button
    const discordButton = page.locator('a[href*="discord"], button:has-text("Discord")');
    await expect(discordButton.first()).toBeVisible();
  });

  test('should redirect unauthenticated users to login for protected routes', async ({ page }) => {
    await page.goto('/collection');
    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('should redirect unauthenticated users from profile to login', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login/);
  });

  test('should redirect unauthenticated users from duel to login', async ({ page }) => {
    await page.goto('/duel');
    await expect(page).toHaveURL(/\/login/);
  });

  test('home page should be accessible without auth', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/');
    // Home page should load without redirecting
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });
});
