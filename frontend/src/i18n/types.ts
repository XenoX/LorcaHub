import type { fr } from './locales/fr';

/**
 * Translation dictionary type based on French translations
 */
export type TranslationDictionary = typeof fr;

/**
 * Supported languages
 */
export type SupportedLanguage = 'fr' | 'en' | 'de' | 'it' | 'es';

/**
 * All translations object type
 */
export type Translations = Record<SupportedLanguage, TranslationDictionary>;
