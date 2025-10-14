import type { TranslationKeys } from '../i18n/LanguageContext';

/**
 * Format a date as a relative time string
 * @param date - The date to format
 * @param t - Translation function
 * @returns Formatted string like "Today", "Yesterday", "3 days ago", etc.
 */
export function formatRelativeTime(date: Date | string, t: TranslationKeys): string {
  const now = new Date();
  const targetDate = typeof date === 'string' ? new Date(date) : date;

  // Calculate difference in milliseconds
  const diffMs = now.getTime() - targetDate.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  // Less than 1 minute
  if (diffSeconds < 60) {
    return t.time.justNow;
  }

  // Less than 1 hour
  if (diffMinutes < 60) {
    const template = diffMinutes === 1 ? t.time.minuteAgo : t.time.minutesAgo;
    return template.replace('{count}', diffMinutes.toString());
  }

  // Less than 24 hours
  if (diffHours < 24) {
    const template = diffHours === 1 ? t.time.hourAgo : t.time.hoursAgo;
    return template.replace('{count}', diffHours.toString());
  }

  // Today
  if (diffDays === 0) {
    return t.time.today;
  }

  // Yesterday
  if (diffDays === 1) {
    return t.time.yesterday;
  }

  // Less than 30 days
  if (diffDays < 30) {
    const template = diffDays === 1 ? t.time.dayAgo : t.time.daysAgo;
    return template.replace('{count}', diffDays.toString());
  }

  // Less than 12 months
  if (diffMonths < 12) {
    const template = diffMonths === 1 ? t.time.monthAgo : t.time.monthsAgo;
    return template.replace('{count}', diffMonths.toString());
  }

  // 1 year or more
  const template = diffYears === 1 ? t.time.yearAgo : t.time.yearsAgo;
  return template.replace('{count}', diffYears.toString());
}
