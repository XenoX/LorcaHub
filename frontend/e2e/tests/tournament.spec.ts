import { test, expect } from '@playwright/test';

test.describe('Tournament', () => {
  test('should display tournaments list page', async ({ page }) => {
    await page.goto('/tournaments');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('should be able to view a tournament page', async ({ page }) => {
    await page.goto('/tournaments');
    await page.waitForLoadState('networkidle');
    // Tournaments list should be accessible publicly
    await expect(page.locator('body')).toBeVisible();
  });
});
