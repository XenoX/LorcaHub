import { S3Client, PutObjectCommand, HeadObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import axios from 'axios';
import crypto from 'crypto';
import { env } from '../../config/env';

/**
 * Service for managing card images in Backblaze B2 storage
 */
export class B2StorageService {
  private s3Client: S3Client;
  private bucketName: string;
  private publicUrl: string;

  constructor() {
    // Initialize S3 client with Backblaze B2 credentials
    this.s3Client = new S3Client({
      endpoint: `https://${env.B2_ENDPOINT}`,
      region: env.B2_REGION,
      credentials: {
        accessKeyId: env.B2_KEY_ID,
        secretAccessKey: env.B2_APPLICATION_KEY,
      },
    });

    this.bucketName = env.B2_BUCKET_NAME;
    this.publicUrl = env.B2_PUBLIC_URL;
  }

  /**
   * Generate a unique filename for a card image
   */
  private generateFileName(sourceUrl: string, language: string, setCode: string, cardNumber: number, variant: string | null): string {
    // Extract hash from source URL or create one
    const urlHash = sourceUrl.match(/[a-f0-9]{40}/)?.[0] || crypto.createHash('sha1').update(sourceUrl).digest('hex');

    // Format: language/setCode/number_variant_hash.jpg
    // Example: en/set1/1_a_8aa876cfe4969537e6702cacf04067e8b4f6abe3.jpg
    const variantSuffix = variant ? `_${variant}` : '';
    return `${language}/${setCode}/${cardNumber}${variantSuffix}_${urlHash}.jpg`;
  }

  /**
   * Check if an image already exists in B2
   */
  async imageExists(fileName: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
        })
      );
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Upload a card image to B2 from a source URL
   */
  async uploadCardImage(
    sourceUrl: string,
    language: string,
    setCode: string,
    cardNumber: number,
    variant: string | null = null
  ): Promise<string> {
    try {
      // Generate filename
      const fileName = this.generateFileName(sourceUrl, language, setCode, cardNumber, variant);

      // Check if already exists
      if (await this.imageExists(fileName)) {
        return `${this.publicUrl}/${fileName}`;
      }

      // Download image from source
      console.log(`Downloading image from: ${sourceUrl}`);
      const response = await axios.get(sourceUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 30000,
      });

      // Upload to B2
      console.log(`Uploading to B2: ${fileName}`);
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
          Body: Buffer.from(response.data),
          ContentType: 'image/jpeg',
          CacheControl: 'public, max-age=31536000', // Cache for 1 year
        })
      );

      // Return public URL
      const publicImageUrl = `${this.publicUrl}/${fileName}`;
      console.log(`✓ Image uploaded successfully: ${publicImageUrl}`);
      return publicImageUrl;
    } catch (error: any) {
      console.error(`Failed to upload image to B2:`, error.message);
      throw new Error(`B2 upload failed: ${error.message}`);
    }
  }

  /**
   * Upload a card image from a buffer
   */
  async uploadFromBuffer(
    buffer: Buffer,
    language: string,
    setCode: string,
    cardNumber: number,
    variant: string | null = null
  ): Promise<string> {
    try {
      // Generate filename with random hash
      const hash = crypto.createHash('sha1').update(buffer).digest('hex');
      const variantSuffix = variant ? `_${variant}` : '';
      const fileName = `${language}/${setCode}/${cardNumber}${variantSuffix}_${hash}.jpg`;

      // Upload to B2
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
          Body: buffer,
          ContentType: 'image/jpeg',
          CacheControl: 'public, max-age=31536000',
        })
      );

      return `${this.publicUrl}/${fileName}`;
    } catch (error: any) {
      console.error(`Failed to upload buffer to B2:`, error.message);
      throw new Error(`B2 upload failed: ${error.message}`);
    }
  }

  /**
   * Get public URL for a B2 file
   */
  getPublicUrl(fileName: string): string {
    return `${this.publicUrl}/${fileName}`;
  }

  /**
   * Delete a file from B2
   */
  async deleteFile(fileName: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
        })
      );
      return true;
    } catch (error: any) {
      console.error(`Failed to delete file from B2: ${fileName}`, error.message);
      return false;
    }
  }

  /**
   * Extract file key from a B2 public URL
   */
  extractFileKey(url: string): string | null {
    if (!url.includes('backblazeb2.com')) {
      return null;
    }
    // URL format: https://f003.backblazeb2.com/file/bucket-name/path/to/file.jpg
    const match = url.match(/\/file\/[^/]+\/(.+)$/);
    return match ? match[1] : null;
  }

  /**
   * List all objects in the bucket
   */
  async listAllObjects(): Promise<{ key: string; lastModified: Date; size: number }[]> {
    const objects: { key: string; lastModified: Date; size: number }[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          ContinuationToken: continuationToken,
        })
      );

      if (response.Contents) {
        for (const obj of response.Contents) {
          if (obj.Key && obj.LastModified) {
            objects.push({
              key: obj.Key,
              lastModified: obj.LastModified,
              size: obj.Size || 0,
            });
          }
        }
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);

    return objects;
  }
}

// Export singleton instance
export const b2Storage = new B2StorageService();
