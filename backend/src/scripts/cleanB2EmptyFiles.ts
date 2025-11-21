import axios, { AxiosResponse } from 'axios';
import { env } from '../config/env';

/**
 * Script to clean up hide markers from B2 bucket
 * Hide markers are created when files are "deleted" in a versioned bucket
 * They hide the previous versions, causing images not to display
 *
 * WARNING: This script can only be run in production mode
 *
 * Usage:
 *   npx tsx src/scripts/cleanB2EmptyFiles.ts           # Dry run (show what would be deleted)
 *   npx tsx src/scripts/cleanB2EmptyFiles.ts --delete  # Actually delete hide markers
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

async function cleanB2EmptyFiles() {
  // Safety check: only allow in production
  if (env.NODE_ENV !== 'production') {
    console.error('❌ This script can only be run in production mode');
    console.error(`   Current NODE_ENV: ${env.NODE_ENV}`);
    console.error('\n   Run with: NODE_ENV=production npx tsx src/scripts/cleanB2EmptyFiles.ts');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const deleteFlag = args.includes('--delete');

  console.log('='.repeat(60));
  console.log('  B2 Hide Markers Cleanup Tool');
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

  // Step 3: Find hide markers
  console.log('Step 3: Identifying hide markers...\n');

  const hideMarkers = allFiles.filter(file => {
    // Find hide markers (action === 'hide')
    return file.action === 'hide';
  });

  console.log(`  Hide markers found: ${hideMarkers.length}\n`);

  if (hideMarkers.length === 0) {
    console.log('No hide markers to clean up.');
    return;
  }

  // Step 4: Show summary or delete
  if (!deleteFlag) {
    console.log('='.repeat(60));
    console.log('  DRY RUN - Hide markers that would be deleted:');
    console.log('='.repeat(60));
    console.log('');

    // Show first 50 hide markers
    const samplesToShow = hideMarkers.slice(0, 50);
    for (const file of samplesToShow) {
      const date = new Date(file.uploadTimestamp).toISOString().split('T')[0];
      console.log(`  ${file.fileName}`);
      console.log(`    - ID: ${file.fileId.substring(0, 20)}... (${date})`);
    }

    if (hideMarkers.length > 50) {
      console.log(`\n  ... and ${hideMarkers.length - 50} more files`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('  Summary');
    console.log('='.repeat(60));
    console.log(`\n  Total file versions in bucket: ${allFiles.length}`);
    console.log(`  Hide markers to delete:        ${hideMarkers.length}`);
    console.log(`\n  To actually delete, run with --delete flag:`);
    console.log('  NODE_ENV=production npx tsx src/scripts/cleanB2EmptyFiles.ts --delete\n');
    return;
  }

  // Actually delete hide markers
  console.log('='.repeat(60));
  console.log('  DELETING hide markers from B2...');
  console.log('='.repeat(60));
  console.log('');

  let deleted = 0;
  let failed = 0;
  let processed = 0;

  for (const file of hideMarkers) {
    processed++;
    const progress = `[${processed}/${hideMarkers.length}]`;

    const success = await deleteFileVersion(auth, file.fileId, file.fileName);
    if (success) {
      console.log(`  ${progress} Deleted: ${file.fileName}`);
      deleted++;
    } else {
      console.log(`  ${progress} Failed: ${file.fileName}`);
      failed++;
    }

    // Progress update every 50 deletions
    if (processed % 50 === 0) {
      console.log(`\n  Progress: ${processed}/${hideMarkers.length} processed\n`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('  Deletion Complete');
  console.log('='.repeat(60));
  console.log(`\n  Successfully deleted: ${deleted}`);
  console.log(`  Failed to delete:     ${failed}\n`);
}

cleanB2EmptyFiles().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
