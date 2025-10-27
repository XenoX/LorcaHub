import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { LanguageSync } from './LanguageSync';
import { useAuth } from '../../contexts/AuthContext';
import { LanguageProvider, useLanguage } from '../../i18n/LanguageContext';

// Mock useAuth
vi.mock('../../contexts/AuthContext', async () => {
  const actual = await vi.importActual('../../contexts/AuthContext');
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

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

describe('LanguageSync', () => {
  const mockUpdateLanguage = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
    // Masquer les console.error pendant les tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not sync language when user is not authenticated', () => {
    mockUpdateLanguage.mockResolvedValue(undefined);

    (useAuth as any).mockReturnValue({
      user: null,
      isAuthenticated: false,
      updateLanguage: mockUpdateLanguage,
    });

    render(
      <LanguageProvider defaultLanguage="en">
        <LanguageSync />
      </LanguageProvider>
    );

    expect(mockUpdateLanguage).not.toHaveBeenCalled();
  });

  it('should initialize language from user preferences on login', async () => {
    const mockUser = {
      id: '1',
      username: 'testuser',
      email: 'test@example.com',
      discordId: null,
      discordUsername: null,
      avatar: null,
      preferredLanguage: 'de',
      displayName: 'testuser',
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    // Mock updateLanguage to return a resolved promise
    mockUpdateLanguage.mockResolvedValue(undefined);

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      updateLanguage: mockUpdateLanguage,
    });

    // Simulate language context starting with different language
    localStorageMock.setItem('preferredLanguage', 'en');

    render(
      <LanguageProvider defaultLanguage="en">
        <LanguageSync />
      </LanguageProvider>
    );

    // Should change language to match user preference
    await waitFor(() => {
      expect(localStorageMock.getItem('preferredLanguage')).toBe('de');
    });
  });

  it('should sync language change to backend when authenticated', async () => {
    const mockUser = {
      id: '1',
      username: 'testuser',
      email: 'test@example.com',
      discordId: null,
      discordUsername: null,
      avatar: null,
      preferredLanguage: 'en',
      displayName: 'testuser',
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    mockUpdateLanguage.mockResolvedValue(undefined);

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      updateLanguage: mockUpdateLanguage,
    });

    // Start with French in localStorage
    localStorageMock.setItem('preferredLanguage', 'fr');

    const TestComponent = () => {
      const { setLanguage } = useLanguage();

      // Change language after mount
      React.useEffect(() => {
        setTimeout(() => setLanguage('fr'), 100);
      }, []);

      return <LanguageSync />;
    };

    render(
      <LanguageProvider defaultLanguage="en">
        <TestComponent />
      </LanguageProvider>
    );

    // Should call updateLanguage with new language
    await waitFor(() => {
      expect(mockUpdateLanguage).toHaveBeenCalledWith('fr');
    }, { timeout: 2000 });
  });

  it('should handle language sync errors gracefully', async () => {
    const mockUser = {
      id: '1',
      username: 'testuser',
      email: 'test@example.com',
      discordId: null,
      discordUsername: null,
      avatar: null,
      preferredLanguage: 'en',
      displayName: 'testuser',
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    // Create a fresh mock that returns a rejected promise
    const mockUpdateLanguageReject = vi.fn().mockRejectedValue(new Error('Network error'));

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      updateLanguage: mockUpdateLanguageReject,
    });

    localStorageMock.setItem('preferredLanguage', 'fr');

    const TestComponent = () => {
      const { setLanguage } = useLanguage();

      React.useEffect(() => {
        setTimeout(() => setLanguage('fr'), 100);
      }, []);

      return <LanguageSync />;
    };

    // Should not throw error despite failed sync
    expect(() => {
      render(
        <LanguageProvider defaultLanguage="en">
          <TestComponent />
        </LanguageProvider>
      );
    }).not.toThrow();

    // Language should still be updated locally
    await waitFor(() => {
      expect(localStorageMock.getItem('preferredLanguage')).toBe('fr');
    });
  });

  it('should not render any visible content', () => {
    mockUpdateLanguage.mockResolvedValue(undefined);

    (useAuth as any).mockReturnValue({
      user: null,
      isAuthenticated: false,
      updateLanguage: mockUpdateLanguage,
    });

    const { container } = render(
      <LanguageProvider defaultLanguage="en">
        <LanguageSync />
      </LanguageProvider>
    );

    expect(container.firstChild).toBeNull();
  });
});
