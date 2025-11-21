import { b2Storage } from '../services/storage/B2StorageService';
import { prisma } from '../config/database';
import { env } from '../config/env';

/**
 * Script to clean up unreferenced images in B2 bucket
 * Lists all files in the bucket and deletes those not referenced in the database
 *
 * WARNING: This script can only be run in production mode
 *
 * Usage:
 *   npx tsx src/scripts/cleanUnreferencedB2Images.ts           # Dry run (show what would be deleted)
 *   npx tsx src/scripts/cleanUnreferencedB2Images.ts --delete  # Actually delete unreferenced images
 */
async function cleanUnreferencedB2Images() {
  // Safety check: only allow in production
  if (env.NODE_ENV !== 'production') {
    console.error('❌ This script can only be run in production mode');
    console.error(`   Current NODE_ENV: ${env.NODE_ENV}`);
    console.error('\n   Run with: NODE_ENV=production npx tsx src/scripts/cleanUnreferencedB2Images.ts');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const deleteFlag = args.includes('--delete');

  console.log('='.repeat(60));
  console.log('  B2 Unreferenced Images Cleanup Tool');
  console.log('='.repeat(60));
  console.log(`\nEnvironment: ${env.NODE_ENV}`);
  console.log(`Bucket: ${env.B2_BUCKET_NAME}\n`);

  // Step 1: List all objects in B2 bucket
  console.log('Step 1: Listing all objects in B2 bucket...\n');
  const allObjects = await b2Storage.listAllObjects();
  console.log(`  Total objects in bucket: ${allObjects.length}\n`);

  if (allObjects.length === 0) {
    console.log('No objects found in bucket.');
    return;
  }

  // Step 2: Get all referenced image URLs from database
  console.log('Step 2: Fetching referenced images from database...\n');

  // Get CardTranslation imageUrls (main source of card images)
  const cardTranslations = await prisma.cardTranslation.findMany({
    select: { imageUrl: true },
  });

  // Extract unique B2 file keys from database URLs
  const referencedKeys = new Set<string>();

  for (const translation of cardTranslations) {
    if (translation.imageUrl && translation.imageUrl.includes('backblazeb2.com')) {
      const key = b2Storage.extractFileKey(translation.imageUrl);
      if (key) {
        referencedKeys.add(key);
      }
    }
  }

  console.log(`  Referenced images in database: ${referencedKeys.size}\n`);

  // Step 3: Find unreferenced images
  console.log('Step 3: Identifying unreferenced images...\n');

  const unreferencedObjects = allObjects.filter(obj => !referencedKeys.has(obj.key));

  console.log(`  Unreferenced images: ${unreferencedObjects.length}\n`);

  if (unreferencedObjects.length === 0) {
    console.log('All images in B2 are referenced in the database.');
    return;
  }

  // Calculate total size
  const totalSize = unreferencedObjects.reduce((sum, obj) => sum + obj.size, 0);
  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);

  // Step 4: Show summary or delete
  if (!deleteFlag) {
    console.log('='.repeat(60));
    console.log('  DRY RUN - Files that would be deleted:');
    console.log('='.repeat(60));
    console.log('');

    // Group by language/setCode for better readability
    const groupedByPath: Record<string, typeof unreferencedObjects> = {};
    for (const obj of unreferencedObjects) {
      const parts = obj.key.split('/');
      const path = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : 'root';
      if (!groupedByPath[path]) {
        groupedByPath[path] = [];
      }
      groupedByPath[path].push(obj);
    }

    // Show first 50 files or group summary
    if (unreferencedObjects.length <= 50) {
      for (const obj of unreferencedObjects) {
        const sizeKB = (obj.size / 1024).toFixed(1);
        const date = obj.lastModified.toISOString().split('T')[0];
        console.log(`  ${obj.key} (${sizeKB} KB, ${date})`);
      }
    } else {
      console.log('  Grouped by path (showing counts):\n');
      const sortedPaths = Object.keys(groupedByPath).sort();
      for (const path of sortedPaths) {
        const files = groupedByPath[path];
        const pathSize = files.reduce((sum, obj) => sum + obj.size, 0);
        const pathSizeMB = (pathSize / (1024 * 1024)).toFixed(2);
        console.log(`    ${path}: ${files.length} files (${pathSizeMB} MB)`);
      }
      console.log('\n  (Showing group summary due to large number of files)');
    }

    console.log('\n' + '='.repeat(60));
    console.log('  Summary');
    console.log('='.repeat(60));
    console.log(`\n  Total objects in bucket:     ${allObjects.length}`);
    console.log(`  Referenced in database:      ${referencedKeys.size}`);
    console.log(`  Unreferenced (to delete):    ${unreferencedObjects.length}`);
    console.log(`  Total size to free:          ${totalSizeMB} MB`);
    console.log(`\n  To actually delete, run with --delete flag:`);
    console.log('  npx tsx src/scripts/cleanUnreferencedB2Images.ts --delete\n');
    return;
  }

  // Actually delete files
  console.log('='.repeat(60));
  console.log('  DELETING unreferenced files from B2...');
  console.log('='.repeat(60));
  console.log('');

  let deleted = 0;
  let failed = 0;

  for (let i = 0; i < unreferencedObjects.length; i++) {
    const obj = unreferencedObjects[i];
    const progress = `[${i + 1}/${unreferencedObjects.length}]`;

    const success = await b2Storage.deleteFile(obj.key);
    if (success) {
      console.log(`  ${progress} Deleted: ${obj.key}`);
      deleted++;
    } else {
      console.log(`  ${progress} Failed: ${obj.key}`);
      failed++;
    }

    // Progress update every 100 files
    if ((i + 1) % 100 === 0) {
      console.log(`\n  Progress: ${i + 1}/${unreferencedObjects.length} processed\n`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('  Deletion Complete');
  console.log('='.repeat(60));
  console.log(`\n  Successfully deleted: ${deleted}`);
  console.log(`  Failed to delete:     ${failed}`);
  console.log(`  Total size freed:     ${totalSizeMB} MB\n`);
}

cleanUnreferencedB2Images()
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
