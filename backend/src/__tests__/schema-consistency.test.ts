import { execSync } from 'child_process';
import path from 'path';
import { describe, it, expect } from 'vitest';

describe('Prisma schema consistency', () => {
  it('schema.prisma should be in sync with migrations', () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      console.log('DATABASE_URL not set, skipping schema consistency check');
      return;
    }

    const backendDir = path.resolve(__dirname, '../../');

    try {
      execSync(
        `npx prisma migrate diff --from-migrations ./prisma/migrations --to-schema-datamodel ./prisma/schema.prisma --shadow-database-url "${databaseUrl}" --exit-code`,
        {
          cwd: backendDir,
          stdio: 'pipe',
          encoding: 'utf-8',
        }
      );
    } catch (error: any) {
      if (error.status === 2) {
        const diff = error.stdout || error.stderr || '';
        expect.fail(
          `Schema is out of sync with migrations. Run "npx prisma migrate dev" to generate the missing migration.\n\nDiff:\n${diff}`
        );
      }
      throw error;
    }
  });
});
