import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { ProtectedRoute } from './ProtectedRoute';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';

// Mock useAuth
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider defaultLanguage="en">
        <Routes>
          <Route path="/protected" element={component} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>
  );
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children when user is authenticated', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { id: '1', displayName: 'Test User' },
      token: 'fake-token',
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects to login when user is not authenticated', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: false,
      user: null,
      token: null,
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('shows loading state while checking authentication', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('shows loading spinner with correct styling', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    });

    const { container } = renderWithRouter(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    );

    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveClass('text-purple-500');
  });

  it('renders loading text in French when language is French', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    });

    render(
      <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="fr">
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Chargement...')).toBeInTheDocument();
  });

  it('renders loading text in German when language is German', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    });

    render(
      <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="de">
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Laden...')).toBeInTheDocument();
  });

  it('renders loading text in Italian when language is Italian', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    });

    render(
      <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="it">
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Caricamento...')).toBeInTheDocument();
  });

  it('handles multiple protected children', () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { id: '1', displayName: 'Test User' },
      token: 'fake-token',
    });

    renderWithRouter(
      <ProtectedRoute>
        <div>Protected Content 1</div>
        <div>Protected Content 2</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Protected Content 1')).toBeInTheDocument();
    expect(screen.getByText('Protected Content 2')).toBeInTheDocument();
  });

  it('transitions from loading to authenticated state', async () => {
    let authState: {
      isAuthenticated: boolean;
      loading: boolean;
      user: { id: string; displayName: string } | null;
      token: string | null;
    } = {
      isAuthenticated: false,
      loading: true,
      user: null,
      token: null,
    };

    // Mock useAuth to return current state
    (useAuth as any).mockImplementation(() => authState);

    const { rerender } = render(
      <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="en">
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();

    // Update auth state to authenticated
    authState.isAuthenticated = true;
    authState.loading = false;
    authState.user = { id: '1', displayName: 'Test User' };
    authState.token = 'fake-token';

    rerender(
      <MemoryRouter initialEntries={['/protected']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="en">
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument();
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
  });
});
