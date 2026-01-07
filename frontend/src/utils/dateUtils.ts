import type { TranslationKeys } from '../i18n/LanguageContext';
import type { Language } from '../i18n/translations';

/**
 * Format a date according to language preference
 * @param date - The date to format
 * @param language - Language code (en, fr, de, it)
 * @returns Formatted date string
 */
export function formatTournamentDate(date: Date | string, language: Language = 'fr'): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date;

  if (language === 'en') {
    // English format: MM/DD/YYYY HH:mm AM/PM
    return targetDate.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } else {
    // Other languages format: DD/MM/YYYY HH:mm (24h)
    const day = String(targetDate.getDate()).padStart(2, '0');
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const year = targetDate.getFullYear();
    const hours = String(targetDate.getHours()).padStart(2, '0');
    const minutes = String(targetDate.getMinutes()).padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }
}

/**
 * Format date with timezone information
 * @param date - The date to format (in UTC)
 * @param tournamentTimezone - The tournament's timezone (e.g., 'Europe/Paris')
 * @param language - Language code (en, fr, de, it)
 * @returns Formatted date string with time
 */
export function formatDateInTimezone(
  date: Date | string,
  timezone: string,
  language: Language = 'fr'
): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date;

  if (language === 'en') {
    return targetDate.toLocaleString('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } else {
    // For other languages, use FR locale
    return targetDate.toLocaleString('fr-FR', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
}

/**
 * Get timezone display name
 * @param timezone - IANA timezone name (e.g., 'Europe/Paris')
 * @returns Short timezone name (e.g., 'CET', 'EST')
 */
export function getTimezoneAbbreviation(timezone: string): string {
  // Map of common timezones to their abbreviations
  const timezoneMap: Record<string, string> = {
    'Europe/Paris': 'CET',
    'Europe/London': 'GMT',
    'Europe/Berlin': 'CET',
    'America/New_York': 'EST',
    'America/Chicago': 'CST',
    'America/Denver': 'MST',
    'America/Los_Angeles': 'PST',
    'America/Toronto': 'EST',
    'America/Sao_Paulo': 'BRT',
    'Asia/Tokyo': 'JST',
    'Asia/Shanghai': 'CST',
    'Australia/Sydney': 'AEST',
    'Pacific/Auckland': 'NZST',
  };

  return timezoneMap[timezone] || timezone;
}

/**
 * Format tournament date with timezone context
 * @param date - The date to format (in UTC)
 * @param tournamentTimezone - The tournament's timezone
 * @param isRemote - Whether the tournament is remote
 * @param language - Language code
 * @returns Object with formatted dates for display
 */
export function formatTournamentDateWithTimezone(
  date: Date | string,
  tournamentTimezone: string,
  isRemote: boolean,
  language: Language = 'fr'
): {
  primary: string;
  secondary: string | null;
  isDifferentTimezone: boolean;
} {
  const targetDate = typeof date === 'string' ? new Date(date) : date;
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const isDifferentTimezone = userTimezone !== tournamentTimezone;

  // Format in tournament timezone
  const tournamentTime = formatDateInTimezone(targetDate, tournamentTimezone, language);
  const tournamentTz = getTimezoneAbbreviation(tournamentTimezone);

  // Format in user timezone
  const userTime = formatDateInTimezone(targetDate, userTimezone, language);

  if (!isDifferentTimezone) {
    // Same timezone, no need to show both
    return {
      primary: `${tournamentTime}`,
      secondary: null,
      isDifferentTimezone: false,
    };
  }

  if (isRemote) {
    // For remote tournaments, show user's local time first
    return {
      primary: `${userTime} (votre heure locale)`,
      secondary: `${tournamentTime} ${tournamentTz} (heure du tournoi)`,
      isDifferentTimezone: true,
    };
  } else {
    // For physical tournaments, show tournament time first
    return {
      primary: `${tournamentTime} (${tournamentTz})`,
      secondary: `${userTime} (votre heure locale)`,
      isDifferentTimezone: true,
    };
  }
}

/**
 * Convert a datetime-local string to UTC ISO string in a specific timezone
 * @param dateTimeLocal - The datetime-local string (e.g., "2025-10-31T20:00")
 * @param timezone - The timezone to interpret the date in (e.g., "America/New_York")
 * @returns ISO string in UTC
 */
export function convertLocalDateToTimezoneUTC(
  dateTimeLocal: string,
  timezone: string
): string {
  // Parse the datetime-local string
  const [datePart, timePart] = dateTimeLocal.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);

  // Create a date as if it were in the target timezone
  // Create a date object and format it in both the target timezone and UTC
  const testDate = new Date(Date.UTC(year, month - 1, day, hour, minute));

  // Get the date parts as they would be in the target timezone
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(testDate);
  const tzYear = parseInt(parts.find(p => p.type === 'year')?.value || '0');
  const tzMonth = parseInt(parts.find(p => p.type === 'month')?.value || '0');
  const tzDay = parseInt(parts.find(p => p.type === 'day')?.value || '0');
  const tzHour = parseInt(parts.find(p => p.type === 'hour')?.value || '0');
  const tzMinute = parseInt(parts.find(p => p.type === 'minute')?.value || '0');

  // Calculate the offset in milliseconds
  const targetTime = new Date(Date.UTC(year, month - 1, day, hour, minute)).getTime();
  const currentTime = new Date(Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute)).getTime();
  const offset = targetTime - currentTime;

  // Apply the offset to get the correct UTC time
  const correctUTCDate = new Date(testDate.getTime() + offset);

  return correctUTCDate.toISOString();
}

/**
 * Convert a UTC ISO string to datetime-local format in a specific timezone
 * @param isoString - The UTC ISO string (e.g., "2025-10-31T00:00:00.000Z")
 * @param timezone - The timezone to display in (e.g., "America/New_York")
 * @returns datetime-local string (e.g., "2025-10-31T20:00")
 */
export function convertUTCToTimezoneLocal(
  isoString: string,
  timezone: string
): string {
  const date = new Date(isoString);

  // Validate date
  if (isNaN(date.getTime())) {
    console.error('Invalid date string:', isoString);
    // Return a fallback value instead of crashing
    return new Date().toISOString().slice(0, 16);
  }

  // Format the date in the target timezone
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const year = parts.find(p => p.type === 'year')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  const hour = parts.find(p => p.type === 'hour')?.value || '';
  const minute = parts.find(p => p.type === 'minute')?.value || '';

  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/**
 * Format a date as a human-readable relative time with time
 * @param date - The date to format
 * @param t - Translation function
 * @param language - Language code (en, fr, de, it)
 * @returns Formatted string like "Today at 14:30", "Yesterday at 18:45", "5 Jan at 14:30"
 */
export function formatRelativeDateTime(
  date: Date | string,
  t: TranslationKeys,
  language: Language = 'fr'
): string {
  const now = new Date();
  const targetDate = typeof date === 'string' ? new Date(date) : date;

  // Format time (HH:mm)
  const hours = String(targetDate.getHours()).padStart(2, '0');
  const minutes = String(targetDate.getMinutes()).padStart(2, '0');
  const timeStr = `${hours}:${minutes}`;

  // Check if same day (today)
  const isToday =
    targetDate.getDate() === now.getDate() &&
    targetDate.getMonth() === now.getMonth() &&
    targetDate.getFullYear() === now.getFullYear();

  if (isToday) {
    return `${t.time.today} ${t.time.at} ${timeStr}`;
  }

  // Check if yesterday
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    targetDate.getDate() === yesterday.getDate() &&
    targetDate.getMonth() === yesterday.getMonth() &&
    targetDate.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return `${t.time.yesterday} ${t.time.at} ${timeStr}`;
  }

  // For older dates, format as "5 Jan" or "5 Jan 2024" (if different year)
  const day = targetDate.getDate();
  const monthNames: Record<Language, string[]> = {
    fr: ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
  };
  const month = monthNames[language][targetDate.getMonth()];

  const isSameYear = targetDate.getFullYear() === now.getFullYear();
  const dateStr = isSameYear ? `${day} ${month}` : `${day} ${month} ${targetDate.getFullYear()}`;

  return `${dateStr} ${t.time.at} ${timeStr}`;
}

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
