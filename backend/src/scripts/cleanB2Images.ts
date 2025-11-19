import { b2Storage } from '../services/storage/B2StorageService';
import { env } from '../config/env';

/**
 * Script to clean up B2 images uploaded today
 * Lists all files in the bucket and deletes those uploaded today
 *
 * WARNING: This script can only be run in development mode
 */
async function cleanB2Images() {
  // Safety check: only allow in development
  if (env.NODE_ENV !== 'development') {
    console.error('❌ This script can only be run in development mode');
    console.error(`   Current NODE_ENV: ${env.NODE_ENV}`);
    process.exit(1);
  }
  const args = process.argv.slice(2);
  const deleteFlag = args.includes('--delete');
  const dateArg = args.find(arg => arg.startsWith('--date='));

  // Parse target date (default: today)
  let targetDate: Date;
  if (dateArg) {
    targetDate = new Date(dateArg.split('=')[1]);
  } else {
    targetDate = new Date();
  }

  const targetDateStr = targetDate.toISOString().split('T')[0];

  console.log(`🔍 Listing all objects in B2 bucket...\n`);
  console.log(`📅 Target date: ${targetDateStr}\n`);

  // List all objects in bucket
  const allObjects = await b2Storage.listAllObjects();

  console.log(`📦 Total objects in bucket: ${allObjects.length}\n`);

  // Filter objects uploaded on target date
  const todayObjects = allObjects.filter(obj => {
    const objDate = obj.lastModified.toISOString().split('T')[0];
    return objDate === targetDateStr;
  });

  console.log(`🗓️  Objects uploaded on ${targetDateStr}: ${todayObjects.length}\n`);

  if (todayObjects.length === 0) {
    console.log('✅ No images to clean up for this date');
    return;
  }

  // Calculate total size
  const totalSize = todayObjects.reduce((sum, obj) => sum + obj.size, 0);
  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);

  if (!deleteFlag) {
    console.log('🔍 DRY RUN - Files that would be deleted:\n');
    for (const obj of todayObjects) {
      const sizeMB = (obj.size / 1024).toFixed(1);
      console.log(`  - ${obj.key} (${sizeMB} KB)`);
    }
    console.log(`\n📊 Summary:`);
    console.log(`  - Files: ${todayObjects.length}`);
    console.log(`  - Total size: ${totalSizeMB} MB`);
    console.log('\n⚠️  To actually delete, run with --delete flag');
    console.log('   npx tsx src/scripts/cleanB2Images.ts --delete');
    console.log('   npx tsx src/scripts/cleanB2Images.ts --delete --date=2025-11-19\n');
    return;
  }

  // Delete files from B2
  console.log('🗑️  Deleting files from B2...\n');
  let deleted = 0;
  let failed = 0;

  for (const obj of todayObjects) {
    const success = await b2Storage.deleteFile(obj.key);
    if (success) {
      console.log(`  ✓ Deleted: ${obj.key}`);
      deleted++;
    } else {
      console.log(`  ✗ Failed: ${obj.key}`);
      failed++;
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`  - Deleted: ${deleted}`);
  console.log(`  - Failed: ${failed}`);
  console.log(`  - Total size freed: ${totalSizeMB} MB`);
}

cleanB2Images()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
