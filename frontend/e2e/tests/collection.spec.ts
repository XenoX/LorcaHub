import { test, expect } from '../fixtures/auth.fixture';

test.describe('Collection', () => {
  test('should redirect to login if not authenticated', async ({ page }) => {
    await page.goto('/collection');
    await expect(page).toHaveURL(/\/login/);
  });

  test.describe('Authenticated collection', () => {
    test('should load collection page', async ({ authenticatedPage: page }) => {
      await page.goto('/collection');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('body')).toBeVisible();
    });
  });
});
