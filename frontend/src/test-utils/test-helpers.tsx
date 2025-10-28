import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { AuthProvider } from '@/contexts/AuthContext';
import type { ReactElement } from 'react';

/**
 * Render with common providers (Router + Language)
 */
export const renderWithProviders = (
  ui: ReactElement,
  options: {
    language?: 'fr' | 'en' | 'de' | 'it';
    initialRoute?: string;
  } = {}
) => {
  const { language = 'fr', initialRoute = '/' } = options;

  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <LanguageProvider defaultLanguage={language}>
        {ui}
      </LanguageProvider>
    </MemoryRouter>
  );
};

/**
 * Render with all providers including Auth
 */
export const renderWithAuth = (
  ui: ReactElement,
  options: {
    language?: 'fr' | 'en' | 'de' | 'it';
    initialRoute?: string;
  } = {}
) => {
  const { language = 'fr', initialRoute = '/' } = options;

  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <LanguageProvider defaultLanguage={language}>
          {ui}
        </LanguageProvider>
      </AuthProvider>
    </MemoryRouter>
  );
};
