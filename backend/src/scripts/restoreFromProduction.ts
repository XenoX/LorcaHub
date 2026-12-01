import 'dotenv/config';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as readline from 'readline';
import * as path from 'path';
import * as fs from 'fs';

const execAsync = promisify(exec);

// Production SSH host (maintainers only) — set PROD_SSH_HOST in your local .env
const PROD_SERVER = process.env.PROD_SSH_HOST || '';
const PROD_USER = process.env.PROD_SSH_USER || 'deploy';
const PROD_BACKUP_DIR = '/var/backups/lorcahub/postgresql/';
const BACKUP_PATTERN = /lorcahub_backup_(\d{8})_(\d{6})\.sql\.gz$/;
const LOCAL_DB_NAME = 'lorcahub';
const LOCAL_DB_USER = 'lorcahub';
const DOCKER_CONTAINER = 'lorcahub-postgres';

/**
 * Restore production database backup to local development environment
 * Only runs in NODE_ENV=development
 */
async function restoreFromProduction() {
  console.log('🔄 LorcaHub - Restore Production Database\n');

  // 1. Check NODE_ENV
  if (process.env.NODE_ENV !== 'development') {
    console.error('❌ This script can only run in development environment');
    console.error('   Set NODE_ENV=development before running');
    process.exit(1);
  }

  if (!PROD_SERVER) {
    console.error('❌ PROD_SSH_HOST is not set (maintainers only)');
    process.exit(1);
  }

  try {
    // 2. Check Docker container is running
    console.log('📦 Checking Docker PostgreSQL container...');
    try {
      await execAsync(`docker inspect ${DOCKER_CONTAINER} --format '{{.State.Running}}'`);
      console.log('✅ PostgreSQL container is running\n');
    } catch (error) {
      console.error(`❌ PostgreSQL container '${DOCKER_CONTAINER}' is not running`);
      console.error('   Please start it with: docker compose up -d postgres');
      process.exit(1);
    }

    // 3. List backups on production server
    console.log('🔍 Fetching list of backups from production server...');
    const sshCommand = `ssh ${PROD_USER}@${PROD_SERVER} "ls -1 ${PROD_BACKUP_DIR}"`;
    const { stdout: backupsList } = await execAsync(sshCommand);

    const backupFiles = backupsList
      .trim()
      .split('\n')
      .filter(file => BACKUP_PATTERN.test(file));

    if (backupFiles.length === 0) {
      console.error('❌ No backup files found on production server');
      process.exit(1);
    }

    // 4. Find the most recent backup
    const backupsWithDates = backupFiles.map(filename => {
      const match = filename.match(BACKUP_PATTERN);
      if (!match) return null;

      const dateStr = match[1]; // YYYYMMDD
      const timeStr = match[2]; // HHmmss
      const timestamp = new Date(
        parseInt(dateStr.slice(0, 4)),
        parseInt(dateStr.slice(4, 6)) - 1,
        parseInt(dateStr.slice(6, 8)),
        parseInt(timeStr.slice(0, 2)),
        parseInt(timeStr.slice(2, 4)),
        parseInt(timeStr.slice(4, 6))
      );

      return { filename, timestamp };
    }).filter(Boolean) as Array<{ filename: string; timestamp: Date }>;

    backupsWithDates.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const latestBackup = backupsWithDates[0];
    console.log(`✅ Latest backup found: ${latestBackup.filename}`);
    console.log(`   Date: ${latestBackup.timestamp.toLocaleString()}\n`);

    // 5. Download backup via SCP
    const tempDir = '/tmp';
    const localBackupPath = path.join(tempDir, latestBackup.filename);
    const remoteBackupPath = path.join(PROD_BACKUP_DIR, latestBackup.filename);

    console.log('⬇️  Downloading backup from production...');
    const scpCommand = `scp ${PROD_USER}@${PROD_SERVER}:${remoteBackupPath} ${localBackupPath}`;
    await execAsync(scpCommand);

    const stats = fs.statSync(localBackupPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`✅ Backup downloaded: ${fileSizeMB} MB\n`);

    // 6. Ask for confirmation
    const confirmed = await askConfirmation();
    if (!confirmed) {
      console.log('❌ Operation cancelled by user');
      fs.unlinkSync(localBackupPath);
      process.exit(0);
    }

    // 7. Drop and recreate database
    console.log('\n🔌 Terminating all connections to the database...');
    const terminateConnections = `
      SELECT pg_terminate_backend(pg_stat_activity.pid)
      FROM pg_stat_activity
      WHERE pg_stat_activity.datname = '${LOCAL_DB_NAME}'
        AND pid <> pg_backend_pid();
    `;
    await execAsync(`docker exec ${DOCKER_CONTAINER} psql -U ${LOCAL_DB_USER} -d postgres -c "${terminateConnections}"`);
    console.log('✅ All connections terminated');

    console.log('🗑️  Dropping existing database...');
    await execAsync(`docker exec ${DOCKER_CONTAINER} psql -U ${LOCAL_DB_USER} -d postgres -c "DROP DATABASE IF EXISTS ${LOCAL_DB_NAME};"`);
    console.log('✅ Database dropped');

    console.log('🔨 Creating new database...');
    await execAsync(`docker exec ${DOCKER_CONTAINER} psql -U ${LOCAL_DB_USER} -d postgres -c "CREATE DATABASE ${LOCAL_DB_NAME};"`);
    console.log('✅ Database created\n');

    // 8. Restore backup (using pg_restore for custom format)
    console.log('📥 Restoring backup (this may take a while)...');
    const restoreCommand = `docker exec -i ${DOCKER_CONTAINER} pg_restore -U ${LOCAL_DB_USER} -d ${LOCAL_DB_NAME} --no-owner --no-acl --clean --if-exists < ${localBackupPath}`;
    await execAsync(restoreCommand, { maxBuffer: 100 * 1024 * 1024 }); // 100MB buffer
    console.log('✅ Backup restored successfully\n');

    // 9. Cleanup
    console.log('🧹 Cleaning up temporary files...');
    fs.unlinkSync(localBackupPath);
    console.log('✅ Temporary files deleted\n');

    // 10. Success message
    console.log('🎉 Production database successfully restored to local environment!');
    console.log(`   Backup: ${latestBackup.filename}`);
    console.log(`   Date: ${latestBackup.timestamp.toLocaleString()}`);
    console.log(`   Size: ${fileSizeMB} MB\n`);

    console.log('⚠️  IMPORTANT: Next steps to sync with production schema:');
    console.log('   1. git checkout main');
    console.log('   2. npx prisma migrate deploy  (apply production migrations)');
    console.log('   3. npx prisma generate        (regenerate Prisma Client)');
    console.log('   4. git checkout develop       (return to your branch if needed)\n');

  } catch (error) {
    console.error('\n❌ Error during restore process:');
    if (error instanceof Error) {
      console.error(`   ${error.message}`);
      if ('stderr' in error) {
        console.error(`   ${(error as any).stderr}`);
      }
    }
    process.exit(1);
  }
}

/**
 * Ask user for confirmation before proceeding
 */
async function askConfirmation(): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log('⚠️  WARNING: This will completely erase your local database!');
    console.log('   All local data will be lost and replaced with production data.\n');

    rl.question('   Do you want to continue? (yes/no): ', (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === 'yes' || normalized === 'y');
    });
  });
}

// Run the script
restoreFromProduction();
