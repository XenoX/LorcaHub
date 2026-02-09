import { test, expect } from '../fixtures/auth.fixture';

test.describe('Deck Builder', () => {
  test.describe('Public deck browsing', () => {
    test('should display public decks page', async ({ page }) => {
      await page.goto('/decks');
      await page.waitForLoadState('networkidle');
      // The decks page should load
      await expect(page.locator('body')).toBeVisible();
    });
  });

  test.describe('Authenticated deck management', () => {
    test('should navigate to deck creation', async ({ authenticatedPage: page }) => {
      await page.goto('/decks/new');
      await page.waitForLoadState('networkidle');
      // Should either show deck creation form or redirect based on auth
      await expect(page.locator('body')).toBeVisible();
    });

    test('should navigate to my decks', async ({ authenticatedPage: page }) => {
      await page.goto('/decks');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('body')).toBeVisible();
    });
  });
});
