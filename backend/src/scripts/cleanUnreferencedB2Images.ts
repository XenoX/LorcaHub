import axios, { AxiosResponse } from 'axios';
import { prisma } from '../config/database';
import { env } from '../config/env';

/**
 * Script to clean up unreferenced images in B2 bucket
 * Lists all files in the bucket and deletes those not referenced in the database
 * Uses native B2 API to actually delete files (not just create hide markers)
 *
 * WARNING: This script can only be run in production mode
 *
 * Usage:
 *   npx tsx src/scripts/cleanUnreferencedB2Images.ts           # Dry run (show what would be deleted)
 *   npx tsx src/scripts/cleanUnreferencedB2Images.ts --delete  # Actually delete unreferenced images
 */

interface B2AuthResponse {
  authorizationToken: string;
  apiUrl: string;
  downloadUrl: string;
  accountId: string;
}

interface B2FileVersion {
  fileId: string;
  fileName: string;
  uploadTimestamp: number;
  size: number;
  action: string;
}

interface B2ListFilesResponse {
  files: B2FileVersion[];
  nextFileName: string | null;
  nextFileId: string | null;
}

async function authorizeB2(): Promise<B2AuthResponse> {
  const credentials = Buffer.from(`${env.B2_KEY_ID}:${env.B2_APPLICATION_KEY}`).toString('base64');

  const response = await axios.get('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    headers: {
      Authorization: `Basic ${credentials}`,
    },
  });

  return {
    authorizationToken: response.data.authorizationToken,
    apiUrl: response.data.apiUrl,
    downloadUrl: response.data.downloadUrl,
    accountId: response.data.accountId,
  };
}

async function listAllFileVersions(auth: B2AuthResponse, bucketId: string): Promise<B2FileVersion[]> {
  const allFiles: B2FileVersion[] = [];
  let nextFileName: string | null = null;
  let nextFileId: string | null = null;

  do {
    const response: AxiosResponse<B2ListFilesResponse> = await axios.post(
      `${auth.apiUrl}/b2api/v2/b2_list_file_versions`,
      {
        bucketId,
        maxFileCount: 10000,
        startFileName: nextFileName,
        startFileId: nextFileId,
      },
      {
        headers: {
          Authorization: auth.authorizationToken,
        },
      }
    );

    allFiles.push(...response.data.files);
    nextFileName = response.data.nextFileName;
    nextFileId = response.data.nextFileId;

    console.log(`  Fetched ${allFiles.length} file versions...`);
  } while (nextFileName);

  return allFiles;
}

async function deleteFileVersion(auth: B2AuthResponse, fileId: string, fileName: string): Promise<boolean> {
  try {
    await axios.post(
      `${auth.apiUrl}/b2api/v2/b2_delete_file_version`,
      {
        fileId,
        fileName,
      },
      {
        headers: {
          Authorization: auth.authorizationToken,
        },
      }
    );
    return true;
  } catch (error: any) {
    console.error(`  Failed to delete ${fileName} (${fileId}): ${error.message}`);
    return false;
  }
}

// Extract file key from B2 URL
function extractFileKey(url: string): string | null {
  // Handle both URL formats:
  // https://f003.backblazeb2.com/file/bucket-name/key
  // https://bucket.s3.region.backblazeb2.com/key
  const nativeMatch = url.match(/\/file\/[^/]+\/(.+)$/);
  if (nativeMatch) return nativeMatch[1];

  const s3Match = url.match(/backblazeb2\.com\/(.+)$/);
  if (s3Match) return s3Match[1];

  return null;
}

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

  // Step 1: Authorize with B2
  console.log('Step 1: Authorizing with B2...\n');
  const auth = await authorizeB2();
  console.log('  ✓ Authorization successful\n');

  // Get bucket ID from bucket name
  const bucketsResponse = await axios.post(
    `${auth.apiUrl}/b2api/v2/b2_list_buckets`,
    {
      accountId: auth.accountId,
      bucketName: env.B2_BUCKET_NAME,
    },
    {
      headers: {
        Authorization: auth.authorizationToken,
      },
    }
  );

  const bucket = bucketsResponse.data.buckets.find((b: any) => b.bucketName === env.B2_BUCKET_NAME);
  if (!bucket) {
    console.error(`❌ Bucket ${env.B2_BUCKET_NAME} not found`);
    process.exit(1);
  }

  const bucketId = bucket.bucketId;
  console.log(`  Bucket ID: ${bucketId}\n`);

  // Step 2: List all file versions in B2 bucket
  console.log('Step 2: Listing all file versions in B2 bucket...\n');
  const allFiles = await listAllFileVersions(auth, bucketId);

  // Filter out hide markers and get only actual files
  const actualFiles = allFiles.filter(f => f.action !== 'hide');
  console.log(`\n  Total file versions: ${allFiles.length}`);
  console.log(`  Actual files (excluding hide markers): ${actualFiles.length}\n`);

  if (actualFiles.length === 0) {
    console.log('No files found in bucket.');
    return;
  }

  // Step 3: Get all referenced image URLs from database
  console.log('Step 3: Fetching referenced images from database...\n');

  // Get CardTranslation imageUrls (main source of card images)
  const cardTranslations = await prisma.cardTranslation.findMany({
    select: { imageUrl: true },
  });

  // Extract unique B2 file keys from database URLs
  const referencedKeys = new Set<string>();

  for (const translation of cardTranslations) {
    if (translation.imageUrl && translation.imageUrl.includes('backblazeb2.com')) {
      const key = extractFileKey(translation.imageUrl);
      if (key) {
        referencedKeys.add(key);
      }
    }
  }

  console.log(`  Referenced images in database: ${referencedKeys.size}\n`);

  // Step 4: Find unreferenced images
  console.log('Step 4: Identifying unreferenced images...\n');

  const unreferencedFiles = actualFiles.filter(file => !referencedKeys.has(file.fileName));

  console.log(`  Unreferenced images: ${unreferencedFiles.length}\n`);

  if (unreferencedFiles.length === 0) {
    console.log('All images in B2 are referenced in the database.');
    return;
  }

  // Calculate total size
  const totalSize = unreferencedFiles.reduce((sum, file) => sum + file.size, 0);
  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);

  // Step 5: Show summary or delete
  if (!deleteFlag) {
    console.log('='.repeat(60));
    console.log('  DRY RUN - Files that would be deleted:');
    console.log('='.repeat(60));
    console.log('');

    // Group by language/setCode for better readability
    const groupedByPath: Record<string, B2FileVersion[]> = {};
    for (const file of unreferencedFiles) {
      const parts = file.fileName.split('/');
      const path = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : 'root';
      if (!groupedByPath[path]) {
        groupedByPath[path] = [];
      }
      groupedByPath[path].push(file);
    }

    // Show first 50 files or group summary
    if (unreferencedFiles.length <= 50) {
      for (const file of unreferencedFiles) {
        const sizeKB = (file.size / 1024).toFixed(1);
        const date = new Date(file.uploadTimestamp).toISOString().split('T')[0];
        console.log(`  ${file.fileName} (${sizeKB} KB, ${date})`);
      }
    } else {
      console.log('  Grouped by path (showing counts):\n');
      const sortedPaths = Object.keys(groupedByPath).sort();
      for (const path of sortedPaths) {
        const files = groupedByPath[path];
        const pathSize = files.reduce((sum, file) => sum + file.size, 0);
        const pathSizeMB = (pathSize / (1024 * 1024)).toFixed(2);
        console.log(`    ${path}: ${files.length} files (${pathSizeMB} MB)`);
      }
      console.log('\n  (Showing group summary due to large number of files)');
    }

    console.log('\n' + '='.repeat(60));
    console.log('  Summary');
    console.log('='.repeat(60));
    console.log(`\n  Total files in bucket:       ${actualFiles.length}`);
    console.log(`  Referenced in database:      ${referencedKeys.size}`);
    console.log(`  Unreferenced (to delete):    ${unreferencedFiles.length}`);
    console.log(`  Total size to free:          ${totalSizeMB} MB`);
    console.log(`\n  To actually delete, run with --delete flag:`);
    console.log('  NODE_ENV=production npx tsx src/scripts/cleanUnreferencedB2Images.ts --delete\n');
    return;
  }

  // Actually delete files
  console.log('='.repeat(60));
  console.log('  DELETING unreferenced files from B2...');
  console.log('='.repeat(60));
  console.log('');

  let deleted = 0;
  let failed = 0;

  for (let i = 0; i < unreferencedFiles.length; i++) {
    const file = unreferencedFiles[i];
    const progress = `[${i + 1}/${unreferencedFiles.length}]`;

    const success = await deleteFileVersion(auth, file.fileId, file.fileName);
    if (success) {
      console.log(`  ${progress} Deleted: ${file.fileName}`);
      deleted++;
    } else {
      console.log(`  ${progress} Failed: ${file.fileName}`);
      failed++;
    }

    // Progress update every 100 files
    if ((i + 1) % 100 === 0) {
      console.log(`\n  Progress: ${i + 1}/${unreferencedFiles.length} processed\n`);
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
