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
   * Generate a unique filename for a card image based on content hash
   */
  private generateFileNameFromContentHash(contentHash: string, language: string, setCode: string, cardNumber: number, variant: string | null): string {
    // Format: language/setCode/number_variant_hash.jpg
    // Example: en/set1/1_a_8aa876cfe4969537e6702cacf04067e8b4f6abe3.jpg
    const variantSuffix = variant ? `_${variant}` : '';
    return `${language}/${setCode}/${cardNumber}${variantSuffix}_${contentHash}.jpg`;
  }

  /**
   * Generate the prefix pattern for finding existing images of a card
   */
  private generateFilePrefix(language: string, setCode: string, cardNumber: number, variant: string | null): string {
    const variantSuffix = variant ? `_${variant}` : '';
    return `${language}/${setCode}/${cardNumber}${variantSuffix}_`;
  }

  /**
   * Delete old images for a card that don't match the new content hash
   * @param excludeFiles - Additional files to exclude from deletion (e.g., source file when re-uploading from B2)
   */
  private async deleteOldCardImages(prefix: string, newFileName: string, excludeFiles: string[] = []): Promise<void> {
    try {
      const response = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
        })
      );

      if (response.Contents) {
        // Build regex to match only files with this exact prefix followed by hash
        // prefix is like "en/5/7_" or "en/5/7_c1_"
        // We want to match "en/5/7_HASH.jpg" but not "en/5/7_c1_HASH.jpg" when prefix is "en/5/7_"
        const prefixRegex = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-f0-9]{40}\\.jpg$`);

        for (const obj of response.Contents) {
          if (obj.Key && obj.Key !== newFileName && prefixRegex.test(obj.Key) && !excludeFiles.includes(obj.Key)) {
            console.log(`🗑️ Deleting old image: ${obj.Key}`);
            await this.deleteFile(obj.Key);
          }
        }
      }
    } catch (error: any) {
      console.error(`Failed to cleanup old images with prefix ${prefix}:`, error.message);
    }
  }

  /**
   * Extract file key from B2 URL
   * Example: https://f003.backblazeb2.com/file/lorcahub-card-images/en/1/1_hash.jpg -> en/1/1_hash.jpg
   */
  private extractFileKeyFromB2Url(url: string): string | null {
    const match = url.match(/\/file\/[^/]+\/(.+)$/);
    return match ? match[1] : null;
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
   * Uses content hash for deduplication and removes old images when content changes
   */
  async uploadCardImage(
    sourceUrl: string,
    language: string,
    setCode: string,
    cardNumber: number,
    variant: string | null = null
  ): Promise<string> {
    try {
      // Download image from source first to compute content hash
      console.log(`Downloading image from: ${sourceUrl}`);
      const response = await axios.get(sourceUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 30000,
      });

      const imageBuffer = Buffer.from(response.data);

      // Generate content hash from the actual image data
      const contentHash = crypto.createHash('sha1').update(imageBuffer).digest('hex');

      // Generate filename based on content hash
      const fileName = this.generateFileNameFromContentHash(contentHash, language, setCode, cardNumber, variant);

      // Check if file with same content already exists
      if (await this.imageExists(fileName)) {
        return `${this.publicUrl}/${fileName}`;
      }

      // Delete old images for this card (different content hash)
      // Exclude the source file if it's from B2 to avoid deleting what we just downloaded from
      const prefix = this.generateFilePrefix(language, setCode, cardNumber, variant);
      const excludeFiles: string[] = [];
      const sourceFileKey = this.extractFileKeyFromB2Url(sourceUrl);
      if (sourceFileKey) {
        excludeFiles.push(sourceFileKey);
      }
      await this.deleteOldCardImages(prefix, fileName, excludeFiles);

      // Upload new image to B2
      console.log(`Uploading to B2: ${fileName}`);
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
          Body: imageBuffer,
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
