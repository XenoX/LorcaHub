import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { setService } from '../services/setService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTranslation } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { TournamentFormat, TournamentPlayType, TournamentStatus } from '../types/tournament.types';
import { Calendar, MapPin, Users, Trophy, Wifi, Store, Printer, X, Sparkles, Circle, BookOpen, Plus } from 'lucide-react';
import { formatTournamentDate } from '../utils/dateUtils';
import { slugify } from '../utils/slugUtils';
import { getDefaultTournamentBanner } from '../utils/tournamentImages';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { BottomSheet } from '../components/collection/BottomSheet';
import { MobileTournamentFilterBar } from '../components/tournaments/MobileTournamentFilterBar';
import { TournamentFiltersContent } from '../components/tournaments/TournamentFiltersContent';

export function TournamentsPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = useTranslation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState<TournamentFormat | ''>('');
  const [playTypeFilter, setPlayTypeFilter] = useState<TournamentPlayType | ''>('');
  const [proxiesFilter, setProxiesFilter] = useState<'' | 'true' | 'false'>('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const isMobile = useIsMobileDevice();

  const countActiveFilters = (): number => {
    let count = 0;
    if (locationFilter) count++;
    if (formatFilter) count++;
    if (playTypeFilter) count++;
    if (proxiesFilter) count++;
    return count;
  };

  const handleResetFilters = () => {
    setLocationFilter('');
    setFormatFilter('');
    setPlayTypeFilter('');
    setProxiesFilter('');
  };

  // Fetch tournaments
  const {
    data: tournamentsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['tournaments', searchQuery, locationFilter, formatFilter, playTypeFilter, proxiesFilter],
    queryFn: () =>
      tournamentService.getTournaments({
        query: searchQuery,
        location: locationFilter || undefined,
        format: formatFilter || undefined,
        playType: playTypeFilter || undefined,
        proxiesAllowed: proxiesFilter === '' ? undefined : proxiesFilter === 'true',
        limit: 50,
      }),
  });

  // Fetch sets for default tournament banners
  const { data: sets = [] } = useQuery({
    queryKey: ['sets'],
    queryFn: () => setService.getAllSets(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  // Sort tournaments: DRAFT first, then active (PUBLISHED/ONGOING), COMPLETED last
  const sortedTournaments = useMemo(() => {
    if (!tournamentsData?.tournaments) return [];

    return [...tournamentsData.tournaments].sort((a, b) => {
      // Priority order: DRAFT (0), ONGOING (1), PUBLISHED (2), CANCELLED (3), COMPLETED (4)
      const getPriority = (status: TournamentStatus) => {
        switch (status) {
          case TournamentStatus.DRAFT: return 0;
          case TournamentStatus.ONGOING: return 1;
          case TournamentStatus.PUBLISHED: return 2;
          case TournamentStatus.CANCELLED: return 3;
          case TournamentStatus.COMPLETED: return 4;
          default: return 5;
        }
      };

      const priorityA = getPriority(a.status);
      const priorityB = getPriority(b.status);

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      // Within same priority, sort by startDate
      // For COMPLETED: most recent first (descending)
      // For others: upcoming first (ascending)
      if (a.status === TournamentStatus.COMPLETED) {
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
      }
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });
  }, [tournamentsData]);

  const handleTournamentClick = (tournament: any) => {
    navigate(`/tournaments/${tournament.id}/${slugify(tournament.name)}`);
  };

  const handleCreateTournament = () => {
    navigate('/tournaments/new');
  };

  const getTournamentImage = (tournament: any) => {
    if (tournament.imageUrl) {
      // Handle local uploads by prepending API URL
      if (tournament.imageUrl.startsWith('/uploads/')) {
        return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${tournament.imageUrl}`;
      }
      return tournament.imageUrl;
    }
    // Use default banner based on tournament start date and current set
    return getDefaultTournamentBanner(tournament.startDate, sets);
  };

  const getStatusBadge = (status: TournamentStatus) => {
    const badges = {
      [TournamentStatus.DRAFT]: 'bg-gray-600 text-gray-200',
      [TournamentStatus.PUBLISHED]: 'bg-green-600 text-white',
      [TournamentStatus.ONGOING]: 'bg-blue-600 text-white',
      [TournamentStatus.COMPLETED]: 'bg-purple-600 text-white',
      [TournamentStatus.CANCELLED]: 'bg-red-600 text-white',
    };
    return badges[status] || 'bg-gray-600';
  };

  const getStatusLabel = (status: TournamentStatus) => {
    const labels = {
      [TournamentStatus.DRAFT]: t.tournaments.statuses.draft,
      [TournamentStatus.PUBLISHED]: t.tournaments.statuses.published,
      [TournamentStatus.ONGOING]: t.tournaments.statuses.ongoing,
      [TournamentStatus.COMPLETED]: t.tournaments.statuses.completed,
      [TournamentStatus.CANCELLED]: t.tournaments.statuses.cancelled,
    };
    return labels[status] || status;
  };

  return (
    <>
      <SEO
        title={t.tournaments.list.title}
        description={t.tournaments.list.description}
        path="/tournaments"
        keywords={['tournaments', 'tournois', 'competition', 'lorcana']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className={`flex-1 container mx-auto px-4 md:px-0 py-8 ${isMobile ? 'pb-24' : ''}`}>
          {/* Header */}
          <div className="mb-8">
            {/* Title row with Create button on desktop */}
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-2">
                <Trophy className="text-amber-400" size={32} />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                  {t.tournaments.list.title}
                </span>
              </h1>
              {/* Create Tournament Button - Desktop only */}
              {!isMobile && user && (
                <button
                  onClick={handleCreateTournament}
                  className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg whitespace-nowrap flex items-center gap-2"
                >
                  <Plus size={18} />
                  <span className="hidden lg:inline">{t.tournaments.list.createTournament?.replace('+ ', '') || 'Créer un tournoi'}</span>
                  <span className="lg:hidden">{t.tournaments.list.createTournamentShort || 'Créer'}</span>
                </button>
              )}
            </div>

            {/* Organizer Guide Link - Desktop only */}
            {!isMobile && (
              <a
                onClick={() => navigate('/tournaments/guide')}
                className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors mb-4"
              >
                <BookOpen size={16} />
                <span className="text-sm underline underline-offset-2">{t.tournaments.list.organizerGuide || 'Guide Organisateur'}</span>
              </a>
            )}

            {/* Search and Filters Card - Desktop only */}
            {!isMobile && (
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
                <div className="flex flex-col gap-4">
                  {/* Search Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder={t.tournaments.list.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-4 pr-10 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                          aria-label={t.tournaments.list.clearSearch}
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        placeholder={t.tournaments.list.locationPlaceholder}
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        className="w-full pl-10 pr-10 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                      />
                      {locationFilter && (
                        <button
                          onClick={() => setLocationFilter('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                          aria-label={t.tournaments.list.clearLocation}
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <select
                      value={formatFilter}
                      onChange={(e) => setFormatFilter(e.target.value as TournamentFormat | '')}
                      className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                    >
                      <option value="">{t.tournaments.list.allFormats}</option>
                      <option value={TournamentFormat.CORE}>CORE</option>
                      <option value={TournamentFormat.INFINITY}>INFINITY</option>
                    </select>

                    <select
                      value={playTypeFilter}
                      onChange={(e) => setPlayTypeFilter(e.target.value as TournamentPlayType | '')}
                      className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                    >
                      <option value="">{t.tournaments.list.allTypes}</option>
                      <option value={TournamentPlayType.PHYSICAL}>{t.tournaments.list.physical}</option>
                      <option value={TournamentPlayType.REMOTE}>{t.tournaments.list.remote}</option>
                    </select>

                    <select
                      value={proxiesFilter}
                      onChange={(e) => setProxiesFilter(e.target.value as '' | 'true' | 'false')}
                      className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                    >
                      <option value="">{t.tournaments.list.proxiesAll}</option>
                      <option value="true">{t.tournaments.list.proxiesAllowed}</option>
                      <option value="false">{t.tournaments.list.proxiesForbidden}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile action buttons */}
            {isMobile && (
              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => navigate('/tournaments/guide')}
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
                >
                  <BookOpen size={18} />
                  {t.tournaments.list.organizerGuideShort || 'Guide'}
                </button>
                {user && (
                  <button
                    onClick={handleCreateTournament}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <Plus size={18} />
                    {t.tournaments.list.createTournamentShort || 'Créer'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Tournaments Grid */}
          {isLoading ? (
            <div className="text-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
              <p className="text-red-400 text-lg">{t.tournaments.list.errorLoading}</p>
            </div>
          ) : sortedTournaments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedTournaments.map((tournament) => (
                <div
                  key={tournament.id}
                  onClick={() => handleTournamentClick(tournament)}
                  className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-purple-500 transition-all cursor-pointer transform hover:scale-105 hover:shadow-xl"
                >
                  {/* Tournament Image */}
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={getTournamentImage(tournament)}
                      alt={tournament.name}
                      className="w-full h-full object-cover opacity-80"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        const encodedName = encodeURIComponent(tournament.name);
                        target.src = `https://placehold.co/600x400/1f2937/818cf8?text=${encodedName}`;
                      }}
                    />
                    <div className="absolute top-2 right-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(tournament.status)}`}>
                        {getStatusLabel(tournament.status)}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Header */}
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-white">{tournament.name}</h3>
                    </div>

                    {/* Tournament Details */}
                    <div className="space-y-3 text-gray-300">
                    {/* Date */}
                    <div className="flex items-center gap-2">
                      <Calendar size={18} className="text-purple-400 flex-shrink-0" />
                      <span className="text-sm">{formatTournamentDate(tournament.startDate, language)}</span>
                    </div>

                    {/* Format & Play Type */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        {tournament.format === TournamentFormat.INFINITY ? (
                          <Sparkles size={18} className="text-purple-400 flex-shrink-0" />
                        ) : (
                          <Circle size={18} className="text-blue-400 flex-shrink-0" />
                        )}
                        <span className="text-sm font-semibold">{tournament.format}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {tournament.playType === TournamentPlayType.REMOTE ? (
                          <>
                            <Wifi size={18} className="text-blue-400 flex-shrink-0" />
                            <span className="text-sm">{t.tournaments.list.remote}</span>
                          </>
                        ) : (
                          <>
                            <Store size={18} className="text-green-400 flex-shrink-0" />
                            <span className="text-sm">{t.tournaments.list.physical}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Location */}
                    {tournament.location && tournament.playType !== TournamentPlayType.REMOTE && (
                      <div className="flex items-center gap-2">
                        <MapPin size={18} className="text-red-400 flex-shrink-0" />
                        <span className="text-sm truncate">{tournament.location}</span>
                      </div>
                    )}

                    {/* Players */}
                    <div className="flex items-center gap-2">
                      <Users size={18} className="text-cyan-400 flex-shrink-0" />
                      <span className="text-sm">
                        {tournament.approvedPlayers || 0} / {tournament.maxPlayers} {t.tournaments.list.players}
                      </span>
                    </div>

                    {/* Proxies */}
                    {tournament.proxiesAllowed && (
                      <div className="flex items-center gap-2">
                        <Printer size={18} className="text-indigo-400 flex-shrink-0" />
                        <span className="text-sm">{t.tournaments.list.proxiesAllowed}</span>
                      </div>
                    )}

                    {/* Entry Fee */}
                    {tournament.entryFee && tournament.entryFee > 0 && (
                      <div className="text-sm text-amber-400 font-semibold">
                        {t.tournaments.list.entryFee}: {tournament.entryFee}€
                      </div>
                    )}
                    </div>

                    {/* Organizer */}
                    <div className="mt-4 pt-4 border-t border-gray-700">
                      <p className="text-sm text-gray-400">
                        {t.tournaments.list.organizedBy}{' '}
                        <span className="text-purple-400 font-semibold">
                          {tournament.organizedBy || tournament.creator.username || tournament.creator.discordUsername || 'Unknown'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
              <Trophy size={48} className="mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 text-lg mb-2">{t.tournaments.list.noTournaments}</p>
              <p className="text-gray-500 text-sm">
                {user
                  ? t.tournaments.list.beFirstToCreate
                  : t.tournaments.list.loginToCreate}
              </p>
            </div>
          )}
        </main>

        <Footer />

        {/* Spacer for fixed bottom bar on mobile */}
        {isMobile && <div className="h-16" />}
      </div>

      {/* Mobile Filter Bar */}
      {isMobile && (
        <MobileTournamentFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFiltersCount={countActiveFilters()}
          onFilterClick={() => setIsFilterOpen((prev) => !prev)}
        />
      )}

      {/* Mobile Filter BottomSheet */}
      {isMobile && (
        <BottomSheet
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          title={t.collection?.filters || 'Filtres'}
        >
          <TournamentFiltersContent
            locationFilter={locationFilter}
            onLocationChange={setLocationFilter}
            formatFilter={formatFilter}
            onFormatChange={setFormatFilter}
            playTypeFilter={playTypeFilter}
            onPlayTypeChange={setPlayTypeFilter}
            proxiesFilter={proxiesFilter}
            onProxiesChange={setProxiesFilter}
            onReset={handleResetFilters}
          />
        </BottomSheet>
      )}
    </>
  );
}
