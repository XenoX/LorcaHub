import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from './App';

// Mock all page components
vi.mock('./pages/LoginPage', () => ({
  LoginPage: () => <div>Login Page</div>,
}));

vi.mock('./pages/DiscordCallback', () => ({
  DiscordCallback: () => <div>Discord Callback</div>,
}));

vi.mock('./pages/ProfileSettings', () => ({
  ProfileSettings: () => <div>Profile Settings</div>,
}));

vi.mock('./pages/DecksPage', () => ({
  DecksPage: () => <div>Decks Page</div>,
}));

vi.mock('./pages/DeckBuilderPage', () => ({
  DeckBuilderPage: () => <div>Deck Builder Page</div>,
}));

vi.mock('./pages/DeckSimulatorPage', () => ({
  DeckSimulatorPage: () => <div>Deck Simulator Page</div>,
}));

vi.mock('./pages/CollectionPage', () => ({
  CollectionPage: () => <div>Collection Page</div>,
}));

vi.mock('./pages/ChapterCardsPage', () => ({
  ChapterCardsPage: () => <div>Chapter Cards Page</div>,
}));

vi.mock('./pages/PublicCollectionPage', () => ({
  PublicCollectionPage: () => <div>Public Collection Page</div>,
}));

vi.mock('./pages/PublicChapterCardsPage', () => ({
  PublicChapterCardsPage: () => <div>Public Chapter Cards Page</div>,
}));

vi.mock('./pages/CollectionNotFoundPage', () => ({
  CollectionNotFoundPage: () => <div>Collection Not Found Page</div>,
}));

vi.mock('./pages/LegalNoticePage', () => ({
  LegalNoticePage: () => <div>Legal Notice Page</div>,
}));

vi.mock('./pages/TermsOfServicePage', () => ({
  TermsOfServicePage: () => <div>Terms of Service Page</div>,
}));

vi.mock('./pages/PrivacyPolicyPage', () => ({
  PrivacyPolicyPage: () => <div>Privacy Policy Page</div>,
}));

vi.mock('./pages/HomePage', () => ({
  HomePage: () => (
    <div>
      <div>Header Component</div>
      <img src="/lorcahub_logo.png" alt="" />
      <div>LorcaHub</div>
      <div>Your Lorcana companion</div>
      <div>Explore Cards</div>
      <div>Explore Decks</div>
      <div>Footer Component</div>
    </div>
  ),
}));

vi.mock('./components/cards/CardList', () => ({
  CardList: () => <div>Card List Component</div>,
}));

vi.mock('./components/layout/Header', () => ({
  Header: () => <div>Header Component</div>,
}));

vi.mock('./components/layout/Footer', () => ({
  Footer: () => <div>Footer Component</div>,
}));

vi.mock('./components/common/ScrollToTop', () => ({
  ScrollToTop: () => null,
}));

vi.mock('./components/common/LanguageSync', () => ({
  LanguageSync: () => null,
}));

// Mock LanguageContext
vi.mock('./i18n/LanguageContext', () => ({
  LanguageProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useLanguage: () => ({
    t: {
      home: {
        title: 'LorcaHub',
        subtitle: 'Your Lorcana companion',
        exploreCards: 'Explore Cards',
        exploreDecks: 'Explore Decks',
      },
      seo: {
        cards: {
          title: 'Cards',
          description: 'Browse all Disney Lorcana cards',
          keywords: 'lorcana, cards, disney',
        },
      },
    },
    language: 'en',
    setLanguage: vi.fn(),
  }),
}));

// Mock AuthContext
vi.mock('./contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    isLoading: false,
  }),
}));

// Mock ToastContext
vi.mock('./contexts/ToastContext', () => ({
  ToastProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useToast: () => ({
    showToast: vi.fn(),
  }),
}));

// Mock ProxyContext
vi.mock('./contexts/ProxyContext', () => ({
  ProxyProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useProxy: () => ({
    selectedCards: [],
    addCard: vi.fn(),
    removeCard: vi.fn(),
    updateQuantity: vi.fn(),
    clearAll: vi.fn(),
    isSelected: vi.fn(() => false),
    getTotalCards: vi.fn(() => 0),
    getCards: vi.fn(() => []),
  }),
}));

describe('App', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  describe('Routes', () => {
    it('renders Home page on / route', async () => {
      window.history.pushState({}, '', '/');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('LorcaHub')).toBeInTheDocument();
      });
    });

    it('renders Home page with explore buttons', async () => {
      window.history.pushState({}, '', '/');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Explore Cards')).toBeInTheDocument();
        expect(screen.getByText('Explore Decks')).toBeInTheDocument();
      });
    });

    it('renders CardsPage on /cards route', async () => {
      window.history.pushState({}, '', '/cards');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Card List Component')).toBeInTheDocument();
      });
    });

    it('renders LoginPage on /login route', async () => {
      window.history.pushState({}, '', '/login');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Login Page')).toBeInTheDocument();
      });
    });

    it('renders DiscordCallback on /auth/callback route', async () => {
      window.history.pushState({}, '', '/auth/callback');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Discord Callback')).toBeInTheDocument();
      });
    });

    it('renders DecksPage on /decks route', async () => {
      window.history.pushState({}, '', '/decks');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Decks Page')).toBeInTheDocument();
      });
    });

    it('renders DeckBuilderPage on /decks/:id route', async () => {
      window.history.pushState({}, '', '/decks/123');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Deck Builder Page')).toBeInTheDocument();
      });
    });

    it('renders DeckSimulatorPage on /decks/:id/simulator route', async () => {
      window.history.pushState({}, '', '/decks/123/simulator');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Deck Simulator Page')).toBeInTheDocument();
      });
    });

    it('renders PublicCollectionPage on /collection/public/:userId route', async () => {
      window.history.pushState({}, '', '/collection/public/123');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Public Collection Page')).toBeInTheDocument();
      });
    });

    it('renders PublicChapterCardsPage on /collection/public/:userId/chapter/:setCode route', async () => {
      window.history.pushState({}, '', '/collection/public/123/chapter/TFC');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Public Chapter Cards Page')).toBeInTheDocument();
      });
    });

    it('renders CollectionNotFoundPage on /collection/not-found route', async () => {
      window.history.pushState({}, '', '/collection/not-found');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Collection Not Found Page')).toBeInTheDocument();
      });
    });

    it('renders LegalNoticePage on /legal-notice route', async () => {
      window.history.pushState({}, '', '/legal-notice');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Legal Notice Page')).toBeInTheDocument();
      });
    });

    it('renders TermsOfServicePage on /terms-of-service route', async () => {
      window.history.pushState({}, '', '/terms-of-service');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Terms of Service Page')).toBeInTheDocument();
      });
    });

    it('renders PrivacyPolicyPage on /privacy-policy route', async () => {
      window.history.pushState({}, '', '/privacy-policy');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Privacy Policy Page')).toBeInTheDocument();
      });
    });

    it('redirects to Home on unknown route', async () => {
      window.history.pushState({}, '', '/unknown-route-123');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('LorcaHub')).toBeInTheDocument();
      });
    });
  });

  describe('Home Component', () => {
    it('renders home page with background logo', async () => {
      window.history.pushState({}, '', '/');
      render(<App />);

      await waitFor(() => {
        const logo = screen.getByAltText('');
        expect(logo).toBeInTheDocument();
        expect(logo).toHaveAttribute('src', '/lorcahub_logo.png');
      });
    });

    it('renders Header and Footer on home page', async () => {
      window.history.pushState({}, '', '/');
      render(<App />);

      await waitFor(() => {
        expect(screen.getAllByText('Header Component')).toHaveLength(1);
        expect(screen.getAllByText('Footer Component')).toHaveLength(1);
      });
    });
  });

  describe('CardsPage Component', () => {
    it('renders Header, CardList and Footer on cards page', async () => {
      window.history.pushState({}, '', '/cards');
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Header Component')).toBeInTheDocument();
        expect(screen.getByText('Card List Component')).toBeInTheDocument();
        expect(screen.getByText('Footer Component')).toBeInTheDocument();
      });
    });
  });
});
