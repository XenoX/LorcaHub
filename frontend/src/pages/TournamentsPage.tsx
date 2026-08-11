import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTranslation } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { TournamentCard } from '../components/tournaments/TournamentCard';
import {
  TournamentFormat,
  TournamentPlayType,
  TournamentStatus,
  UserTournamentRole,
  MyTournamentsFilters,
} from '../types/tournament.types';
import { Calendar, MapPin, Users, Trophy, Wifi, Store, Printer, X, Infinity, Copyright, BookOpen, Plus, Search, Filter, RotateCcw, User } from 'lucide-react';
import { formatTournamentDate } from '../utils/dateUtils';
import { slugify } from '../utils/slugUtils';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { BottomSheet } from '../components/collection/BottomSheet';
import { MobileTournamentFilterBar } from '../components/tournaments/MobileTournamentFilterBar';
import { TournamentFiltersContent } from '../components/tournaments/TournamentFiltersContent';

type TournamentsView = 'all' | 'mine';

export function TournamentsPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // "Mes tournois" is only reachable when logged in - fall back to "all" otherwise
  const view: TournamentsView = user && searchParams.get('tab') === 'mine' ? 'mine' : 'all';

  const setView = (next: TournamentsView) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === 'mine') {
          params.set('tab', 'mine');
        } else {
          params.delete('tab');
        }
        return params;
      },
      { replace: true }
    );
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState<TournamentFormat | ''>('');
  const [playTypeFilter, setPlayTypeFilter] = useState<TournamentPlayType | ''>('');
  const [proxiesFilter, setProxiesFilter] = useState<'' | 'true' | 'false'>('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [myFilters, setMyFilters] = useState<MyTournamentsFilters>({
    role: 'all',
    status: 'all',
    format: 'all',
  });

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

  // Fetch all public tournaments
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
    enabled: view === 'all',
  });

  // Fetch the current user's tournaments (registered and/or organized)
  const {
    data: myTournaments,
    isLoading: isMyTournamentsLoading,
    error: myTournamentsError,
  } = useQuery({
    queryKey: ['myTournaments'],
    queryFn: () => tournamentService.getMyTournaments(),
    enabled: !!user,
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

  // Filter "my tournaments" based on the role/status/format selection
  const filteredMyTournaments = useMemo(() => {
    if (!myTournaments) return [];

    let filtered = [...myTournaments];

    if (myFilters.role && myFilters.role !== 'all') {
      filtered = filtered.filter((tournament) =>
        tournament.userRoles.includes(myFilters.role as UserTournamentRole)
      );
    }

    if (myFilters.status && myFilters.status !== 'all') {
      filtered = filtered.filter((tournament) => tournament.status === myFilters.status);
    }

    if (myFilters.format && myFilters.format !== 'all') {
      filtered = filtered.filter((tournament) => tournament.format === myFilters.format);
    }

    filtered.sort((a, b) => {
      // Priority order: ONGOING (0), PUBLISHED (1), DRAFT (2), COMPLETED (3), CANCELLED (4)
      const getPriority = (status: TournamentStatus) => {
        switch (status) {
          case TournamentStatus.ONGOING: return 0;
          case TournamentStatus.PUBLISHED: return 1;
          case TournamentStatus.DRAFT: return 2;
          case TournamentStatus.COMPLETED: return 3;
          case TournamentStatus.CANCELLED: return 4;
          default: return 5;
        }
      };

      const priorityA = getPriority(a.status);
      const priorityB = getPriority(b.status);

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      if (a.status === TournamentStatus.COMPLETED || a.status === TournamentStatus.CANCELLED) {
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
      }
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });

    return filtered;
  }, [myTournaments, myFilters]);

  // Count "my tournaments" by role
  const myRoleCounts = useMemo(() => {
    if (!myTournaments) return { all: 0, creator: 0, admin: 0, headJudge: 0, judge: 0, participant: 0 };

    return {
      all: myTournaments.length,
      creator: myTournaments.filter((tournament) => tournament.userRoles.includes('creator')).length,
      admin: myTournaments.filter((tournament) => tournament.userRoles.includes('admin')).length,
      headJudge: myTournaments.filter((tournament) => tournament.userRoles.includes('headJudge')).length,
      judge: myTournaments.filter((tournament) => tournament.userRoles.includes('judge')).length,
      participant: myTournaments.filter((tournament) => tournament.userRoles.includes('participant')).length,
    };
  }, [myTournaments]);

  const handleTournamentClick = (tournament: any) => {
    navigate(`/tournaments/${tournament.id}/${slugify(tournament.name)}`);
  };

  const handleCreateTournament = () => {
    navigate('/tournaments/new');
  };

  const getTournamentImage = (tournament: any) => {
    if (!tournament.imageUrl) return '';
    // Handle local paths by prepending API URL
    if (tournament.imageUrl.startsWith('/uploads/') || tournament.imageUrl.startsWith('/tournament-assets/')) {
      return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${tournament.imageUrl}`;
    }
    return tournament.imageUrl;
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

        <main className={`flex-1 container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-2 mb-2">
              <Trophy className="text-amber-400" size={32} />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                {t.tournaments.list.title}
              </span>
            </h1>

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

            {/* Tabs - only for logged in users */}
            {user && (
              <div className="mb-6">
                <div className="flex bg-gray-700 rounded-lg p-1 w-full md:inline-flex md:w-auto">
                  <button
                    onClick={() => setView('all')}
                    className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                      view === 'all'
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-5 h-5" />
                    <span>{t.tournaments.list.title}</span>
                  </button>
                  <button
                    onClick={() => setView('mine')}
                    className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                      view === 'mine'
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <User className="w-5 h-5" />
                    <span>
                      {t.nav.myTournaments}
                      {myTournaments && myTournaments.length > 0 ? ` (${myTournaments.length})` : ''}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Search and Filters - Desktop only, "all tournaments" tab only */}
            {!isMobile && view === 'all' && (
              <div className="flex flex-col gap-3 mb-6">
                {/* Search bar row */}
                <div className="flex gap-2 items-center">
                  {/* Search input */}
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder={t.tournaments.list.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-10 pl-10 pr-10 bg-gray-800 text-white text-sm rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                        aria-label={t.tournaments.list.clearSearch}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Filters button */}
                  <div className="relative">
                    <button
                      onClick={() => setIsFilterOpen(!isFilterOpen)}
                      className={`flex items-center justify-center h-10 px-3 rounded-lg text-sm font-medium transition-all ${
                        isFilterOpen || countActiveFilters() > 0
                          ? 'bg-gray-800 border border-purple-500/50 text-white'
                          : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                      }`}
                      aria-label={t.collection?.filters || 'Filtres'}
                    >
                      <Filter className="w-4 h-4" />
                    </button>
                    {countActiveFilters() > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                        {countActiveFilters()}
                      </span>
                    )}
                  </div>

                  {/* Reset button */}
                  {(searchQuery || countActiveFilters() > 0) && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        handleResetFilters();
                      }}
                      className="flex items-center justify-center h-10 px-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                      aria-label={t.filters?.reset || 'Reset'}
                      title={t.filters?.reset || 'Reset'}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  {/* Create Tournament Button - Desktop */}
                  {user && (
                    <button
                      onClick={handleCreateTournament}
                      className="flex items-center justify-center gap-2 h-10 px-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-medium transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden md:inline">{t.tournaments.list.createTournament?.replace('+ ', '') || 'Créer un tournoi'}</span>
                    </button>
                  )}
                </div>

                {/* Advanced filters (shown when isFilterOpen) */}
                {isFilterOpen && (
                  <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* Location */}
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder={t.tournaments.list.locationPlaceholder}
                          value={locationFilter}
                          onChange={(e) => setLocationFilter(e.target.value)}
                          className="w-full h-10 pl-10 pr-10 bg-gray-700 text-white text-sm rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                        />
                        {locationFilter && (
                          <button
                            onClick={() => setLocationFilter('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Format */}
                      <select
                        value={formatFilter}
                        onChange={(e) => setFormatFilter(e.target.value as TournamentFormat | '')}
                        className="h-10 px-3 bg-gray-700 text-white text-sm rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition cursor-pointer"
                      >
                        <option value="">{t.tournaments.list.allFormats}</option>
                        <option value={TournamentFormat.CORE}>CORE</option>
                        <option value={TournamentFormat.INFINITY}>INFINITY</option>
                      </select>

                      {/* Play Type */}
                      <select
                        value={playTypeFilter}
                        onChange={(e) => setPlayTypeFilter(e.target.value as TournamentPlayType | '')}
                        className="h-10 px-3 bg-gray-700 text-white text-sm rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition cursor-pointer"
                      >
                        <option value="">{t.tournaments.list.allTypes}</option>
                        <option value={TournamentPlayType.PHYSICAL}>{t.tournaments.list.physical}</option>
                        <option value={TournamentPlayType.REMOTE}>{t.tournaments.list.remote}</option>
                      </select>

                      {/* Proxies */}
                      <select
                        value={proxiesFilter}
                        onChange={(e) => setProxiesFilter(e.target.value as '' | 'true' | 'false')}
                        className="h-10 px-3 bg-gray-700 text-white text-sm rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition cursor-pointer"
                      >
                        <option value="">{t.tournaments.list.proxiesAll}</option>
                        <option value="true">{t.tournaments.list.proxiesAllowed}</option>
                        <option value="false">{t.tournaments.list.proxiesForbidden}</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile action buttons */}
            {isMobile && view === 'all' && (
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

            {/* "Mes tournois" tab: create button (mobile has no search bar to attach it to) */}
            {isMobile && view === 'mine' && (
              <div className="flex gap-2 mb-6">
                <button
                  onClick={handleCreateTournament}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  {t.tournaments.list.createTournamentShort || 'Créer'}
                </button>
              </div>
            )}
          </div>

          {view === 'all' ? (
            /* Tournaments Grid */
            isLoading ? (
              <div className="text-center py-12">
                <LoadingSpinner />
              </div>
            ) : error ? (
              <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
                <p className="text-red-400 text-lg">{t.tournaments.list.errorLoading}</p>
              </div>
            ) : sortedTournaments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
                            <Infinity size={18} className="text-purple-400 flex-shrink-0" />
                          ) : (
                            <Copyright size={18} className="text-blue-400 flex-shrink-0" />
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
            )
          ) : (
            /* "Mes tournois" tab */
            <>
              {/* Filters - Only show if user has at least 4 tournaments */}
              {myTournaments && myTournaments.length >= 4 && (
                <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Filter size={20} className="text-purple-400" />
                    <h2 className="text-lg font-semibold">{t.tournaments.myTournaments.filters}</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Role Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.myTournaments.roleFilter}
                      </label>
                      <select
                        value={myFilters.role || 'all'}
                        onChange={(e) => setMyFilters({ ...myFilters, role: e.target.value as any })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
                      >
                        <option value="all">{t.tournaments.myTournaments.allRoles} ({myRoleCounts.all})</option>
                        <option value="creator">{t.tournaments.myTournaments.created} ({myRoleCounts.creator})</option>
                        <option value="admin">{t.tournaments.roles.admin || 'Admin'} ({myRoleCounts.admin})</option>
                        <option value="headJudge">{t.tournaments.myTournaments.headJudge} ({myRoleCounts.headJudge})</option>
                        <option value="judge">{t.tournaments.roles.judge} ({myRoleCounts.judge})</option>
                        <option value="participant">{t.tournaments.myTournaments.participant} ({myRoleCounts.participant})</option>
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.myTournaments.statusFilter}
                      </label>
                      <select
                        value={myFilters.status || 'all'}
                        onChange={(e) => setMyFilters({ ...myFilters, status: e.target.value as any })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
                      >
                        <option value="all">{t.tournaments.myTournaments.allRoles}</option>
                        <option value={TournamentStatus.DRAFT}>{t.tournaments.statuses.draft}</option>
                        <option value={TournamentStatus.PUBLISHED}>{t.tournaments.statuses.published}</option>
                        <option value={TournamentStatus.ONGOING}>{t.tournaments.statuses.ongoing}</option>
                        <option value={TournamentStatus.COMPLETED}>{t.tournaments.statuses.completed}</option>
                        <option value={TournamentStatus.CANCELLED}>{t.tournaments.statuses.cancelled}</option>
                      </select>
                    </div>

                    {/* Format Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.myTournaments.formatFilter}
                      </label>
                      <select
                        value={myFilters.format || 'all'}
                        onChange={(e) => setMyFilters({ ...myFilters, format: e.target.value as any })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
                      >
                        <option value="all">{t.tournaments.myTournaments.allRoles}</option>
                        <option value={TournamentFormat.CORE}>Core</option>
                        <option value={TournamentFormat.INFINITY}>Infinity</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {isMyTournamentsLoading ? (
                <div className="flex justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : myTournamentsError ? (
                <div className="bg-red-900/20 border border-red-500 rounded-lg p-6 text-center">
                  <p className="text-red-400">{t.tournaments.myTournaments.errorLoading}</p>
                </div>
              ) : filteredMyTournaments.length === 0 ? (
                <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
                  <p className="text-gray-400 text-lg mb-4">
                    {myTournaments && myTournaments.length > 0
                      ? t.tournaments.myTournaments.noTournamentsWithFilters
                      : t.tournaments.myTournaments.noTournaments}
                  </p>
                  {(!myTournaments || myTournaments.length === 0) && (
                    <button
                      onClick={handleCreateTournament}
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition inline-flex items-center gap-2"
                    >
                      <Plus size={20} />
                      {t.tournaments.myTournaments.createFirstTournament}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredMyTournaments.map((tournament) => (
                    <TournamentCard key={tournament.id} tournament={tournament} />
                  ))}
                </div>
              )}
            </>
          )}
        </main>

        <Footer />

        {/* Spacer for fixed bottom bar on mobile */}
        {isMobile && <div className="h-16" />}
      </div>

      {/* Mobile Filter Bar - "all tournaments" tab only */}
      {isMobile && view === 'all' && (
        <MobileTournamentFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFiltersCount={countActiveFilters()}
          onFilterClick={() => setIsFilterOpen((prev) => !prev)}
          onReset={handleResetFilters}
        />
      )}

      {/* Mobile Filter BottomSheet */}
      {isMobile && view === 'all' && (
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
          />
        </BottomSheet>
      )}
    </>
  );
}
