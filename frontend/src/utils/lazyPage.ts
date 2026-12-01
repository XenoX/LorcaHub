import { lazy, type ComponentType } from 'react';

const RELOAD_FLAG = 'lazy-chunk-reload';

/**
 * Lazy-load a named page export so each route ships in its own chunk.
 *
 * After a deployment, a client still running the previous version may request
 * a chunk that no longer exists. In that case we reload the page once to fetch
 * the new build instead of leaving the user on a broken screen.
 */
export function lazyPage<T extends Record<string, unknown>, K extends keyof T>(
  loader: () => Promise<T>,
  name: K
) {
  return lazy(async () => {
    try {
      const module = await loader();
      try {
        sessionStorage.removeItem(RELOAD_FLAG);
      } catch {
        // sessionStorage unavailable (private mode): ignore
      }
      return { default: module[name] as ComponentType<any> };
    } catch (error) {
      let alreadyReloaded = false;
      try {
        alreadyReloaded = sessionStorage.getItem(RELOAD_FLAG) === '1';
        if (!alreadyReloaded) sessionStorage.setItem(RELOAD_FLAG, '1');
      } catch {
        alreadyReloaded = true;
      }
      if (!alreadyReloaded) {
        window.location.reload();
        // Keep Suspense pending until the reload happens
        return new Promise<never>(() => {});
      }
      throw error;
    }
  });
}
