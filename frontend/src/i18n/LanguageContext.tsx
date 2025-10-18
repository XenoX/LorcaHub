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

export function LanguageProvider({ children, defaultLanguage = 'fr' }: LanguageProviderProps) {
  // Charger la langue depuis localStorage ou utiliser la langue par défaut
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = localStorage.getItem('preferredLanguage');
    if (stored && ['en', 'fr', 'de', 'it'].includes(stored)) {
      return stored as Language;
    }
    return defaultLanguage;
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

export type { TranslationKeys };
