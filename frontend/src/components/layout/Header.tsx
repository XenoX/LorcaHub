import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import type { Language } from '@/i18n/translations';

const languageFlags: Record<Language, string> = {
  fr: '🇫🇷',
  en: '🇬🇧',
  de: '🇩🇪',
  it: '🇮🇹'
};

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="bg-gray-800 border-b border-gray-700">
      <div className="container mx-auto px-0 py-4">
        <div className="flex items-center justify-between">
          {/* Logo / Titre */}
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/lorcahub_gold_logo.png"
              alt="LorcaHub Logo"
              className="w-10 h-10"
            />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-purple-600 bg-clip-text text-transparent">
              LorcaHub
            </h1>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-6">
            <Link
              to="/"
              className={`text-sm font-medium transition ${
                isActive('/')
                  ? 'text-amber-400'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.nav.home}
            </Link>
            <Link
              to="/cards"
              className={`text-sm font-medium transition ${
                isActive('/cards')
                  ? 'text-amber-400'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.nav.cards}
            </Link>
            <Link
              to="/decks"
              className={`text-sm font-medium transition ${
                isActive('/decks')
                  ? 'text-amber-400'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.nav.decks}
            </Link>
            <Link
              to="/collection"
              className={`text-sm font-medium transition ${
                isActive('/collection')
                  ? 'text-amber-400'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.nav.collection}
            </Link>
          </nav>

          {/* Sélecteur de langue + Authentification */}
          <div className="flex items-center gap-4">
            {/* Sélecteur de langue */}
            <div className="relative">
              <button
                onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition"
                aria-label="Changer de langue"
              >
                <span className="text-2xl">{languageFlags[language]}</span>
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Menu déroulant */}
              {showLanguageMenu && (
                <>
                  {/* Overlay pour fermer le menu */}
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowLanguageMenu(false)}
                  ></div>

                  {/* Menu */}
                  <div className="absolute right-0 mt-2 w-44 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-20">
                    {(['fr', 'en', 'de', 'it'] as Language[]).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          setShowLanguageMenu(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition ${
                          language === lang
                            ? 'bg-amber-600 text-white'
                            : 'text-gray-300 hover:bg-gray-700'
                        } ${lang === 'fr' ? 'rounded-t-lg' : ''} ${lang === 'it' ? 'rounded-b-lg' : ''}`}
                      >
                        <span className="text-xl">{languageFlags[lang]}</span>
                        <span>{t.languages[lang]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Menu utilisateur ou bouton de connexion */}
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.displayName}
                      className="w-8 h-8 rounded-full border-2 border-purple-500"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white">
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm font-medium text-white">{user.displayName}</span>
                  <svg
                    className="w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Menu déroulant */}
                {showUserMenu && (
                  <>
                    {/* Overlay pour fermer le menu */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowUserMenu(false)}
                    ></div>

                    {/* Menu */}
                    <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-20">
                      <Link
                        to="/profile"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 rounded-t-lg transition"
                      >
                        {t.nav.profile}
                      </Link>
                      <Link
                        to="/decks?tab=myDecks"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 transition"
                      >
                        {t.nav.myDecks}
                      </Link>

                      {/* Separator */}
                      <div className="border-t border-gray-700 my-1"></div>

                      {/* Logout */}
                      <button
                        onClick={() => {
                          logout();
                          setShowUserMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-gray-700 rounded-b-lg transition flex items-center gap-2"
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
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium rounded-lg transition-all transform hover:scale-105"
              >
                {t.nav.login}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
