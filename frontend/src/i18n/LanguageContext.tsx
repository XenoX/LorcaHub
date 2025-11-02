import { createContext, useContext, useState, ReactNode } from 'react';
import { translations, Language, TranslationKeys } from './translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
  defaultLanguage?: Language;
}

// Supported languages
const SUPPORTED_LANGUAGES: Language[] = ['en', 'fr', 'de', 'it'];

/**
 * Détecte la langue du navigateur et retourne une langue supportée
 * Fallback sur 'fr' si la langue du navigateur n'est pas supportée
 */
function detectBrowserLanguage(): Language {
  // Essayer de récupérer la langue du navigateur
  const browserLang = navigator.language || navigator.languages?.[0] || 'fr';

  // Extraire le code de langue (ex: "fr-FR" -> "fr", "en-US" -> "en")
  const langCode = browserLang.split('-')[0].toLowerCase();

  // Vérifier si la langue est supportée
  if (SUPPORTED_LANGUAGES.includes(langCode as Language)) {
    return langCode as Language;
  }

  // Fallback sur français
  return 'fr';
}

export function LanguageProvider({ children, defaultLanguage }: LanguageProviderProps) {
  // Charger la langue depuis localStorage, sinon détecter la langue du navigateur
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = localStorage.getItem('preferredLanguage');
    if (stored && SUPPORTED_LANGUAGES.includes(stored as Language)) {
      return stored as Language;
    }

    // Si pas de langue en localStorage, utiliser defaultLanguage si fourni
    // sinon détecter la langue du navigateur
    return defaultLanguage || detectBrowserLanguage();
  });

  // Fonction pour changer la langue
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('preferredLanguage', lang);
  };

  const value: LanguageContextType = {
    language,
    setLanguage,
    t: translations[language],
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export function useTranslation(): TranslationKeys {
  const { t } = useLanguage();
  return t;
}

export type { TranslationKeys };
