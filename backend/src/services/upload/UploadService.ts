import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { randomUUID } from 'crypto';

export class UploadService {
  private static readonly UPLOAD_DIR = path.join(__dirname, '../../../uploads');
  private static readonly TEAMS_DIR = path.join(this.UPLOAD_DIR, 'teams');
  private static readonly TOURNAMENTS_DIR = path.join(this.UPLOAD_DIR, 'tournaments');
  private static readonly CREATORS_DIR = path.join(this.UPLOAD_DIR, 'creators');

  // Validation constants
  private static readonly MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
  private static readonly ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  private static readonly MIN_DIMENSION = 200; // 200x200px minimum for avatars/logos

  // Banner constants
  private static readonly BANNER_WIDTH = 1200;
  private static readonly BANNER_HEIGHT = 400;
  private static readonly BANNER_MIN_WIDTH = 600;
  private static readonly BANNER_MIN_HEIGHT = 200;

  /**
   * Ensure upload directories exist
   */
  static async ensureDirectories(): Promise<void> {
    await fs.mkdir(this.TEAMS_DIR, { recursive: true });
    await fs.mkdir(this.TOURNAMENTS_DIR, { recursive: true });
    await fs.mkdir(this.CREATORS_DIR, { recursive: true });
  }

  /**
   * Validate uploaded file
   */
  static validateFile(file: Express.Multer.File): void {
    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      throw new Error(`File size exceeds maximum allowed size of ${this.MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    // Check MIME type
    if (!this.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new Error(`Invalid file type. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`);
    }
  }

  /**
   * Process and save team logo
   * - Validates dimensions
   * - Compresses image
   * - Saves to disk
   * Returns the relative URL path
   */
  static async processTeamLogo(file: Express.Multer.File): Promise<string> {
    this.validateFile(file);

    // Generate unique filename
    const filename = `${randomUUID()}.webp`;
    const filepath = path.join(this.TEAMS_DIR, filename);

    try {
      // Load and process image
      const image = sharp(file.buffer);
      const metadata = await image.metadata();

      // Validate dimensions
      if (!metadata.width || !metadata.height) {
        throw new Error('Unable to read image dimensions');
      }

      if (metadata.width < this.MIN_DIMENSION || metadata.height < this.MIN_DIMENSION) {
        throw new Error(`Image dimensions must be at least ${this.MIN_DIMENSION}x${this.MIN_DIMENSION}px`);
      }

      // Process image: resize if too large, compress, convert to webp
      await image
        .resize(800, 800, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toFile(filepath);

      // Return URL path (relative to public root)
      return `/uploads/teams/${filename}`;
    } catch (error) {
      // Clean up if processing fails
      try {
        await fs.unlink(filepath);
      } catch (unlinkError) {
        // Ignore unlink errors
      }
      throw error;
    }
  }

  /**
   * Delete team logo file
   */
  static async deleteTeamLogo(logoUrl: string): Promise<void> {
    if (!logoUrl) return;

    try {
      // Extract filename from URL
      const filename = path.basename(logoUrl);
      const filepath = path.join(this.TEAMS_DIR, filename);

      // Check if file exists and delete
      await fs.access(filepath);
      await fs.unlink(filepath);
    } catch (error) {
      // File doesn't exist or can't be deleted, log but don't throw
      console.error('Error deleting team logo:', error);
    }
  }

  /**
   * Get full filesystem path for a logo URL
   */
  static getLogoPath(logoUrl: string): string {
    const filename = path.basename(logoUrl);
    return path.join(this.TEAMS_DIR, filename);
  }

  /**
   * Process and save tournament banner
   * - Validates dimensions (minimum 600x200)
   * - Resizes to 1200x400 with cover fit
   * - Compresses and converts to WebP
   * Returns the relative URL path
   */
  static async processTournamentBanner(file: Express.Multer.File): Promise<string> {
    this.validateFile(file);

    // Generate unique filename
    const filename = `${randomUUID()}.webp`;
    const filepath = path.join(this.TOURNAMENTS_DIR, filename);

    try {
      // Load and process image
      const image = sharp(file.buffer);
      const metadata = await image.metadata();

      // Validate dimensions
      if (!metadata.width || !metadata.height) {
        throw new Error('Unable to read image dimensions');
      }

      if (metadata.width < this.BANNER_MIN_WIDTH || metadata.height < this.BANNER_MIN_HEIGHT) {
        throw new Error(`Image dimensions must be at least ${this.BANNER_MIN_WIDTH}x${this.BANNER_MIN_HEIGHT}px`);
      }

      // Process image: resize to banner dimensions with cover, compress, convert to webp
      await image
        .resize(this.BANNER_WIDTH, this.BANNER_HEIGHT, {
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 85 })
        .toFile(filepath);

      // Return URL path (relative to public root)
      return `/uploads/tournaments/${filename}`;
    } catch (error) {
      // Clean up if processing fails
      try {
        await fs.unlink(filepath);
      } catch (unlinkError) {
        // Ignore unlink errors
      }
      throw error;
    }
  }

  /**
   * Delete tournament banner file
   */
  static async deleteTournamentBanner(bannerUrl: string): Promise<void> {
    if (!bannerUrl) return;

    // Only delete local files (not external URLs)
    if (!bannerUrl.startsWith('/uploads/tournaments/')) {
      return;
    }

    try {
      // Extract filename from URL
      const filename = path.basename(bannerUrl);
      const filepath = path.join(this.TOURNAMENTS_DIR, filename);

      // Check if file exists and delete
      await fs.access(filepath);
      await fs.unlink(filepath);
    } catch (error) {
      // File doesn't exist or can't be deleted, log but don't throw
      console.error('Error deleting tournament banner:', error);
    }
  }

  /**
   * Process and save creator logo
   * Same pattern as team logo (200x200 min, 800x800 max, WebP)
   */
  static async processCreatorLogo(file: Express.Multer.File): Promise<string> {
    this.validateFile(file);

    const filename = `${randomUUID()}.webp`;
    const filepath = path.join(this.CREATORS_DIR, filename);

    try {
      const image = sharp(file.buffer);
      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height) {
        throw new Error('Unable to read image dimensions');
      }

      if (metadata.width < this.MIN_DIMENSION || metadata.height < this.MIN_DIMENSION) {
        throw new Error(`Image dimensions must be at least ${this.MIN_DIMENSION}x${this.MIN_DIMENSION}px`);
      }

      await image
        .resize(800, 800, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toFile(filepath);

      return `/uploads/creators/${filename}`;
    } catch (error) {
      try {
        await fs.unlink(filepath);
      } catch (unlinkError) {
        // Ignore unlink errors
      }
      throw error;
    }
  }

  /**
   * Delete creator logo file
   */
  static async deleteCreatorLogo(logoUrl: string): Promise<void> {
    if (!logoUrl) return;

    try {
      const filename = path.basename(logoUrl);
      const filepath = path.join(this.CREATORS_DIR, filename);

      await fs.access(filepath);
      await fs.unlink(filepath);
    } catch (error) {
      console.error('Error deleting creator logo:', error);
    }
  }
}
