/**
 * Per-language translation loading.
 *
 * Only the active language is downloaded: each locale is a separate chunk,
 * instead of shipping the five dictionaries in the main bundle.
 */
import type { SupportedLanguage, TranslationDictionary } from './types';

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'fr', 'de', 'it', 'es'];
export const LANGUAGE_STORAGE_KEY = 'preferredLanguage';

const loaders: Record<SupportedLanguage, () => Promise<TranslationDictionary>> = {
  fr: () => import('./locales/fr').then((m) => m.fr),
  en: () => import('./locales/en').then((m) => m.en as TranslationDictionary),
  de: () => import('./locales/de').then((m) => m.de as TranslationDictionary),
  it: () => import('./locales/it').then((m) => m.it as TranslationDictionary),
  es: () => import('./locales/es').then((m) => m.es as TranslationDictionary),
};

const cache: Partial<Record<SupportedLanguage, TranslationDictionary>> = {};

/** Already-loaded dictionary, if any (synchronous). */
export function getLoadedTranslations(language: SupportedLanguage): TranslationDictionary | undefined {
  return cache[language];
}

export async function loadTranslations(language: SupportedLanguage): Promise<TranslationDictionary> {
  if (!cache[language]) {
    cache[language] = await loaders[language]();
  }
  return cache[language]!;
}

/** Language stored by the user, or the given default. */
export function getInitialLanguage(defaultLanguage: SupportedLanguage = 'fr'): SupportedLanguage {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && SUPPORTED_LANGUAGES.includes(stored as SupportedLanguage)) {
      return stored as SupportedLanguage;
    }
  } catch {
    // localStorage unavailable: fall back to the default
  }
  return defaultLanguage;
}
