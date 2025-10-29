import { describe, it, expect } from 'vitest';
import { sanitizeTeamDescription } from './sanitizeHtml';

describe('sanitizeTeamDescription', () => {
  it('should allow safe HTML tags', () => {
    const html = '<p>Test paragraph</p><strong>Bold text</strong>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('<p>');
    expect(result).toContain('Test paragraph');
    expect(result).toContain('<strong>');
    expect(result).toContain('Bold text');
  });

  it('should remove script tags', () => {
    const html = '<p>Safe content</p><script>alert("xss")</script>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('Safe content');
    expect(result).not.toContain('<script>');
    expect(result).not.toContain('alert');
  });

  it('should remove dangerous attributes', () => {
    const html = '<p onclick="alert(1)">Click me</p>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('Click me');
    expect(result).not.toContain('onclick');
  });

  it('should allow links with safe attributes', () => {
    const html = '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Link</a>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('href');
    expect(result).toContain('example.com');
    expect(result).toContain('target');
    expect(result).toContain('rel');
  });

  it('should allow headings h2, h3, h4', () => {
    const html = '<h2>Heading 2</h2><h3>Heading 3</h3><h4>Heading 4</h4>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('<h2>');
    expect(result).toContain('<h3>');
    expect(result).toContain('<h4>');
  });

  it('should remove h1 and h5 tags', () => {
    const html = '<h1>Title</h1><h5>Small heading</h5>';
    const result = sanitizeTeamDescription(html);

    expect(result).not.toContain('<h1>');
    expect(result).not.toContain('<h5>');
  });

  it('should allow lists', () => {
    const html = '<ul><li>Item 1</li><li>Item 2</li></ul><ol><li>First</li></ol>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('<ul>');
    expect(result).toContain('<ol>');
    expect(result).toContain('<li>');
  });

  it('should allow text formatting', () => {
    const html = '<p><strong>Bold</strong> <em>Italic</em> <u>Underline</u> <s>Strike</s></p>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('<strong>');
    expect(result).toContain('<em>');
    expect(result).toContain('<u>');
    expect(result).toContain('<s>');
  });

  it('should handle empty string', () => {
    const result = sanitizeTeamDescription('');
    expect(result).toBe('');
  });

  it('should handle plain text', () => {
    const text = 'Just plain text';
    const result = sanitizeTeamDescription(text);
    expect(result).toBe('Just plain text');
  });

  it('should remove iframe tags', () => {
    const html = '<p>Content</p><iframe src="malicious.com"></iframe>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('Content');
    expect(result).not.toContain('<iframe>');
    expect(result).not.toContain('malicious');
  });

  it('should remove style tags', () => {
    const html = '<style>body { display: none; }</style><p>Content</p>';
    const result = sanitizeTeamDescription(html);

    expect(result).not.toContain('<style>');
    expect(result).toContain('Content');
  });

  it('should handle nested tags correctly', () => {
    const html = '<p><strong><em>Bold and italic</em></strong></p>';
    const result = sanitizeTeamDescription(html);

    expect(result).toContain('<strong>');
    expect(result).toContain('<em>');
    expect(result).toContain('Bold and italic');
  });

  it('should preserve line breaks', () => {
    const html = '<p>Line 1<br>Line 2</p>';
    const result = sanitizeTeamDescription(html);

    expect(result).toMatch(/<br\s*\/?>/); // Allow both <br> and <br />
    expect(result).toContain('Line 1');
    expect(result).toContain('Line 2');
  });

  it('should remove javascript: URLs', () => {
    const html = '<a href="javascript:alert(1)">Bad link</a>';
    const result = sanitizeTeamDescription(html);

    expect(result).not.toContain('javascript:');
  });

  it('should handle malformed HTML gracefully', () => {
    const html = '<p>Test</strong><em>Text';
    const result = sanitizeTeamDescription(html);

    expect(result).toBeTruthy();
    expect(result).toContain('Test');
  });
});
