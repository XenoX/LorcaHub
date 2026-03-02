/**
 * Translations module
 *
 * This file imports and re-exports all language translations.
 * Each language is defined in its own file in the locales/ directory.
 */

import { fr } from './locales/fr';
import { en } from './locales/en';
import { de } from './locales/de';
import { it } from './locales/it';
import { es } from './locales/es';
import type { Translations } from './types';

/**
 * All translations organized by language code
 */
export const translations: Translations = {
  fr,
  en,
  de,
  it,
  es,
};

/**
 * Supported language codes
 */
export type Language = keyof typeof translations;

/**
 * Translation keys structure (based on French translations)
 */
export type TranslationKeys = typeof translations.fr;
