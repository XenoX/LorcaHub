import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { DiscordCallback } from './DiscordCallback';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import axios from 'axios';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

// Mock useAuth
vi.mock('../contexts/AuthContext', async () => {
  const actual = await vi.importActual('../contexts/AuthContext');
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockUser = {
  id: '1',
  username: 'testuser',
  email: 'test@example.com',
  discordId: 'discord123',
  discordUsername: 'discordUser',
  avatar: 'https://example.com/avatar.png',
  preferredLanguage: 'en',
  displayName: 'testuser',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const renderWithProviders = (initialRoute: string) => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider defaultLanguage="en">
        <Routes>
          <Route path="/auth/callback" element={<DiscordCallback />} />
          <Route path="/" element={<div>Home Page</div>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>
  );
};

describe('DiscordCallback', () => {
  const mockLogin = vi.fn();
  const mockLogout = vi.fn();
  const mockUpdateUsername = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
    // Masquer les console.error pendant les tests
    vi.spyOn(console, 'error').mockImplementation(() => {});

    (useAuth as any).mockReturnValue({
      user: null,
      token: null,
      loading: false,
      login: mockLogin,
      logout: mockLogout,
      updateUsername: mockUpdateUsername,
      isAuthenticated: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays loading state initially', () => {
    mockLogin.mockImplementation(() => new Promise(() => {})); // Never resolves

    renderWithProviders('/auth/callback?token=valid-token');

    expect(screen.getByText('Connecting...')).toBeInTheDocument();
    expect(screen.getByText('We are finalizing your authentication')).toBeInTheDocument();
  });

  it('calls login with token from URL and redirects on success', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    renderWithProviders('/auth/callback?token=valid-token');

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('valid-token');
      expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
    });
  });

  it('displays error and redirects when token is missing', async () => {
    renderWithProviders('/auth/callback');

    await waitFor(() => {
      expect(screen.getByText('Missing token')).toBeInTheDocument();
      expect(screen.getByText('Redirecting to login page...')).toBeInTheDocument();
    });

    await waitFor(
      () => {
        expect(mockNavigate).toHaveBeenCalledWith('/login?error=missing_token');
      },
      { timeout: 3000 }
    );
  });

  it('displays error and redirects when login fails', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Authentication failed'));

    renderWithProviders('/auth/callback?token=invalid-token');

    await waitFor(() => {
      expect(screen.getByText('Authentication failed. Please try again')).toBeInTheDocument();
      expect(screen.getByText('Redirecting to login page...')).toBeInTheDocument();
    });

    await waitFor(
      () => {
        expect(mockNavigate).toHaveBeenCalledWith('/login?error=authentication_failed');
      },
      { timeout: 3000 }
    );
  });

  it('renders in French when language is set to French', async () => {
    mockLogin.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(
      <MemoryRouter initialEntries={['/auth/callback?token=valid-token']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="fr">
          <Routes>
            <Route path="/auth/callback" element={<DiscordCallback />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Connexion en cours...')).toBeInTheDocument();
    expect(screen.getByText('Nous finalisons votre authentification')).toBeInTheDocument();
  });

  it('renders error in French when token is missing', async () => {
    render(
      <MemoryRouter initialEntries={['/auth/callback']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="fr">
          <Routes>
            <Route path="/auth/callback" element={<DiscordCallback />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Token manquant')).toBeInTheDocument();
      expect(screen.getByText('Redirection vers la page de connexion...')).toBeInTheDocument();
    });
  });

  it('shows loading spinner with correct styling', () => {
    mockLogin.mockImplementation(() => new Promise(() => {}));

    const { container } = renderWithProviders('/auth/callback?token=valid-token');

    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveClass('text-purple-500');
  });

  it('shows error icon with correct styling when error occurs', async () => {
    const { container } = renderWithProviders('/auth/callback');

    await waitFor(() => {
      const errorIcon = container.querySelector('.text-red-500');
      expect(errorIcon).toBeInTheDocument();
    });
  });
});
