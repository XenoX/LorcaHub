import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { LanguageProvider, useLanguage } from './LanguageContext';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('LanguageContext', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('should use default language when no preference is stored', () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="fr">{children}</LanguageProvider>
      ),
    });

    expect(result.current.language).toBe('fr');
  });

  it('should load language from localStorage on initialization', () => {
    localStorageMock.setItem('preferredLanguage', 'de');

    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    expect(result.current.language).toBe('de');
  });

  it('should save language to localStorage when changed', () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    act(() => {
      result.current.setLanguage('fr');
    });

    expect(result.current.language).toBe('fr');
    expect(localStorageMock.getItem('preferredLanguage')).toBe('fr');
  });

  it('should handle all supported languages', () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    const languages = ['en', 'fr', 'de', 'it'] as const;

    for (const lang of languages) {
      act(() => {
        result.current.setLanguage(lang);
      });

      expect(result.current.language).toBe(lang);
      expect(localStorageMock.getItem('preferredLanguage')).toBe(lang);
      expect(result.current.t).toBeDefined();
    }
  });

  it('should provide correct translations for each language', () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    // English
    expect(result.current.t.nav.home).toBe('Home');

    // French
    act(() => {
      result.current.setLanguage('fr');
    });
    expect(result.current.t.nav.home).toBe('Accueil');

    // German
    act(() => {
      result.current.setLanguage('de');
    });
    expect(result.current.t.nav.home).toBe('Startseite');

    // Italian
    act(() => {
      result.current.setLanguage('it');
    });
    expect(result.current.t.nav.home).toBe('Home');
  });

  it('should ignore invalid language codes in localStorage', () => {
    localStorageMock.setItem('preferredLanguage', 'es'); // Invalid language

    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    // Should use default language instead
    expect(result.current.language).toBe('en');
  });

  it('should persist language across multiple renders', () => {
    const { result, rerender } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    act(() => {
      result.current.setLanguage('fr');
    });

    expect(result.current.language).toBe('fr');

    // Rerender
    rerender();

    expect(result.current.language).toBe('fr');
  });

  it('should update translations when language changes', () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
      ),
    });

    const initialTranslations = result.current.t;

    act(() => {
      result.current.setLanguage('fr');
    });

    const newTranslations = result.current.t;

    // Translations should be different objects
    expect(newTranslations).not.toBe(initialTranslations);
    expect(newTranslations.nav.home).not.toBe(initialTranslations.nav.home);
  });
});
