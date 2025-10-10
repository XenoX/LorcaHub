import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';

// Mock window.location
const mockLocation = {
  href: '',
};

Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true,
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

const renderWithProviders = (component: React.ReactElement, initialRoute = '/login') => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider defaultLanguage="en">
        <AuthProvider>{component}</AuthProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
};

describe('LoginPage', () => {
  beforeEach(() => {
    localStorageMock.clear();
    mockLocation.href = '';
    vi.clearAllMocks();
  });

  it('renders login page with title and subtitle', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByText('Login to LorcaHub')).toBeInTheDocument();
    expect(screen.getByText('Log in to access your decks and play online')).toBeInTheDocument();
  });

  it('renders Discord login button', () => {
    renderWithProviders(<LoginPage />);

    const discordButton = screen.getByRole('button', { name: /login with discord/i });
    expect(discordButton).toBeInTheDocument();
  });

  it('renders email/password coming soon message', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByText(/Email\/password authentication will be available soon/i)).toBeInTheDocument();
  });

  it('renders security notice', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByText(/By logging in, you accept our terms of service/i)).toBeInTheDocument();
  });

  it('redirects to Discord OAuth URL when clicking Discord button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    const discordButton = screen.getByRole('button', { name: /login with discord/i });
    await user.click(discordButton);

    expect(mockLocation.href).toContain('/api/auth/discord');
  });

  it('displays error message when error parameter is present', () => {
    renderWithProviders(<LoginPage />, '/login?error=authentication_failed');

    expect(screen.getByText('Authentication failed. Please try again')).toBeInTheDocument();
  });

  it('displays correct error message for missing_parameters', () => {
    renderWithProviders(<LoginPage />, '/login?error=missing_parameters');

    expect(screen.getByText('Missing parameters during Discord authentication')).toBeInTheDocument();
  });

  it('displays correct error message for invalid_state', () => {
    renderWithProviders(<LoginPage />, '/login?error=invalid_state');

    expect(screen.getByText('Security error: invalid state')).toBeInTheDocument();
  });

  it('displays correct error message for missing_token', () => {
    renderWithProviders(<LoginPage />, '/login?error=missing_token');

    expect(screen.getByText('Missing token')).toBeInTheDocument();
  });

  it('displays generic error message for unknown error', () => {
    renderWithProviders(<LoginPage />, '/login?error=unknown_error');

    expect(screen.getByText('An error occurred')).toBeInTheDocument();
  });

  it('renders in French when language is set to French', () => {
    render(
      <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="fr">
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Connexion à LorcaHub')).toBeInTheDocument();
    expect(screen.getByText('Connectez-vous pour accéder à vos decks et jouer en ligne')).toBeInTheDocument();
  });

  it('renders in German when language is set to German', () => {
    render(
      <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="de">
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Anmelden bei LorcaHub')).toBeInTheDocument();
  });

  it('renders in Italian when language is set to Italian', () => {
    render(
      <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="it">
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Accedi a LorcaHub')).toBeInTheDocument();
  });
});
