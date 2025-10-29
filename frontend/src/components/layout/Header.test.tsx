import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from './Header';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

// Mock useAuth
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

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

const renderWithProviders = (language = 'en') => {
  return render(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider defaultLanguage={language as any}>
        <Header />
      </LanguageProvider>
    </BrowserRouter>
  );
};

describe('Header - Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Not Authenticated', () => {
    beforeEach(() => {
      (useAuth as any).mockReturnValue({
        user: null,
        isAuthenticated: false,
        loading: false,
        token: null,
      });
    });

    it('renders login button when not authenticated', () => {
      renderWithProviders();

      const loginButton = screen.getByRole('link', { name: /login/i });
      expect(loginButton).toBeInTheDocument();
      expect(loginButton).toHaveAttribute('href', '/login');
    });

    it('does not render user menu when not authenticated', () => {
      renderWithProviders();

      expect(screen.queryByAltText(/testuser/)).not.toBeInTheDocument();
      expect(screen.queryByText('My profile')).not.toBeInTheDocument();
    });

    it('renders login button in French', () => {
      renderWithProviders('fr');

      const loginButton = screen.getByRole('link', { name: /connexion/i });
      expect(loginButton).toBeInTheDocument();
    });

    it('renders login button in German', () => {
      renderWithProviders('de');

      const loginButton = screen.getByRole('link', { name: /anmelden/i });
      expect(loginButton).toBeInTheDocument();
    });

    it('renders login button in Italian', () => {
      renderWithProviders('it');

      const loginButton = screen.getByRole('link', { name: /accedi/i });
      expect(loginButton).toBeInTheDocument();
    });
  });

  describe('Authenticated', () => {
    beforeEach(() => {
      (useAuth as any).mockReturnValue({
        user: mockUser,
        isAuthenticated: true,
        loading: false,
        token: 'fake-token',
      });
    });

    it('renders user avatar when authenticated', () => {
      renderWithProviders();

      const avatar = screen.getByAltText('testuser');
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.png');
    });

    it('renders user display name when authenticated', () => {
      renderWithProviders();

      expect(screen.getByText('testuser')).toBeInTheDocument();
    });

    it('renders user initials when no avatar', () => {
      (useAuth as any).mockReturnValue({
        user: { ...mockUser, avatar: null },
        isAuthenticated: true,
        loading: false,
        token: 'fake-token',
      });

      const { container } = renderWithProviders();

      const initialsDiv = container.querySelector('.bg-gradient-to-r.from-purple-500.to-pink-500');
      expect(initialsDiv).toBeInTheDocument();
      expect(initialsDiv?.textContent).toBe('T'); // First letter of 'testuser'
    });

    it('does not render login button when authenticated', () => {
      renderWithProviders();

      expect(screen.queryByRole('link', { name: /login/i })).not.toBeInTheDocument();
    });

    it('opens user menu when clicking on user button', async () => {
      const user = userEvent.setup();
      renderWithProviders();

      // Initially menu should not be visible
      expect(screen.queryByText('My profile')).not.toBeInTheDocument();

      // Click on user button
      const userButton = screen.getByText('testuser').closest('button');
      expect(userButton).toBeInTheDocument();
      await user.click(userButton!);

      // Menu should be visible
      await waitFor(() => {
        expect(screen.getByText('My profile')).toBeInTheDocument();
        expect(screen.getByText('My decks')).toBeInTheDocument();
      });
    });

    it('closes user menu when clicking outside', async () => {
      const user = userEvent.setup();
      const { container } = renderWithProviders();

      // Open menu
      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        expect(screen.getByText('My profile')).toBeInTheDocument();
      });

      // Click overlay
      const overlay = container.querySelector('.fixed.inset-0');
      expect(overlay).toBeInTheDocument();
      await user.click(overlay!);

      // Menu should be closed
      await waitFor(() => {
        expect(screen.queryByText('My profile')).not.toBeInTheDocument();
      });
    });

    it('closes user menu when clicking on a menu item', async () => {
      const user = userEvent.setup();
      renderWithProviders();

      // Open menu
      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        expect(screen.getByText('My profile')).toBeInTheDocument();
      });

      // Click on profile link
      const profileLink = screen.getByText('My profile');
      await user.click(profileLink);

      // Menu should be closed
      await waitFor(() => {
        expect(screen.queryByText('My profile')).not.toBeInTheDocument();
      });
    });

    it('renders user menu in French', async () => {
      const user = userEvent.setup();
      renderWithProviders('fr');

      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        expect(screen.getByText('Mon profil')).toBeInTheDocument();
        expect(screen.getByText('Mes decks')).toBeInTheDocument();
      });
    });

    it('renders user menu in German', async () => {
      const user = userEvent.setup();
      renderWithProviders('de');

      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        expect(screen.getByText('Mein Profil')).toBeInTheDocument();
        expect(screen.getByText('Meine Decks')).toBeInTheDocument();
      });
    });

    it('renders user menu in Italian', async () => {
      const user = userEvent.setup();
      renderWithProviders('it');

      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        expect(screen.getByText('Il mio profilo')).toBeInTheDocument();
        expect(screen.getByText('I miei mazzi')).toBeInTheDocument();
      });
    });

    it('has correct links in user menu', async () => {
      const user = userEvent.setup();
      renderWithProviders();

      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        const profileLink = screen.getByText('My profile').closest('a');
        const decksLink = screen.getByText('My decks').closest('a');

        expect(profileLink).toHaveAttribute('href', '/profile');
        expect(decksLink).toHaveAttribute('href', '/decks?tab=myDecks');
      });
    });

    it('toggles menu on multiple clicks', async () => {
      const user = userEvent.setup();
      renderWithProviders();

      const userButton = screen.getByText('testuser').closest('button');

      // Open menu
      await user.click(userButton!);
      await waitFor(() => {
        expect(screen.getByText('My profile')).toBeInTheDocument();
      });

      // Close menu
      await user.click(userButton!);
      await waitFor(() => {
        expect(screen.queryByText('My profile')).not.toBeInTheDocument();
      });

      // Open menu again
      await user.click(userButton!);
      await waitFor(() => {
        expect(screen.getByText('My profile')).toBeInTheDocument();
      });
    });

    it('displays dropdown arrow icon', () => {
      const { container } = renderWithProviders();

      const arrowIcon = container.querySelector('path[d="M19 9l-7 7-7-7"]');
      expect(arrowIcon).toBeInTheDocument();
    });

    it('user button has correct styling', () => {
      renderWithProviders();

      const userButton = screen.getByText('testuser').closest('button');
      expect(userButton).toHaveClass('bg-gray-700');
      expect(userButton).toHaveClass('hover:bg-gray-600');
    });

    it('menu has correct z-index for overlay', async () => {
      const user = userEvent.setup();
      const { container } = renderWithProviders();

      const userButton = screen.getByText('testuser').closest('button');
      await user.click(userButton!);

      await waitFor(() => {
        const overlay = container.querySelector('.fixed.inset-0.z-10');
        const menu = container.querySelector('.absolute.right-0.z-20');

        expect(overlay).toBeInTheDocument();
        expect(menu).toBeInTheDocument();
      });
    });
  });

  describe('Navigation Links', () => {
    beforeEach(() => {
      (useAuth as any).mockReturnValue({
        user: null,
        isAuthenticated: false,
        loading: false,
        token: null,
      });
    });

    it('renders all navigation links', () => {
      renderWithProviders();

      expect(screen.getByText('Cards')).toBeInTheDocument();
      expect(screen.getByText('Decks')).toBeInTheDocument();
      expect(screen.getByText('Collection')).toBeInTheDocument();
      expect(screen.getByText('Teams')).toBeInTheDocument();
    });

    it('navigation links have correct hrefs', () => {
      renderWithProviders();

      const cardsLink = screen.getByText('Cards').closest('a');
      const decksLink = screen.getByText('Decks').closest('a');
      const collectionLink = screen.getByText('Collection').closest('a');
      const teamsLink = screen.getByText('Teams').closest('a');

      expect(cardsLink).toHaveAttribute('href', '/cards');
      expect(decksLink).toHaveAttribute('href', '/decks');
      expect(collectionLink).toHaveAttribute('href', '/collection');
      expect(teamsLink).toHaveAttribute('href', '/teams');
    });
  });
});
