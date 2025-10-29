/**
 * Extract plain text from HTML string
 */
export function stripHtml(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

/**
 * Truncate text to a maximum length and add ellipsis if needed
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength).trim() + '...';
}

/**
 * Extract plain text from HTML and truncate it
 */
export function truncateHtml(html: string, maxLength: number): string {
  const plainText = stripHtml(html);
  return truncateText(plainText, maxLength);
}
