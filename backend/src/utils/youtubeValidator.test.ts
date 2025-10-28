import { describe, it, expect } from 'vitest';
import { extractYoutubeVideoId, isValidYoutubeUrl, getYoutubeEmbedUrl } from './youtubeValidator';

describe('youtubeValidator', () => {
  describe('extractYoutubeVideoId', () => {
    it('should extract video ID from standard youtube.com/watch URL', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtube.com/watch URL without www', () => {
      const url = 'https://youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtube.com/watch URL without https', () => {
      const url = 'http://www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtube.com/watch URL without protocol', () => {
      const url = 'www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtube.com/embed URL', () => {
      const url = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtube.com/v URL', () => {
      const url = 'https://www.youtube.com/v/dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtu.be short URL', () => {
      const url = 'https://youtu.be/dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from youtu.be short URL without www', () => {
      const url = 'https://youtu.be/dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should extract video ID from mobile youtube URL', () => {
      const url = 'https://m.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should handle URL with additional query parameters', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s&list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf';
      expect(extractYoutubeVideoId(url)).toBe('dQw4w9WgXcQ');
    });

    it('should handle video ID with underscores', () => {
      const url = 'https://www.youtube.com/watch?v=abc_def_ghi';
      expect(extractYoutubeVideoId(url)).toBe('abc_def_ghi');
    });

    it('should handle video ID with hyphens', () => {
      const url = 'https://www.youtube.com/watch?v=abc-def-ghi';
      expect(extractYoutubeVideoId(url)).toBe('abc-def-ghi');
    });

    it('should return null for empty string', () => {
      expect(extractYoutubeVideoId('')).toBeNull();
    });

    it('should return null for invalid URL', () => {
      const url = 'https://www.example.com/video';
      expect(extractYoutubeVideoId(url)).toBeNull();
    });

    it('should return null for youtube URL without video ID', () => {
      const url = 'https://www.youtube.com';
      expect(extractYoutubeVideoId(url)).toBeNull();
    });

    it('should return null for youtube URL with invalid video ID format (too short)', () => {
      const url = 'https://www.youtube.com/watch?v=abc123';
      expect(extractYoutubeVideoId(url)).toBeNull();
    });

    it('should extract first 11 characters from URL with extra characters in video ID', () => {
      const url = 'https://www.youtube.com/watch?v=abc123def456ghi789';
      // The regex extracts exactly 11 characters, so this is valid behavior
      expect(extractYoutubeVideoId(url)).toBe('abc123def45');
    });

    it('should return null for youtube URL with special characters in video ID', () => {
      const url = 'https://www.youtube.com/watch?v=abc@def#ghi';
      expect(extractYoutubeVideoId(url)).toBeNull();
    });

    it('should return null for non-youtube domain', () => {
      const url = 'https://www.vimeo.com/watch?v=dQw4w9WgXcQ';
      expect(extractYoutubeVideoId(url)).toBeNull();
    });

    it('should return null for null input', () => {
      expect(extractYoutubeVideoId(null as any)).toBeNull();
    });

    it('should return null for undefined input', () => {
      expect(extractYoutubeVideoId(undefined as any)).toBeNull();
    });
  });

  describe('isValidYoutubeUrl', () => {
    it('should return true for valid youtube.com/watch URL', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should return true for valid youtu.be URL', () => {
      const url = 'https://youtu.be/dQw4w9WgXcQ';
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should return true for valid youtube.com/embed URL', () => {
      const url = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should return true for valid youtube.com/v URL', () => {
      const url = 'https://www.youtube.com/v/dQw4w9WgXcQ';
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should return true for valid mobile youtube URL', () => {
      const url = 'https://m.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should return false for invalid URL', () => {
      const url = 'https://www.example.com/video';
      expect(isValidYoutubeUrl(url)).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(isValidYoutubeUrl('')).toBe(false);
    });

    it('should return false for youtube URL without video ID', () => {
      const url = 'https://www.youtube.com';
      expect(isValidYoutubeUrl(url)).toBe(false);
    });

    it('should return false for youtube URL with invalid video ID (too short)', () => {
      const url = 'https://www.youtube.com/watch?v=abc';
      expect(isValidYoutubeUrl(url)).toBe(false);
    });
  });

  describe('getYoutubeEmbedUrl', () => {
    it('should convert standard youtube.com/watch URL to embed URL', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should convert youtu.be URL to embed URL', () => {
      const url = 'https://youtu.be/dQw4w9WgXcQ';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should convert youtube.com/v URL to embed URL', () => {
      const url = 'https://www.youtube.com/v/dQw4w9WgXcQ';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should keep embed URL as is', () => {
      const url = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should convert mobile youtube URL to embed URL', () => {
      const url = 'https://m.youtube.com/watch?v=dQw4w9WgXcQ';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should handle URL with query parameters', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should return null for invalid URL', () => {
      const url = 'https://www.example.com/video';
      expect(getYoutubeEmbedUrl(url)).toBeNull();
    });

    it('should return null for empty string', () => {
      expect(getYoutubeEmbedUrl('')).toBeNull();
    });

    it('should return null for youtube URL without video ID', () => {
      const url = 'https://www.youtube.com';
      expect(getYoutubeEmbedUrl(url)).toBeNull();
    });

    it('should return null for youtube URL with invalid video ID (too short)', () => {
      const url = 'https://www.youtube.com/watch?v=abc';
      expect(getYoutubeEmbedUrl(url)).toBeNull();
    });

    it('should handle video ID with special characters', () => {
      const url = 'https://www.youtube.com/watch?v=abc-DEF_123';
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/abc-DEF_123');
    });
  });

  describe('Edge cases and real-world scenarios', () => {
    it('should handle Rick Astley - Never Gonna Give You Up URL', () => {
      const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      const videoId = extractYoutubeVideoId(url);
      expect(videoId).toBe('dQw4w9WgXcQ');
      expect(isValidYoutubeUrl(url)).toBe(true);
      expect(getYoutubeEmbedUrl(url)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    });

    it('should handle URL copied from browser address bar', () => {
      const url = 'https://www.youtube.com/watch?v=jNQXAC9IVRw&ab_channel=jawed';
      const videoId = extractYoutubeVideoId(url);
      expect(videoId).toBe('jNQXAC9IVRw');
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should handle URL from share button (short link)', () => {
      const url = 'https://youtu.be/jNQXAC9IVRw';
      const videoId = extractYoutubeVideoId(url);
      expect(videoId).toBe('jNQXAC9IVRw');
      expect(isValidYoutubeUrl(url)).toBe(true);
    });

    it('should handle URL with timestamp', () => {
      const url = 'https://www.youtube.com/watch?v=jNQXAC9IVRw&t=42s';
      const videoId = extractYoutubeVideoId(url);
      expect(videoId).toBe('jNQXAC9IVRw');
    });

    it('should reject URLs that look similar but are not YouTube', () => {
      const urls = [
        'https://www.youtube-nocookie.com/watch?v=dQw4w9WgXcQ',
        'https://www.youtube.co.uk/watch?v=dQw4w9WgXcQ',
        'https://youtube.fake.com/watch?v=dQw4w9WgXcQ',
      ];

      urls.forEach(url => {
        expect(extractYoutubeVideoId(url)).toBeNull();
        expect(isValidYoutubeUrl(url)).toBe(false);
        expect(getYoutubeEmbedUrl(url)).toBeNull();
      });
    });
  });
});
