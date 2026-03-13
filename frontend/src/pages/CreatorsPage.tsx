import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X, Plus, RotateCcw, ArrowUpDown, ChevronDown, Filter } from 'lucide-react';
import { creatorService } from '../services/creatorService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { CreatorCard } from '../components/creators/CreatorCard';
import { CreatorFormModal } from '../components/creators/CreatorFormModal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { BottomSheet } from '../components/collection/BottomSheet';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';

const LANGUAGE_FLAGS: Record<string, string> = {
  fr: '🇫🇷', en: '🇬🇧', de: '🇩🇪', it: '🇮🇹', es: '🇪🇸', pt: '🇵🇹',
  ja: '🇯🇵', ko: '🇰🇷', zh: '🇨🇳', ru: '🇷🇺', pl: '🇵🇱', nl: '🇳🇱',
  sv: '🇸🇪', ar: '🇸🇦',
};

const FILTER_LANGUAGES = ['fr', 'en', 'de', 'it', 'es', 'pt', 'ja', 'ko', 'zh', 'ru', 'pl', 'nl', 'sv', 'ar'];

export function CreatorsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const isMobile = useIsMobileDevice();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<'createdAt' | 'followers'>('followers');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch creators
  const {
    data: creatorsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['creators', searchQuery, selectedLanguages, sortOption],
    queryFn: () =>
      creatorService.getCreators({
        query: searchQuery || undefined,
        languages: selectedLanguages.length > 0 ? selectedLanguages : undefined,
        sortBy: sortOption,
        sortOrder: 'desc',
        limit: 50,
      }),
  });

  // Check if user already has a creator profile
  const { data: myProfile } = useQuery({
    queryKey: ['myCreatorProfile'],
    queryFn: () => creatorService.getMyCreatorProfile(),
    enabled: !!user,
    retry: false,
  });

  const canBecomeCreator = user && !myProfile;

  const hasActiveFilters = searchQuery || selectedLanguages.length > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedLanguages([]);
  };

  const toggleLanguageFilter = (lang: string) => {
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  return (
    <>
      <SEO
        title={t.seo.creators?.title || t.creators.title}
        description={t.seo.creators?.description || ''}
        path="/creators"
        keywords={t.seo.creators?.keywords || []}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className={`flex-1 container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                {t.creators.title}
              </h1>
              {isMobile && canBecomeCreator && (
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="p-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg transition-all shadow-lg"
                  aria-label={t.creators.becomeCreator}
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>
            <p className="text-gray-400 text-sm mb-6">{t.creators.subtitle}</p>

            {/* Search and Filters - Desktop */}
            {!isMobile && (
              <div className="flex flex-col gap-3 mb-6">
                <div className="flex gap-2 items-center">
                  {/* Search input */}
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder={t.creators.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-10 pl-10 pr-10 bg-gray-800 text-white text-sm rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Filter button */}
                  <div className="relative">
                    <button
                      onClick={() => setIsFilterOpen(!isFilterOpen)}
                      className={`flex items-center justify-center h-10 px-3 rounded-lg text-sm font-medium transition-all ${
                        isFilterOpen || selectedLanguages.length > 0
                          ? 'bg-gray-800 border border-purple-500/50 text-white'
                          : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                      }`}
                    >
                      <Filter className="w-4 h-4" />
                    </button>
                    {selectedLanguages.length > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                        {selectedLanguages.length}
                      </span>
                    )}
                  </div>

                  {/* Reset */}
                  {hasActiveFilters && (
                    <button
                      onClick={resetFilters}
                      className="flex items-center justify-center h-10 px-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                      title={t.filters?.reset || 'Reset'}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  {/* Sort */}
                  <div className="relative" ref={sortDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowSortDropdown(!showSortDropdown)}
                      className={`flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium transition-all ${
                        showSortDropdown
                          ? 'bg-gray-800 border border-purple-500/50 text-white'
                          : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                      }`}
                    >
                      <ArrowUpDown className="w-4 h-4" />
                      <ChevronDown className={`w-4 h-4 transition-transform ${showSortDropdown ? 'rotate-180' : ''}`} />
                    </button>

                    {showSortDropdown && (
                      <div className="absolute right-0 top-full mt-2 w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                        {[
                          { value: 'createdAt' as const, label: t.creators.sortByRecent },
                          { value: 'followers' as const, label: t.creators.sortByFollowers },
                        ].map((option, index, arr) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSortOption(option.value);
                              setShowSortDropdown(false);
                            }}
                            className={`
                              w-full px-4 py-2.5 text-left text-sm transition-colors
                              ${index === 0 ? 'rounded-t-lg' : ''}
                              ${index === arr.length - 1 ? 'rounded-b-lg' : ''}
                              ${sortOption === option.value
                                ? 'bg-purple-600/20 text-purple-400'
                                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                              }
                            `}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Become Creator / Edit Profile */}
                  {canBecomeCreator && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="flex items-center justify-center gap-2 h-10 px-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-medium transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden md:inline">{t.creators.becomeCreator}</span>
                    </button>
                  )}
                  {myProfile && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="flex items-center justify-center gap-2 h-10 px-3 bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white rounded-lg text-sm font-medium transition-all"
                    >
                      {t.creators.editProfile}
                    </button>
                  )}
                </div>

                {/* Language filters */}
                {isFilterOpen && (
                  <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      {t.creators.languages}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {FILTER_LANGUAGES.map(lang => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => toggleLanguageFilter(lang)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition ${
                            selectedLanguages.includes(lang)
                              ? 'bg-purple-600/30 border border-purple-500/50 text-purple-300'
                              : 'bg-gray-700 border border-gray-600 text-gray-400 hover:border-gray-500'
                          }`}
                        >
                          <span>{LANGUAGE_FLAGS[lang]}</span>
                          <span>{t.creators.languageLabels[lang as keyof typeof t.creators.languageLabels] || lang}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Creators Grid */}
          {isLoading ? (
            <div className="text-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
              <p className="text-red-400 text-lg">Error loading creators</p>
            </div>
          ) : creatorsData && creatorsData.creators.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {creatorsData.creators.map(creator => (
                <CreatorCard key={creator.id} creator={creator} />
              ))}
            </div>
          ) : (
            <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
              <div className="max-w-md mx-auto">
                <p className="text-xl text-gray-300 mb-4">{t.creators.noCreators}</p>
                {canBecomeCreator && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.creators.becomeCreator}
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        <Footer />

        {isMobile && <div className="h-16" />}
      </div>

      {/* Mobile Filter Bar */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.creators.searchPlaceholder}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            )}

            <button
              onClick={() => setIsFilterOpen(true)}
              className="relative px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-white hover:border-gray-600 transition"
            >
              <Filter className="w-5 h-5" />
              {selectedLanguages.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                  {selectedLanguages.length}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Filter BottomSheet */}
      {isMobile && (
        <BottomSheet
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          title={t.creators.languages}
          contentClassName="pb-24"
        >
          <div className="p-4">
            <div className="flex flex-wrap gap-2">
              {FILTER_LANGUAGES.map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleLanguageFilter(lang)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition ${
                    selectedLanguages.includes(lang)
                      ? 'bg-purple-600/30 border border-purple-500/50 text-purple-300'
                      : 'bg-gray-700 border border-gray-600 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <span>{LANGUAGE_FLAGS[lang]}</span>
                  <span>{t.creators.languageLabels[lang as keyof typeof t.creators.languageLabels] || lang}</span>
                </button>
              ))}
            </div>
          </div>
        </BottomSheet>
      )}

      {/* Create/Edit Modal */}
      {isCreateModalOpen && (
        <CreatorFormModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          existingProfile={myProfile}
        />
      )}
    </>
  );
}
