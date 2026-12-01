import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import type { Language, TranslationKeys } from './translations';
import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_STORAGE_KEY,
  getInitialLanguage,
  getLoadedTranslations,
  loadTranslations,
} from './loadTranslations';

// Languages that have official Lorcana card translations
const CARD_LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

interface LanguageContextType {
  language: Language;
  cardLanguage: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
  defaultLanguage?: Language;
}

/**
 * Détecte la langue du navigateur et retourne une langue supportée
 * Fallback sur 'fr' si la langue du navigateur n'est pas supportée
 */
function detectBrowserLanguage(): Language {
  const browserLang = navigator.language || navigator.languages?.[0] || 'fr';
  const langCode = browserLang.split('-')[0].toLowerCase();
  if (SUPPORTED_LANGUAGES.includes(langCode as Language)) {
    return langCode as Language;
  }
  return 'fr';
}

export function LanguageProvider({ children, defaultLanguage }: LanguageProviderProps) {
  // Langue stockée, sinon defaultLanguage, sinon langue du navigateur
  const [language, setLanguageState] = useState<Language>(() =>
    getInitialLanguage(defaultLanguage || detectBrowserLanguage())
  );
  // Dictionnaire de la langue active (préchargé par main.tsx avant le premier rendu)
  const [dictionary, setDictionary] = useState<TranslationKeys | undefined>(() => getLoadedTranslations(language));
  const requestedLanguage = useRef(language);

  // Filet de sécurité si la langue initiale n'a pas été préchargée
  useEffect(() => {
    if (!dictionary) {
      loadTranslations(language).then(setDictionary);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Change de langue une fois son dictionnaire chargé (le précédent reste affiché d'ici là)
  const setLanguage = (lang: Language) => {
    requestedLanguage.current = lang;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // localStorage indisponible : la langue ne sera pas mémorisée
    }
    loadTranslations(lang).then((dict) => {
      if (requestedLanguage.current !== lang) return;
      setDictionary(dict);
      setLanguageState(lang);
    });
  };

  if (!dictionary) {
    return null;
  }

  const cardLanguage: Language = (CARD_LANGUAGES as readonly string[]).includes(language) ? language : 'en';

  const value: LanguageContextType = {
    language,
    cardLanguage,
    setLanguage,
    t: dictionary,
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
