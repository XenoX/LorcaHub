import { vi } from 'vitest';

/**
 * Creates a typed mock of the Prisma client for use in vi.mock('../config/database').
 *
 * Usage:
 *   vi.mock('../config/database', () => ({
 *     prisma: createPrismaMock({
 *       deck: { count: vi.fn().mockResolvedValue(42) },
 *       tournament: { findMany: vi.fn().mockResolvedValue([]) },
 *     }),
 *   }));
 *
 * Any model not specified will return a Proxy that returns vi.fn() for any method,
 * preventing "Cannot read properties of undefined" errors.
 */
export function createPrismaMock(overrides: Record<string, Record<string, any>> = {}) {
  return new Proxy(overrides, {
    get(target, prop: string) {
      if (prop in target) {
        return target[prop];
      }
      // Return a proxy that auto-creates vi.fn() for any method call
      return new Proxy(
        {},
        {
          get(_t, method: string) {
            return vi.fn();
          },
        }
      );
    },
  });
}
