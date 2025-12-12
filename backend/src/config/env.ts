import dotenv from 'dotenv';
import path from 'path';

// Load environment-specific .env file
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
  ? '.env.staging'
  : '.env';

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  DATABASE_URL: process.env.DATABASE_URL || '',
  REDIS_URL: process.env.REDIS_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '90d',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],

  // Discord OAuth2
  DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID || '',
  DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET || '',
  DISCORD_REDIRECT_URI: process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/discord/callback',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Backblaze B2 Storage
  B2_KEY_ID: process.env.B2_KEY_ID || '',
  B2_APPLICATION_KEY: process.env.B2_APPLICATION_KEY || '',
  B2_BUCKET_ID: process.env.B2_BUCKET_ID || '',
  B2_BUCKET_NAME: process.env.B2_BUCKET_NAME || 'lorcahub-card-images',
  B2_ENDPOINT: process.env.B2_ENDPOINT || 's3.eu-central-003.backblazeb2.com',
  B2_REGION: process.env.B2_REGION || 'eu-central-003',
  B2_PUBLIC_URL: process.env.B2_PUBLIC_URL || 'https://f003.backblazeb2.com/file/lorcahub-card-images',

  // B2 Backup bucket (for restoring uploads in development)
  B2_BACKUP_KEY_ID: process.env.B2_BACKUP_KEY_ID || '',
  B2_BACKUP_APPLICATION_KEY: process.env.B2_BACKUP_APPLICATION_KEY || '',
  B2_BACKUP_BUCKET_NAME: process.env.B2_BACKUP_BUCKET_NAME || 'lorcahub-backups',
};

// Validate required environment variables
const requiredEnvVars = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET'];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

// Warn if Discord credentials are not set (not blocking)
if (!process.env.DISCORD_CLIENT_ID || !process.env.DISCORD_CLIENT_SECRET) {
  console.warn('⚠️  Discord OAuth2 credentials not set. Discord login will not work.');
}

// Warn if B2 Storage credentials are not set (not blocking)
if (!process.env.B2_KEY_ID || !process.env.B2_APPLICATION_KEY) {
  console.warn('⚠️  Backblaze B2 credentials not set. Image uploads to B2 will not work.');
}
