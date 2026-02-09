import { test, expect } from '@playwright/test';

test.describe('Lore Counter', () => {
  test('should display lore counter page', async ({ page }) => {
    await page.goto('/lore-counter');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });
});
