import { test, expect } from '../fixtures/auth.fixture';

test.describe('Duel', () => {
  test('should redirect to login if not authenticated', async ({ page }) => {
    await page.goto('/duel');
    await expect(page).toHaveURL(/\/login/);
  });

  test.describe('Authenticated duel lobby', () => {
    test('should load duel lobby', async ({ authenticatedPage: page }) => {
      await page.goto('/duel');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('body')).toBeVisible();
    });
  });
});
