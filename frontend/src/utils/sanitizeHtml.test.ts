import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml', () => {
  it('should allow safe HTML tags', () => {
    const html = '<p>Test paragraph</p><strong>Bold text</strong>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<p>');
    expect(result).toContain('Test paragraph');
    expect(result).toContain('<strong>');
    expect(result).toContain('Bold text');
  });

  it('should remove script tags', () => {
    const html = '<p>Safe content</p><script>alert("xss")</script>';
    const result = sanitizeHtml(html);

    expect(result).toContain('Safe content');
    expect(result).not.toContain('<script>');
    expect(result).not.toContain('alert');
  });

  it('should remove onclick and other event handlers', () => {
    const html = '<p onclick="alert(1)" onmouseover="alert(2)">Click me</p>';
    const result = sanitizeHtml(html);

    expect(result).toContain('Click me');
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('onmouseover');
  });

  it('should allow headings h2, h3, h4', () => {
    const html = '<h2>Heading 2</h2><h3>Heading 3</h3><h4>Heading 4</h4>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<h2>');
    expect(result).toContain('<h3>');
    expect(result).toContain('<h4>');
  });

  it('should allow links with target and rel attributes', () => {
    const html = '<a href="https://example.com" target="_blank" rel="noopener">Link</a>';
    const result = sanitizeHtml(html);

    expect(result).toContain('href');
    expect(result).toContain('example.com');
    expect(result).toContain('target');
  });

  it('should allow bullet and numbered lists', () => {
    const html = '<ul><li>Item 1</li><li>Item 2</li></ul><ol><li>First</li></ol>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<ul>');
    expect(result).toContain('<ol>');
    expect(result).toContain('<li>');
  });

  it('should allow text formatting tags', () => {
    const html = '<p><strong>Bold</strong> <em>Italic</em> <u>Underline</u> <s>Strike</s></p>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<strong>');
    expect(result).toContain('<em>');
    expect(result).toContain('<u>');
    expect(result).toContain('<s>');
  });

  it('should remove iframe tags', () => {
    const html = '<p>Content</p><iframe src="malicious.com"></iframe>';
    const result = sanitizeHtml(html);

    expect(result).toContain('Content');
    expect(result).not.toContain('<iframe>');
  });

  it('should remove style and script tags', () => {
    const html = '<style>body { display: none; }</style><p>Content</p><script>alert(1)</script>';
    const result = sanitizeHtml(html);

    expect(result).not.toContain('<style>');
    expect(result).not.toContain('<script>');
    expect(result).toContain('Content');
  });

  it('should handle empty string', () => {
    const result = sanitizeHtml('');
    expect(result).toBe('');
  });

  it('should handle plain text without HTML', () => {
    const text = 'Just plain text';
    const result = sanitizeHtml(text);
    expect(result).toBe('Just plain text');
  });

  it('should preserve line breaks', () => {
    const html = '<p>Line 1<br>Line 2</p>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<br');
  });

  it('should remove javascript: protocol in links', () => {
    const html = '<a href="javascript:alert(1)">Bad link</a>';
    const result = sanitizeHtml(html);

    expect(result).not.toContain('javascript:');
  });

  it('should handle nested tags', () => {
    const html = '<p><strong><em>Bold and italic</em></strong></p>';
    const result = sanitizeHtml(html);

    expect(result).toContain('<strong>');
    expect(result).toContain('<em>');
    expect(result).toContain('Bold and italic');
  });

  it('should remove data attributes by default', () => {
    const html = '<p data-id="123" data-value="test">Content</p>';
    const result = sanitizeHtml(html);

    expect(result).toContain('Content');
    expect(result).not.toContain('data-id');
    expect(result).not.toContain('data-value');
  });

  it('should handle malformed HTML', () => {
    const html = '<p>Test</strong><em>Text';
    const result = sanitizeHtml(html);

    expect(result).toBeTruthy();
  });

  it('should allow br tags', () => {
    const html = 'Line 1<br>Line 2<br/>Line 3';
    const result = sanitizeHtml(html);

    expect(result).toContain('Line 1');
    expect(result).toContain('Line 2');
    expect(result).toContain('Line 3');
  });

  it('should strip dangerous protocols from links', () => {
    const html = '<a href="data:text/html,<script>alert(1)</script>">Link</a>';
    const result = sanitizeHtml(html);

    expect(result).not.toContain('data:');
  });
});
