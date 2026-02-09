import { test as base, type Page } from '@playwright/test';

/**
 * Auth fixture for E2E tests.
 * Injects a JWT token into localStorage to simulate an authenticated user.
 *
 * Usage in tests:
 *   import { test, expect } from '../fixtures/auth.fixture';
 *   test('authenticated test', async ({ authenticatedPage }) => { ... });
 *
 * Prerequisites:
 *   Set E2E_AUTH_TOKEN env var with a valid JWT token,
 *   or the fixture will skip authentication.
 */

type AuthFixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, use) => {
    const token = process.env.E2E_AUTH_TOKEN;

    if (token) {
      // Navigate to the app first so localStorage is available for the correct origin
      await page.goto('/');
      await page.evaluate((t) => {
        localStorage.setItem('auth_token', t);
      }, token);
      // Reload so the app picks up the token
      await page.reload();
      // Wait for the app to be ready
      await page.waitForLoadState('networkidle');
    }

    await use(page);
  },
});

export { expect } from '@playwright/test';
