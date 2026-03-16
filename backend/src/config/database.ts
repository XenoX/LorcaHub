import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
  ? '.env.staging'
  : '.env';

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const prismaClientSingleton = () => {
  // Detect if running as an import script (child process from importAll)
  const isScript = require.main?.filename?.includes('/scripts/');
  const databaseUrl = process.env.DATABASE_URL || '';

  // Limit connection pool for scripts to avoid exhausting PostgreSQL connections
  // when the backend server is also running
  const datasourceUrl = isScript && !databaseUrl.includes('connection_limit')
    ? `${databaseUrl}${databaseUrl.includes('?') ? '&' : '?'}connection_limit=5`
    : databaseUrl;

  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    datasourceUrl,
  });
};

declare global {
  // eslint-disable-next-line no-var
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const prisma = globalThis.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}

// Graceful shutdown - ensure connections are always released
const disconnect = async (code: number) => {
  await prisma.$disconnect();
  process.exit(code);
};

process.on('SIGINT', () => disconnect(0));
process.on('SIGTERM', () => disconnect(0));
process.on('uncaughtException', (err) => {
  console.error('[Database] Uncaught exception, disconnecting...', err);
  disconnect(1);
});
process.on('unhandledRejection', (err) => {
  console.error('[Database] Unhandled rejection, disconnecting...', err);
  disconnect(1);
});
