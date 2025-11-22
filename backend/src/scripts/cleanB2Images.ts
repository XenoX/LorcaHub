import axios, { AxiosResponse } from 'axios';
import { b2Storage } from '../services/storage/B2StorageService';
import { env } from '../config/env';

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

async function listFileVersions(auth: B2AuthResponse, bucketId: string, fileName: string): Promise<B2FileVersion[]> {
  const response: AxiosResponse<B2ListFilesResponse> = await axios.post(
    `${auth.apiUrl}/b2api/v2/b2_list_file_names`,
    {
      bucketId,
      prefix: fileName,
      maxFileCount: 100,
    },
    {
      headers: {
        Authorization: auth.authorizationToken,
      },
    }
  );

  // Filter to exact match only
  return response.data.files.filter(f => f.fileName === fileName);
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

  // Authenticate with B2 native API
  console.log('🔐 Authenticating with B2...\n');
  const auth = await authorizeB2();

  // Delete files from B2 using native API
  console.log('🗑️  Deleting files from B2...\n');
  let deleted = 0;
  let failed = 0;

  for (const obj of todayObjects) {
    // Get file versions to get the fileId
    const versions = await listFileVersions(auth, env.B2_BUCKET_ID, obj.key);

    if (versions.length === 0) {
      console.log(`  ✗ Not found: ${obj.key}`);
      failed++;
      continue;
    }

    // Delete all versions of this file
    let allDeleted = true;
    for (const version of versions) {
      const success = await deleteFileVersion(auth, version.fileId, version.fileName);
      if (!success) {
        allDeleted = false;
      }
    }

    if (allDeleted) {
      console.log(`  ✓ Deleted: ${obj.key} (${versions.length} version${versions.length > 1 ? 's' : ''})`);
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
