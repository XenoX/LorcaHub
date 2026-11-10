import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ImageLightbox } from '../components/common/ImageLightbox';
import { ErrataEntry } from '../components/cards/ErrataEntry';
import { ColorIcon } from '../components/cards/ColorIcon';
import { RarityIcon } from '../components/cards/RarityIcon';
import { errataService } from '../services/errataService';
import { setService, type Set } from '../services/setService';
import { useLanguage, useTranslation } from '../i18n/LanguageContext';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { CardType, CardRarity, LORCANA_COLORS } from '../types/card.types';
import { ERRATA_TEXT_TYPES, type Errata, type ErrataFilters, type ErrataTextType } from '../types/errata.types';
import { FileWarning, Filter, RotateCcw, AlertTriangle } from 'lucide-react';

const CARD_LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

const DEFAULT_LIMIT = 20;

export function ErrataPage() {
  const { cardLanguage } = useLanguage();
  const t = useTranslation();
  const isMobile = useIsMobileDevice();

  const [language, setLanguage] = useState<string>(cardLanguage);
  const [colors, setColors] = useState<string[]>([]);
  const [rarities, setRarities] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [setCode, setSetCode] = useState<string>('');
  const [textTypes, setTextTypes] = useState<ErrataTextType[]>([]);
  const [isOfficial, setIsOfficial] = useState<boolean | undefined>(undefined);
  const [gameplayImpact, setGameplayImpact] = useState<boolean | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [allErrata, setAllErrata] = useState<Errata[]>([]);
  const [sets, setSets] = useState<Set[]>([]);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; alt: string } | null>(null);

  const lastLoadedOffsetRef = useRef<number>(-1);

  useEffect(() => {
    setSetCode('');
    setSets([]);
    setLanguage(cardLanguage);
  }, [cardLanguage]);

  useEffect(() => {
    setSets([]);
    setLoadSetsFor(language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const setLoadSetsFor = (lang: string) => {
    setService
      .getAllSets(lang)
      .then(setSets)
      .catch((error) => console.error('Error loading sets:', error));
  };

  const filters: ErrataFilters = {
    language,
    colors: colors.length > 0 ? colors : undefined,
    rarities: rarities.length > 0 ? (rarities as ErrataFilters['rarities']) : undefined,
    types: types.length > 0 ? types : undefined,
    setCodes: setCode ? [setCode] : undefined,
    textTypes: textTypes.length > 0 ? textTypes : undefined,
    isOfficial,
    gameplayImpact,
    sortOrder,
    limit: DEFAULT_LIMIT,
    offset,
  };

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['errata-search', filters],
    queryFn: () => errataService.searchErrata(filters),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (isFetching) return;
    if (!data) return;

    const isAppending = data.offset > 0 && data.offset !== lastLoadedOffsetRef.current;

    if (isAppending) {
      setAllErrata((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const newEntries = data.errata.filter((e) => !existingIds.has(e.id));
        return [...prev, ...newEntries];
      });
    } else {
      setAllErrata(data.errata);
    }

    if (data.errata.length > 0) {
      lastLoadedOffsetRef.current = data.offset;
    }
  }, [data, isFetching]);

  const resetPagination = () => {
    lastLoadedOffsetRef.current = -1;
    setOffset(0);
    setAllErrata([]);
  };

  const toggleValue = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
    resetPagination();
  };

  const toggleTextType = (value: ErrataTextType) => {
    setTextTypes((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
    resetPagination();
  };

  const countActiveFilters = (): number => {
    let count = 0;
    if (colors.length > 0) count++;
    if (rarities.length > 0) count++;
    if (types.length > 0) count++;
    if (setCode) count++;
    if (textTypes.length > 0) count++;
    if (isOfficial !== undefined) count++;
    if (gameplayImpact !== undefined) count++;
    return count;
  };

  const handleResetFilters = () => {
    setColors([]);
    setRarities([]);
    setTypes([]);
    setSetCode('');
    setTextTypes([]);
    setIsOfficial(undefined);
    setGameplayImpact(undefined);
    resetPagination();
  };

  const handleLoadMore = () => {
    if (data && data.offset + data.limit < data.total) {
      setOffset(data.offset + data.limit);
    }
  };

  const getTextTypeLabel = (textType: ErrataTextType): string => t.errata.textType[textType];

  const getRarityLabel = (rarity: string): string => (t.rarity as Record<string, string>)[rarity] || rarity;
  const getTypeLabel = (type: string): string => (t.cardType as Record<string, string>)[type] || type;

  return (
    <>
      <SEO title={t.errata.pageTitle} description={t.errata.pageSubtitle} path="/errata" keywords={['errata', 'lorcana', 'corrections']} />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className={`flex-1 container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-2 mb-2">
              <FileWarning className="text-amber-400" size={32} />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                {t.errata.pageTitle}
              </span>
            </h1>
            <p className="text-gray-400 mb-6">{t.errata.pageSubtitle}</p>

            {/* Language selector + filter/sort controls */}
            <div className="flex flex-wrap gap-2 items-center mb-4">
              <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-700">
                {CARD_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      setLanguage(lang);
                      resetPagination();
                    }}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium uppercase transition-all ${
                      language === lang ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <div className="relative">
                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`flex items-center justify-center h-10 px-3 rounded-lg text-sm font-medium transition-all ${
                    isFilterOpen || countActiveFilters() > 0
                      ? 'bg-gray-800 border border-purple-500/50 text-white'
                      : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                </button>
                {countActiveFilters() > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                    {countActiveFilters()}
                  </span>
                )}
              </div>

              {countActiveFilters() > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="flex items-center justify-center h-10 px-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                  title={t.filters?.reset || 'Reset'}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as 'asc' | 'desc');
                  resetPagination();
                }}
                className="h-10 px-3 bg-gray-800 text-white text-sm rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 transition cursor-pointer"
              >
                <option value="desc">{t.errata.filters.sortNewest}</option>
                <option value="asc">{t.errata.filters.sortOldest}</option>
              </select>
            </div>

            {isFilterOpen && (
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4 space-y-4">
                {/* Colors */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.filters?.colors || 'Couleurs'}</label>
                  <div className="flex flex-wrap gap-2">
                    {LORCANA_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => toggleValue(colors, color, setColors)}
                        className={`p-2 rounded-lg transition-all ${
                          colors.includes(color) ? 'bg-purple-600/30 ring-2 ring-purple-500' : 'bg-gray-700/50 hover:bg-gray-700'
                        }`}
                        title={color}
                      >
                        <ColorIcon color={color} size="sm" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rarities */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.filters?.rarities || 'Raretés'}</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(CardRarity).map((rarity) => (
                      <button
                        key={rarity}
                        onClick={() => toggleValue(rarities, rarity, setRarities)}
                        className={`p-2 rounded-lg transition-all ${
                          rarities.includes(rarity) ? 'bg-purple-600/30 ring-2 ring-purple-500' : 'bg-gray-700/50 hover:bg-gray-700'
                        }`}
                        title={getRarityLabel(rarity)}
                      >
                        <RarityIcon rarity={rarity} size="sm" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Types */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.filters?.types || 'Types'}</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(CardType).map((type) => (
                      <button
                        key={type}
                        onClick={() => toggleValue(types, type, setTypes)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          types.includes(type) ? 'bg-purple-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                        }`}
                      >
                        {getTypeLabel(type)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Set */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.set}</label>
                  <select
                    value={setCode}
                    onChange={(e) => {
                      setSetCode(e.target.value);
                      resetPagination();
                    }}
                    className="w-full h-10 px-3 bg-gray-700 text-white text-sm rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition cursor-pointer"
                  >
                    <option value="">{t.admin.cards.allSets}</option>
                    {sets.map((set) => (
                      <option key={set.setCode} value={set.setCode}>
                        {set.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Text type */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.errata.filters.textType}</label>
                  <div className="flex flex-wrap gap-2">
                    {ERRATA_TEXT_TYPES.map((textType) => (
                      <button
                        key={textType}
                        onClick={() => toggleTextType(textType)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          textTypes.includes(textType) ? 'bg-purple-600 text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                        }`}
                      >
                        {getTextTypeLabel(textType)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Official / community */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">{t.errata.filters.official}</label>
                    <div className="flex bg-gray-700/50 rounded-lg p-1">
                      {[
                        { value: undefined, label: t.errata.filters.all },
                        { value: true, label: t.errata.official },
                        { value: false, label: t.errata.community },
                      ].map((option) => (
                        <button
                          key={String(option.value)}
                          onClick={() => {
                            setIsOfficial(option.value);
                            resetPagination();
                          }}
                          className={`flex-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${
                            isOfficial === option.value ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gameplay impact */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">{t.errata.filters.gameplayImpact}</label>
                    <div className="flex bg-gray-700/50 rounded-lg p-1">
                      {[
                        { value: undefined, label: t.errata.filters.all },
                        { value: true, label: t.admin.errata.yes },
                        { value: false, label: t.admin.errata.no },
                      ].map((option) => (
                        <button
                          key={String(option.value)}
                          onClick={() => {
                            setGameplayImpact(option.value);
                            resetPagination();
                          }}
                          className={`flex-1 px-2 py-1.5 rounded-md text-sm font-medium transition-all ${
                            gameplayImpact === option.value ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Results */}
          {isLoading && allErrata.length === 0 ? (
            <div className="text-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
              <p className="text-red-400 text-lg">{t.errata.errorLoading}</p>
            </div>
          ) : allErrata.length > 0 ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
                {allErrata.map((entry) => (
                  <div key={entry.id} className="flex h-full bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                    {entry.cards.length > 0 && (
                      <div className="flex flex-shrink-0 self-start gap-2 p-2">
                        {entry.cards.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setZoomedImage({ url: c.imageUrl, alt: c.fullName })}
                            className="block w-28 sm:w-36 aspect-[5/7] rounded-lg overflow-hidden cursor-zoom-in"
                            title={c.fullName}
                          >
                            <img src={c.imageUrl} alt={c.fullName} className="w-full h-full object-cover" loading="lazy" />
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 p-4 space-y-2">
                      {entry.cards.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          {entry.cards.map((c) => (
                            <Link
                              key={c.id}
                              to={`/cards/${c.id}`}
                              className="font-bold text-white hover:text-purple-400 transition-colors"
                            >
                              {c.fullName}
                            </Link>
                          ))}
                        </div>
                      )}
                      <ErrataEntry errata={entry} />
                    </div>
                  </div>
                ))}
              </div>

              {zoomedImage && (
                <ImageLightbox
                  imageUrl={zoomedImage.url}
                  alt={zoomedImage.alt}
                  onClose={() => setZoomedImage(null)}
                />
              )}
            </>
          ) : (
            <div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
              <AlertTriangle size={48} className="mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 text-lg">{t.errata.emptyState}</p>
            </div>
          )}

          {allErrata.length > 0 && data && data.offset + data.limit < data.total && (
            <div className="text-center mt-6">
              <button
                onClick={handleLoadMore}
                disabled={isFetching}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
              >
                {isFetching ? '⏳' : `✨ ${t.cardList.loadMore}`}
              </button>
            </div>
          )}
        </main>

        <Footer />
        {isMobile && <div className="h-16" />}
      </div>
    </>
  );
}
