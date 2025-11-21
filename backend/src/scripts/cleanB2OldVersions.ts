import axios, { AxiosResponse } from 'axios';
import { env } from '../config/env';

/**
 * Script to clean up old versions of files in B2 bucket
 * Keeps only the latest version of each file
 *
 * WARNING: This script can only be run in production mode
 *
 * Usage:
 *   npx tsx src/scripts/cleanB2OldVersions.ts           # Dry run (show what would be deleted)
 *   npx tsx src/scripts/cleanB2OldVersions.ts --delete  # Actually delete old versions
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

async function cleanB2OldVersions() {
  // Safety check: only allow in production
  if (env.NODE_ENV !== 'production') {
    console.error('❌ This script can only be run in production mode');
    console.error(`   Current NODE_ENV: ${env.NODE_ENV}`);
    console.error('\n   Run with: NODE_ENV=production npx tsx src/scripts/cleanB2OldVersions.ts');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const deleteFlag = args.includes('--delete');

  console.log('='.repeat(60));
  console.log('  B2 Old Versions Cleanup Tool');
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

  // Step 2: List all file versions
  console.log('Step 2: Listing all file versions...\n');
  const allFiles = await listAllFileVersions(auth, bucketId);
  console.log(`\n  Total file versions: ${allFiles.length}\n`);

  // Step 3: Group by filename and find old versions
  console.log('Step 3: Identifying old versions to delete...\n');

  const fileVersionsMap = new Map<string, B2FileVersion[]>();

  for (const file of allFiles) {
    // Skip hide markers
    if (file.action === 'hide') continue;

    const versions = fileVersionsMap.get(file.fileName) || [];
    versions.push(file);
    fileVersionsMap.set(file.fileName, versions);
  }

  // Find files with multiple versions
  const filesToClean: { fileName: string; oldVersions: B2FileVersion[] }[] = [];

  for (const [fileName, versions] of fileVersionsMap) {
    if (versions.length > 1) {
      // Sort by upload timestamp descending (newest first)
      versions.sort((a, b) => b.uploadTimestamp - a.uploadTimestamp);

      // Keep the first (newest), mark the rest for deletion
      const oldVersions = versions.slice(1);
      filesToClean.push({ fileName, oldVersions });
    }
  }

  const totalOldVersions = filesToClean.reduce((sum, f) => sum + f.oldVersions.length, 0);
  const totalSize = filesToClean.reduce(
    (sum, f) => sum + f.oldVersions.reduce((s, v) => s + v.size, 0),
    0
  );
  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);

  console.log(`  Files with multiple versions: ${filesToClean.length}`);
  console.log(`  Old versions to delete: ${totalOldVersions}`);
  console.log(`  Total size to free: ${totalSizeMB} MB\n`);

  if (totalOldVersions === 0) {
    console.log('No old versions to clean up.');
    return;
  }

  // Step 4: Show summary or delete
  if (!deleteFlag) {
    console.log('='.repeat(60));
    console.log('  DRY RUN - Old versions that would be deleted:');
    console.log('='.repeat(60));
    console.log('');

    // Show first 20 files with old versions
    const samplesToShow = filesToClean.slice(0, 20);
    for (const { fileName, oldVersions } of samplesToShow) {
      console.log(`  ${fileName}`);
      for (const version of oldVersions) {
        const date = new Date(version.uploadTimestamp).toISOString().split('T')[0];
        const sizeKB = (version.size / 1024).toFixed(1);
        console.log(`    - ${version.fileId.substring(0, 20)}... (${sizeKB} KB, ${date})`);
      }
    }

    if (filesToClean.length > 20) {
      console.log(`\n  ... and ${filesToClean.length - 20} more files`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('  Summary');
    console.log('='.repeat(60));
    console.log(`\n  Total file versions in bucket: ${allFiles.length}`);
    console.log(`  Unique files:                  ${fileVersionsMap.size}`);
    console.log(`  Old versions to delete:        ${totalOldVersions}`);
    console.log(`  Total size to free:            ${totalSizeMB} MB`);
    console.log(`\n  To actually delete, run with --delete flag:`);
    console.log('  NODE_ENV=production npx tsx src/scripts/cleanB2OldVersions.ts --delete\n');
    return;
  }

  // Actually delete old versions
  console.log('='.repeat(60));
  console.log('  DELETING old versions from B2...');
  console.log('='.repeat(60));
  console.log('');

  let deleted = 0;
  let failed = 0;
  let processed = 0;

  for (const { fileName, oldVersions } of filesToClean) {
    for (const version of oldVersions) {
      processed++;
      const progress = `[${processed}/${totalOldVersions}]`;

      const success = await deleteFileVersion(auth, version.fileId, fileName);
      if (success) {
        console.log(`  ${progress} Deleted: ${fileName} (${version.fileId.substring(0, 12)}...)`);
        deleted++;
      } else {
        console.log(`  ${progress} Failed: ${fileName}`);
        failed++;
      }

      // Progress update every 100 deletions
      if (processed % 100 === 0) {
        console.log(`\n  Progress: ${processed}/${totalOldVersions} processed\n`);
      }
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('  Deletion Complete');
  console.log('='.repeat(60));
  console.log(`\n  Successfully deleted: ${deleted}`);
  console.log(`  Failed to delete:     ${failed}`);
  console.log(`  Total size freed:     ${totalSizeMB} MB\n`);
}

cleanB2OldVersions().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
