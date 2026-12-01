import { S3Client, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { env } from '../config/env';

const execAsync = promisify(exec);

const BACKUP_FOLDER = 'web';
const TEMP_DIR = '/tmp/lorcahub-backup';
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const TEAMS_UPLOADS_DIR = path.join(UPLOADS_DIR, 'teams');

// Production server config (for SSH fallback)
// Production SSH host (maintainers only) — set PROD_SSH_HOST in your local .env
const PROD_SERVER = process.env.PROD_SSH_HOST || '';
const PROD_USER = process.env.PROD_SSH_USER || 'deploy';
const PROD_BACKUP_DIR = '/var/backups/lorcahub/web/';

type DownloadMethod = 'b2' | 'ssh';

/**
 * Restore team logos from backup
 * Only runs in NODE_ENV=development
 *
 * Usage:
 *   npx tsx src/scripts/restoreTeamLogos.ts                          # List available backups
 *   npx tsx src/scripts/restoreTeamLogos.ts <filename>               # Download from B2
 *   npx tsx src/scripts/restoreTeamLogos.ts --ssh                    # List backups via SSH
 *   npx tsx src/scripts/restoreTeamLogos.ts --ssh <filename>         # Download via SSH
 */
async function restoreTeamLogos() {
  console.log('🔄 LorcaHub - Restore Team Logos from Backup\n');

  // 1. Check NODE_ENV
  if (env.NODE_ENV !== 'development') {
    console.error('❌ This script can only run in development environment');
    console.error('   Set NODE_ENV=development before running');
    process.exit(1);
  }

  // Parse arguments
  const args = process.argv.slice(2);
  const useSSH = args.includes('--ssh');
  const backupFile = args.filter(arg => !arg.startsWith('--'))[0];

  if (useSSH) {
    await restoreViaSSH(backupFile);
  } else {
    await restoreViaB2(backupFile);
  }
}

/**
 * Restore via SSH from production server
 */
async function restoreViaSSH(backupFile?: string) {
  console.log('🔗 Using SSH to connect to production server...\n');

  if (!PROD_SERVER) {
    console.error('❌ PROD_SSH_HOST is not set (maintainers only)');
    process.exit(1);
  }

  try {
    if (!backupFile) {
      // List available backups
      console.log('📂 Listing available web backups on production server...\n');
      const sshCommand = `ssh ${PROD_USER}@${PROD_SERVER} "ls -1 ${PROD_BACKUP_DIR}"`;
      const { stdout } = await execAsync(sshCommand);

      const backupFiles = stdout
        .trim()
        .split('\n')
        .filter(file => file.endsWith('.tar.gz'))
        .sort()
        .reverse();

      if (backupFiles.length === 0) {
        console.error('❌ No backup files found on production server');
        process.exit(1);
      }

      console.log('Available backups:');
      backupFiles.slice(0, 10).forEach((file, index) => {
        console.log(`  ${index + 1}. ${file}`);
      });

      console.log('\nUsage: npx tsx src/scripts/restoreTeamLogos.ts --ssh <backup-filename>');
      console.log(`Example: npx tsx src/scripts/restoreTeamLogos.ts --ssh ${backupFiles[0]}`);
      process.exit(0);
    }

    // Download backup via SCP
    console.log(`📥 Downloading backup via SCP: ${backupFile}...`);

    // Create temp directory
    if (fs.existsSync(TEMP_DIR)) {
      fs.rmSync(TEMP_DIR, { recursive: true });
    }
    fs.mkdirSync(TEMP_DIR, { recursive: true });

    const localBackupPath = path.join(TEMP_DIR, backupFile);
    const remoteBackupPath = path.join(PROD_BACKUP_DIR, backupFile);

    const scpCommand = `scp ${PROD_USER}@${PROD_SERVER}:${remoteBackupPath} ${localBackupPath}`;
    await execAsync(scpCommand);

    const stats = fs.statSync(localBackupPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`✅ Backup downloaded: ${fileSizeMB} MB\n`);

    await extractAndCopyLogos(localBackupPath);

  } catch (error) {
    handleError(error);
  }
}

/**
 * Restore via B2 (Backblaze)
 */
async function restoreViaB2(backupFile?: string) {
  // Check B2 credentials (prefer dedicated backup credentials, fallback to main B2 credentials)
  const keyId = env.B2_BACKUP_KEY_ID || env.B2_KEY_ID;
  const applicationKey = env.B2_BACKUP_APPLICATION_KEY || env.B2_APPLICATION_KEY;

  if (!keyId || !applicationKey) {
    console.error('❌ B2 credentials not configured');
    console.error('   Please set B2_BACKUP_KEY_ID/B2_BACKUP_APPLICATION_KEY');
    console.error('   or B2_KEY_ID/B2_APPLICATION_KEY in .env');
    console.error('\n   Alternatively, use --ssh flag to download via SSH:');
    console.error('   npx tsx src/scripts/restoreTeamLogos.ts --ssh');
    process.exit(1);
  }

  if (env.B2_BACKUP_KEY_ID && env.B2_BACKUP_APPLICATION_KEY) {
    console.log('🔑 Using dedicated backup bucket credentials\n');
  } else {
    console.log('🔑 Using main B2 credentials (may not have access to backup bucket)\n');
  }

  // Initialize S3 client for B2
  const s3Client = new S3Client({
    endpoint: `https://${env.B2_ENDPOINT}`,
    region: env.B2_REGION,
    credentials: {
      accessKeyId: keyId,
      secretAccessKey: applicationKey,
    },
  });

  const backupBucketName = env.B2_BACKUP_BUCKET_NAME;

  try {
    if (!backupFile) {
      console.log('📂 Listing available web backups on B2...\n');

      const response = await s3Client.send(
        new ListObjectsV2Command({
          Bucket: backupBucketName,
          Prefix: `${BACKUP_FOLDER}/`,
        })
      );

      if (!response.Contents || response.Contents.length === 0) {
        console.error('❌ No backup files found in B2');
        console.error('\n   Try using --ssh flag to download via SSH instead:');
        console.error('   npx tsx src/scripts/restoreTeamLogos.ts --ssh');
        process.exit(1);
      }

      // Sort by date (most recent first)
      const backups = response.Contents
        .filter(obj => obj.Key?.endsWith('.tar.gz'))
        .sort((a, b) => {
          const dateA = a.LastModified?.getTime() || 0;
          const dateB = b.LastModified?.getTime() || 0;
          return dateB - dateA;
        });

      console.log('Available backups:');
      backups.slice(0, 10).forEach((backup, index) => {
        const size = backup.Size ? `${(backup.Size / 1024 / 1024).toFixed(2)} MB` : 'unknown';
        const date = backup.LastModified?.toLocaleString() || 'unknown';
        const fileName = backup.Key?.split('/').pop() || '';
        console.log(`  ${index + 1}. ${fileName} (${size}) - ${date}`);
      });

      console.log('\nUsage: npx tsx src/scripts/restoreTeamLogos.ts <backup-filename>');
      console.log('Example: npx tsx src/scripts/restoreTeamLogos.ts lorcahub-backup-2025-12-12_01-00-01.tar.gz');
      process.exit(0);
    }

    const backupKey = `${BACKUP_FOLDER}/${backupFile}`;
    console.log(`📥 Downloading backup from B2: ${backupFile}...`);

    // Download backup from B2
    const getResponse = await s3Client.send(
      new GetObjectCommand({
        Bucket: backupBucketName,
        Key: backupKey,
      })
    );

    if (!getResponse.Body) {
      console.error('❌ Failed to download backup file');
      process.exit(1);
    }

    // Create temp directory
    if (fs.existsSync(TEMP_DIR)) {
      fs.rmSync(TEMP_DIR, { recursive: true });
    }
    fs.mkdirSync(TEMP_DIR, { recursive: true });

    const localBackupPath = path.join(TEMP_DIR, backupFile);

    // Save to file
    const writeStream = fs.createWriteStream(localBackupPath);
    await pipeline(getResponse.Body as Readable, writeStream);

    const stats = fs.statSync(localBackupPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`✅ Backup downloaded: ${fileSizeMB} MB\n`);

    await extractAndCopyLogos(localBackupPath);

  } catch (error) {
    handleError(error);
  }
}

/**
 * Extract backup and copy team logos
 */
async function extractAndCopyLogos(localBackupPath: string) {
  // Extract backup
  console.log('📦 Extracting backup...');
  const extractDir = path.join(TEMP_DIR, 'extracted');
  fs.mkdirSync(extractDir, { recursive: true });

  await execAsync(`tar -xzf "${localBackupPath}" -C "${extractDir}"`);
  console.log('✅ Backup extracted\n');

  // Find team logos
  console.log('🔍 Looking for team logos...');

  // The backup structure is usually: extracted/uploads/teams/
  const possiblePaths = [
    path.join(extractDir, 'uploads', 'teams'),
    path.join(extractDir, 'backend', 'uploads', 'teams'),
    path.join(extractDir, 'var', 'www', 'lorcahub', 'backend', 'uploads', 'teams'),
  ];

  let teamsSourceDir: string | null = null;
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      teamsSourceDir = p;
      break;
    }
  }

  // If not found, search recursively
  if (!teamsSourceDir) {
    console.log('   Searching in archive structure...');
    const { stdout } = await execAsync(`find "${extractDir}" -type d -name "teams" 2>/dev/null`);
    const teamsDirs = stdout.trim().split('\n').filter(Boolean);

    for (const dir of teamsDirs) {
      // Check if it's under an uploads folder
      if (dir.includes('uploads')) {
        teamsSourceDir = dir;
        break;
      }
    }
  }

  if (!teamsSourceDir) {
    console.log('⚠️  No team logos found in backup');
    console.log('   Archive structure:');
    const { stdout } = await execAsync(`find "${extractDir}" -type d | head -20`);
    console.log(stdout);
  } else {
    // Copy team logos
    console.log(`✅ Found team logos in: ${teamsSourceDir}`);

    const files = fs.readdirSync(teamsSourceDir);
    console.log(`   Found ${files.length} logo file(s)\n`);

    if (files.length > 0) {
      // Create destination directory if needed
      if (!fs.existsSync(TEAMS_UPLOADS_DIR)) {
        fs.mkdirSync(TEAMS_UPLOADS_DIR, { recursive: true });
      }

      console.log('📋 Copying team logos...');
      let copiedCount = 0;

      for (const file of files) {
        const sourcePath = path.join(teamsSourceDir, file);
        const destPath = path.join(TEAMS_UPLOADS_DIR, file);

        // Only copy files (not directories)
        if (fs.statSync(sourcePath).isFile()) {
          fs.copyFileSync(sourcePath, destPath);
          console.log(`   ✓ ${file}`);
          copiedCount++;
        }
      }

      console.log(`\n✅ Copied ${copiedCount} team logo(s) to ${TEAMS_UPLOADS_DIR}`);
    }
  }

  // Cleanup
  console.log('\n🧹 Cleaning up temporary files...');
  fs.rmSync(TEMP_DIR, { recursive: true });
  console.log('✅ Temporary files deleted\n');

  console.log('🎉 Team logos restoration complete!');
}

/**
 * Handle errors
 */
function handleError(error: unknown) {
  console.error('\n❌ Error during restoration:');
  if (error instanceof Error) {
    console.error(`   ${error.message}`);
    if ('Code' in error) {
      console.error(`   B2 Error Code: ${(error as any).Code}`);
    }
  }

  // Cleanup on error
  if (fs.existsSync(TEMP_DIR)) {
    fs.rmSync(TEMP_DIR, { recursive: true });
  }

  process.exit(1);
}

// Run the script
restoreTeamLogos();
