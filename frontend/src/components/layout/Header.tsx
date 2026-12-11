import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Trophy, Globe, FolderOpen, UsersRound, Layers, TrendingUp, Library, Users, Printer, Dices, BarChart3, Calculator, Swords, PieChart, Heart, Star, ArrowLeftRight, Sparkles, Gamepad2, FileWarning, ListChecks } from 'lucide-react';
import { FlagFR, FlagGB, FlagDE, FlagIT, FlagES } from '../common/LanguageFlags';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useMobileMenu } from '@/contexts/MobileMenuContext';
import type { Language } from '@/i18n/translations';

const languageFlags: Record<Language, React.ComponentType<{ className?: string }>> = {
  fr: FlagFR,
  en: FlagGB,
  de: FlagDE,
  it: FlagIT,
  es: FlagES
};

// Native language names (always displayed in their own language)
const languageNativeNames: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
  it: 'Italiano',
  es: 'Español'
};

// Short codes for mobile
const languageShortCodes: Record<Language, string> = {
  fr: 'FR',
  en: 'EN',
  de: 'DE',
  it: 'IT',
  es: 'ES'
};

type DropdownType = 'cards' | 'decks' | 'esport' | 'tools' | 'language' | 'user' | null;

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { user, isAuthenticated, isModerator, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { isOpen: showMobileMenu, toggle: toggleMobileMenu, close: closeMobileMenu } = useMobileMenu();
  const [openDropdown, setOpenDropdown] = useState<DropdownType>(null);
  const [showMoreSection, setShowMoreSection] = useState(false);

  const isActive = (path: string) => location.pathname === path;
  const isActivePath = (path: string) => location.pathname.startsWith(path);

  const toggleDropdown = (dropdown: DropdownType) => {
    setOpenDropdown(openDropdown === dropdown ? null : dropdown);
  };

  const closeDropdown = () => {
    setOpenDropdown(null);
  };

  const handleMyDecksClick = () => {
    closeDropdown();
    if (isAuthenticated) {
      navigate('/decks?tab=myDecks');
    } else {
      navigate('/login');
    }
  };

  const handleMyListsClick = () => {
    closeDropdown();
    if (isAuthenticated) {
      navigate('/decks?tab=myDecks&kind=LIST');
    } else {
      navigate('/login');
    }
  };

  // Check if any route in a dropdown is active
  const isCardsDropdownActive = isActive('/cards') || isActive('/popular-cards') || isActivePath('/collection');
  const isDecksDropdownActive = isActivePath('/decks');
  const isEsportDropdownActive = isActivePath('/teams') || isActivePath('/tournaments') || isActivePath('/duel');
  const isToolsDropdownActive = isActivePath('/tools') || isActivePath('/game-modes') || isActive('/statistics') || isActive('/errata');
  const isCreatorsActive = isActivePath('/creators');

  return (
    <header className="relative bg-gray-900 border-b-2 border-amber-500/30 shadow-lg shadow-amber-500/5" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      {/* Ligne dorée brillante en bas avec spotlight */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/40 to-transparent"></div>
      <div className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden">
        <div
          className="absolute h-full w-24 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent opacity-50"
          style={{ animation: 'spotlight 12s ease-in-out infinite' }}
        ></div>
      </div>

      <div className="container mx-auto py-4">
        <div className="flex items-center justify-between">
          {/* Logo / Titre */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <img
                src="/lorcahub_gold_logo.png"
                alt="LorcaHub Logo"
                width={40}
                height={40}
                className="w-10 h-10 transition-transform duration-300 group-hover:scale-110"
              />
              {/* Glow effect on hover */}
              <div className="absolute inset-0 bg-amber-400/0 group-hover:bg-amber-400/20 rounded-full blur-xl transition-all duration-300"></div>
            </div>
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-sm">
              <span className="md:hidden lg:inline">LorcaHub</span>
              <span className="hidden md:inline lg:hidden">LH</span>
            </h1>
          </Link>

          {/* Navigation Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {/* Cartes Dropdown */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('cards')}
                className={`flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-lg transition-all duration-200 ${
                  isCardsDropdownActive
                    ? 'text-amber-300 bg-amber-500/10'
                    : 'text-gray-300 hover:text-amber-300 hover:bg-amber-500/5'
                }`}
              >
                {t.nav.cardsMenu}
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${openDropdown === 'cards' ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isCardsDropdownActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-400 rounded-full shadow-sm shadow-amber-400"></span>
                )}
              </button>
              {openDropdown === 'cards' && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeDropdown}></div>
                  <div className="absolute left-0 mt-2 w-56 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                    <Link
                      to="/cards"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/cards')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                      {t.nav.allCards}
                    </Link>
                    <Link
                      to="/popular-cards"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/popular-cards')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <TrendingUp className="w-4 h-4" />
                      {t.popularCards.title}
                    </Link>
                    <div className="border-t border-amber-500/10 my-1"></div>
                    <Link
                      to="/collection"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/collection') && !location.search.includes('tab=')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Library className="w-4 h-4" />
                      {t.nav.chapters}
                    </Link>
                    <Link
                      to="/collection?tab=wishlist"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        location.search.includes('tab=wishlist')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      {t.nav.wishlist}
                    </Link>
                    <Link
                      to="/collection?tab=trade"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        location.search.includes('tab=trade')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      {t.nav.trade}
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Decks Dropdown */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('decks')}
                className={`flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-lg transition-all duration-200 ${
                  isDecksDropdownActive
                    ? 'text-amber-300 bg-amber-500/10'
                    : 'text-gray-300 hover:text-amber-300 hover:bg-amber-500/5'
                }`}
              >
                {t.nav.decksMenu}
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${openDropdown === 'decks' ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isDecksDropdownActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-400 rounded-full shadow-sm shadow-amber-400"></span>
                )}
              </button>
              {openDropdown === 'decks' && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeDropdown}></div>
                  <div className="absolute left-0 mt-2 w-56 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                    <Link
                      to="/decks?tab=community"
                      onClick={closeDropdown}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                    >
                      <Globe className="w-4 h-4" />
                      {t.nav.communityDecks}
                    </Link>
                    <button
                      onClick={handleMyDecksClick}
                      className="w-full text-left flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                    >
                      <FolderOpen className="w-4 h-4" />
                      {t.nav.myDecks}
                    </button>
                    <button
                      onClick={handleMyListsClick}
                      className="w-full text-left flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                    >
                      <ListChecks className="w-4 h-4" />
                      {t.nav.myLists}
                    </button>
                    <Link
                      to="/decks?tab=teamDecks"
                      onClick={closeDropdown}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                    >
                      <UsersRound className="w-4 h-4" />
                      {t.decks.teamDecksTab}
                    </Link>
                    <Link
                      to="/decks?tab=following"
                      onClick={closeDropdown}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                    >
                      <Star className="w-4 h-4" />
                      {t.nav.followingDecks}
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Créateurs - Direct Link */}
            <Link
              to="/creators"
              className={`flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-lg transition-all duration-200 relative ${
                isCreatorsActive
                  ? 'text-amber-300 bg-amber-500/10'
                  : 'text-gray-300 hover:text-amber-300 hover:bg-amber-500/5'
              }`}
            >
              {t.nav.creators}
              {isCreatorsActive && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-400 rounded-full shadow-sm shadow-amber-400"></span>
              )}
            </Link>

            {/* E-Sport Dropdown */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('esport')}
                className={`flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-lg transition-all duration-200 ${
                  isEsportDropdownActive
                    ? 'text-amber-300 bg-amber-500/10'
                    : 'text-gray-300 hover:text-amber-300 hover:bg-amber-500/5'
                }`}
              >
                {t.nav.esportMenu}
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${openDropdown === 'esport' ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isEsportDropdownActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-400 rounded-full shadow-sm shadow-amber-400"></span>
                )}
              </button>
              {openDropdown === 'esport' && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeDropdown}></div>
                  <div className="absolute left-0 mt-2 w-56 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                    <Link
                      to="/teams"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActivePath('/teams')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      {t.nav.teams}
                    </Link>
                    <Link
                      to="/tournaments"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActivePath('/tournaments')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Trophy className="w-4 h-4" />
                      {t.nav.tournaments}
                    </Link>
                    <Link
                      to="/duel"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActivePath('/duel')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Swords className="w-4 h-4" />
                      {t.nav.duel || 'Duel'}
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Outils Dropdown */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('tools')}
                className={`flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-lg transition-all duration-200 ${
                  isToolsDropdownActive
                    ? 'text-amber-300 bg-amber-500/10'
                    : 'text-gray-300 hover:text-amber-300 hover:bg-amber-500/5'
                }`}
              >
                {t.nav.toolsMenu}
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${openDropdown === 'tools' ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isToolsDropdownActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-amber-400 rounded-full shadow-sm shadow-amber-400"></span>
                )}
              </button>
              {openDropdown === 'tools' && (
                <>
                  <div className="fixed inset-0 z-10" onClick={closeDropdown}></div>
                  <div className="absolute left-0 mt-2 w-56 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                    <Link
                      to="/statistics"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/statistics')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <PieChart className="w-4 h-4" />
                      {t.statistics.statistics}
                    </Link>
                    <Link
                      to="/errata"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/errata')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <FileWarning className="w-4 h-4" />
                      {t.nav.errata}
                    </Link>
                    <Link
                      to="/game-modes"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActivePath('/game-modes')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Gamepad2 className="w-4 h-4" />
                      {t.nav.gameModes}
                    </Link>
                    <Link
                      to="/tools/lore-counter"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/tools/lore-counter')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Calculator className="w-4 h-4" />
                      {t.nav.loreCounter}
                    </Link>
                    <Link
                      to="/tools/proxy"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/tools/proxy')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Printer className="w-4 h-4" />
                      {t.nav.proxy}
                    </Link>
                    <Link
                      to="/tools/simulator"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/tools/simulator')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <Dices className="w-4 h-4" />
                      {t.nav.simulator}
                    </Link>
                    <Link
                      to="/tools/tracker"
                      onClick={closeDropdown}
                      className={`flex items-center gap-2 px-4 py-3 text-sm transition-all duration-200 ${
                        isActive('/tools/tracker')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                      }`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      {t.nav.deckTracker}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Actions Desktop + Mobile */}
          <div className="flex items-center gap-3">
            {/* Sélecteur de langue */}
            <div className="relative hidden md:block">
              <button
                onClick={() => toggleDropdown('language')}
                className="flex items-center justify-center gap-2 px-3 h-[50px] rounded-lg bg-gray-800/50 border border-amber-500/20 hover:border-amber-500/40 hover:bg-gray-800 transition-all duration-200"
                aria-label="Changer de langue"
              >
                {(() => { const Flag = languageFlags[language]; return <Flag className="w-7 h-5 rounded-sm" />; })()}
                <svg
                  className={`w-4 h-4 text-amber-400/60 transition-transform duration-200 ${openDropdown === 'language' ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Menu déroulant */}
              {openDropdown === 'language' && (
                <>
                  {/* Overlay pour fermer le menu */}
                  <div
                    className="fixed inset-0 z-10"
                    onClick={closeDropdown}
                  ></div>

                  {/* Menu */}
                  <div className="absolute right-0 mt-2 w-44 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                    {(['fr', 'en', 'de', 'it', 'es'] as Language[]).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          closeDropdown();
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-all duration-200 ${
                          language === lang
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        {(() => { const Flag = languageFlags[lang]; return <Flag className="w-6 h-4 rounded-sm" />; })()}
                        <span>{languageNativeNames[lang]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Menu utilisateur ou bouton de connexion (Desktop) */}
            {isAuthenticated && user ? (
              <div className="relative hidden md:block">
                <button
                  onClick={() => toggleDropdown('user')}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/50 border border-amber-500/20 hover:border-amber-500/40 hover:bg-gray-800 transition-all duration-200"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.displayName || '?'}
                      className="w-8 h-8 rounded-full border-2 border-amber-500/50"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                      {(user.displayName || '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="hidden lg:inline text-sm font-medium text-gray-200">{user.displayName || '?'}</span>
                  <svg
                    className={`w-4 h-4 text-amber-400/60 transition-transform duration-200 ${openDropdown === 'user' ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Menu déroulant */}
                {openDropdown === 'user' && (
                  <>
                    {/* Overlay pour fermer le menu */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={closeDropdown}
                    ></div>

                    {/* Menu */}
                    <div className="absolute right-0 mt-2 w-48 bg-gray-900 rounded-lg shadow-xl border border-amber-500/20 z-20 overflow-hidden">
                      <Link
                        to="/profile"
                        onClick={closeDropdown}
                        className="block px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                      >
                        {t.nav.profile}
                      </Link>
                      <Link
                        to="/tournaments?tab=mine"
                        onClick={closeDropdown}
                        className="block px-4 py-3 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                      >
                        {t.nav.myTournaments || 'My Tournaments'}
                      </Link>

                      {/* Admin link - only for moderators/admins */}
                      {isModerator && (
                        <Link
                          to="/admin"
                          onClick={closeDropdown}
                          className="block px-4 py-3 text-sm text-purple-400 hover:bg-purple-500/10 transition-all duration-200 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                          {t.admin.adminPanel}
                        </Link>
                      )}

                      {/* Separator */}
                      <div className="border-t border-amber-500/10 my-1"></div>

                      {/* Logout */}
                      <button
                        onClick={() => {
                          logout();
                          closeDropdown();
                        }}
                        className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-all duration-200 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        {t.nav.logout}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-900 font-semibold rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg shadow-amber-500/20"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                {t.nav.login}
              </Link>
            )}

            {/* Bouton Hamburger (Mobile) */}
            <button
              onClick={toggleMobileMenu}
              className="md:hidden p-2 rounded-lg bg-gray-800/50 border border-amber-500/20 hover:border-amber-500/40 transition-all duration-200"
              aria-label="Menu"
            >
              {showMobileMenu ? (
                <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Menu Mobile */}
        {showMobileMenu && (
          <>
            {/* Overlay */}
            <div
              className="fixed inset-0 bg-black/60 z-50 md:hidden"
              onClick={() => closeMobileMenu()}
            ></div>

            {/* Panneau Mobile */}
            <div className="fixed top-[73px] right-0 bottom-0 w-72 bg-gradient-to-b from-gray-900 to-gray-800 shadow-xl z-[60] md:hidden overflow-y-auto border-l border-amber-500/20">
              <div className="flex flex-col p-4">
                {/* Login Button (top) - Only for non-authenticated users */}
                {!isAuthenticated && (
                  <div className="mb-4">
                    <Link
                      to="/login"
                      onClick={() => closeMobileMenu()}
                      className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-900 font-semibold rounded-lg transition-all duration-200 shadow-lg shadow-amber-500/20"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                      </svg>
                      {t.nav.login}
                    </Link>
                  </div>
                )}

                {/* User Info (top) - Only for authenticated users */}
                {isAuthenticated && user && (
                  <div className="mb-4 pb-4 border-b border-amber-500/10">
                    <Link
                      to="/profile"
                      onClick={() => closeMobileMenu()}
                      className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-amber-500/10 transition-all duration-200"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.displayName || '?'}
                          className="w-10 h-10 rounded-full border-2 border-amber-500/50"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                          {(user.displayName || '?').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-200 truncate">{user.displayName || '?'}</p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                    </Link>
                  </div>
                )}

                {/* Navigation Links - Simplified */}
                <nav className="flex flex-col gap-3 mb-4">
                  {/* Cartes Section */}
                  <div>
                    <p className="text-xs text-amber-400/60 uppercase mb-2 px-2 font-medium">{t.nav.cardsMenu}</p>
                    <div className="flex flex-col gap-1">
                      <Link
                        to="/cards"
                        onClick={() => closeMobileMenu()}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          isActive('/cards')
                            ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                        {t.nav.allCards}
                      </Link>
                      <Link
                        to="/popular-cards"
                        onClick={() => closeMobileMenu()}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          isActive('/popular-cards')
                            ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        <TrendingUp className="w-4 h-4" />
                        {t.popularCards.title}
                      </Link>
                      <Link
                        to="/collection"
                        onClick={() => closeMobileMenu()}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          isActive('/collection') && !location.search.includes('tab=')
                            ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        <Library className="w-4 h-4" />
                        {t.nav.chapters}
                      </Link>
                      <Link
                        to="/collection?tab=wishlist"
                        onClick={() => closeMobileMenu()}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          location.search.includes('tab=wishlist')
                            ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        <Heart className="w-4 h-4" />
                        {t.nav.wishlist}
                      </Link>
                      <Link
                        to="/collection?tab=trade"
                        onClick={() => closeMobileMenu()}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          location.search.includes('tab=trade')
                            ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                            : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                        }`}
                      >
                        <ArrowLeftRight className="w-4 h-4" />
                        {t.nav.trade}
                      </Link>
                    </div>
                  </div>

                  {/* Decks Section */}
                  <div>
                    <p className="text-xs text-amber-400/60 uppercase mb-2 px-2 font-medium">{t.nav.decksMenu}</p>
                    <div className="flex flex-col gap-1">
                      <Link
                        to="/decks?tab=community"
                        onClick={() => closeMobileMenu()}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                      >
                        <Globe className="w-4 h-4" />
                        {t.nav.communityDecks}
                      </Link>
                      <button
                        onClick={() => {
                          closeMobileMenu();
                          handleMyDecksClick();
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200 text-left"
                      >
                        <FolderOpen className="w-4 h-4" />
                        {t.nav.myDecks}
                      </button>
                      <button
                        onClick={() => {
                          closeMobileMenu();
                          handleMyListsClick();
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200 text-left"
                      >
                        <ListChecks className="w-4 h-4" />
                        {t.nav.myLists}
                      </button>
                      <Link
                        to="/decks?tab=teamDecks"
                        onClick={() => closeMobileMenu()}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                      >
                        <UsersRound className="w-4 h-4" />
                        {t.decks.teamDecksTab}
                      </Link>
                      <Link
                        to="/decks?tab=following"
                        onClick={() => closeMobileMenu()}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all duration-200"
                      >
                        <Heart className="w-4 h-4" />
                        {t.nav.followingDecks}
                      </Link>
                    </div>
                  </div>

                  {/* Separator */}
                  <div className="border-t border-amber-500/10 my-1"></div>

                  {/* Créateurs - Direct Link */}
                  <Link
                    to="/creators"
                    onClick={() => closeMobileMenu()}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      isCreatorsActive
                        ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                        : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                    }`}
                  >
                    <Sparkles size={16} />
                    {t.nav.creators}
                  </Link>

                  {/* Tournois - Direct Link */}
                  <Link
                    to="/tournaments"
                    onClick={() => closeMobileMenu()}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      isActivePath('/tournaments')
                        ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                        : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                    }`}
                  >
                    <Trophy size={16} />
                    {t.nav.tournaments}
                  </Link>

                  {/* Teams - Direct Link */}
                  <Link
                    to="/teams"
                    onClick={() => closeMobileMenu()}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      isActivePath('/teams')
                        ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                        : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {t.nav.teams}
                  </Link>

                  {/* Plus Section - Collapsible */}
                  <div>
                    <button
                      onClick={() => setShowMoreSection(!showMoreSection)}
                      className="flex items-center justify-between w-full px-4 py-2.5 text-sm font-medium text-gray-400 hover:text-amber-300 transition-all duration-200"
                    >
                      <span>{t.nav.more || 'Plus'}</span>
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${showMoreSection ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {showMoreSection && (
                      <div className="flex flex-col gap-1 mt-1 pl-2">
                        <Link
                          to="/statistics"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/statistics')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <PieChart className="w-4 h-4" />
                          {t.statistics.statistics}
                        </Link>
                        <Link
                          to="/errata"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/errata')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <FileWarning className="w-4 h-4" />
                          {t.nav.errata}
                        </Link>
                        <Link
                          to="/game-modes"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActivePath('/game-modes')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <Gamepad2 className="w-4 h-4" />
                          {t.nav.gameModes}
                        </Link>
                        <Link
                          to="/tools/lore-counter"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/tools/lore-counter')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <Calculator className="w-4 h-4" />
                          {t.nav.loreCounter}
                        </Link>
                        <Link
                          to="/duel"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActivePath('/duel')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <Swords className="w-4 h-4" />
                          {t.nav.duel || 'Duel'}
                        </Link>
                        <Link
                          to="/tools/proxy"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/tools/proxy')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <Printer className="w-4 h-4" />
                          {t.nav.proxy}
                        </Link>
                        <Link
                          to="/tools/simulator"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/tools/simulator')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <Dices className="w-4 h-4" />
                          {t.nav.simulator}
                        </Link>
                        <Link
                          to="/tools/tracker"
                          onClick={() => closeMobileMenu()}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                            isActive('/tools/tracker')
                              ? 'bg-amber-500/20 text-amber-300 border-l-2 border-amber-400'
                              : 'text-gray-300 hover:bg-amber-500/10 hover:text-amber-300'
                          }`}
                        >
                          <BarChart3 className="w-4 h-4" />
                          {t.nav.deckTracker}
                        </Link>
                      </div>
                    )}
                  </div>
                </nav>

                {/* Language Selector */}
                <div className="mb-4">
                  <div className="grid grid-cols-5 gap-1">
                    {(['fr', 'en', 'de', 'it', 'es'] as Language[]).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          closeMobileMenu();
                        }}
                        className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs transition-all duration-200 ${
                          language === lang
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-gray-800/50 text-gray-300 border border-amber-500/10 hover:border-amber-500/30 hover:text-amber-300'
                        }`}
                      >
                        {(() => { const Flag = languageFlags[lang]; return <Flag className="w-5 h-3.5 rounded-sm" />; })()}
                        <span>{languageShortCodes[lang]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* User Actions - Only for authenticated users */}
                {isAuthenticated && user && (
                  <div className="pt-3">
                    <div className="flex flex-col gap-1">
                      <Link
                        to="/tournaments?tab=mine"
                        onClick={() => closeMobileMenu()}
                        className="px-4 py-2.5 text-sm text-gray-300 hover:bg-amber-500/10 hover:text-amber-300 rounded-lg transition-all duration-200"
                      >
                        {t.nav.myTournaments || 'My Tournaments'}
                      </Link>

                      {/* Admin link - only for moderators/admins */}
                      {isModerator && (
                        <Link
                          to="/admin"
                          onClick={() => closeMobileMenu()}
                          className="px-4 py-2.5 text-sm text-purple-400 hover:bg-purple-500/10 rounded-lg transition-all duration-200 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                          {t.admin.adminPanel}
                        </Link>
                      )}

                      <button
                        onClick={() => {
                          logout();
                          closeMobileMenu();
                        }}
                        className="px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-all duration-200 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        {t.nav.logout}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
