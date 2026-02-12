import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, X, Plus, RotateCcw, ArrowUpDown, ChevronDown } from 'lucide-react';
import * as Flags from 'country-flag-icons/react/3x2';
import { teamService } from '../services/teamService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { CreateTeamModal } from '../components/teams/CreateTeamModal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { LocationAutocomplete, LocationData } from '../components/common/LocationAutocomplete';
import { BottomSheet } from '../components/collection/BottomSheet';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { getTeamUrl } from '../utils/slugUtils';
import type { Team } from '../types/team.types';

export function TeamsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobileDevice();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [recruitingOnly, setRecruitingOnly] = useState(false);
  const [sortOption, setSortOption] = useState<'default' | 'name_asc' | 'name_desc' | 'members_desc' | 'members_asc'>('default');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Geo filter state (viewport bounds from Google Places)
  const [viewport, setViewport] = useState<{
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  } | null>(null);

  // Fetch teams
  const {
    data: teamsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['teams', searchQuery, locationQuery, recruitingOnly, viewport],
    queryFn: () =>
      teamService.getTeams({
        query: searchQuery,
        location: viewport ? undefined : locationQuery, // Don't use text search if using geo
        neLat: viewport?.northeast.lat,
        neLng: viewport?.northeast.lng,
        swLat: viewport?.southwest.lat,
        swLng: viewport?.southwest.lng,
        isRecruiting: recruitingOnly ? true : undefined,
        limit: 50,
      }),
  });

  // Handle location autocomplete change
  const handleLocationChange = (locationData: LocationData) => {
    if (locationData.viewport) {
      setViewport(locationData.viewport);
      setLocationQuery(locationData.text);
    } else {
      setViewport(null);
      setLocationQuery(locationData.text);
    }
  };

  // Clear geo filters
  const clearGeoFilter = () => {
    setViewport(null);
    setLocationQuery('');
  };

  // Check if user has created a team
  const { data: userTeams } = useQuery({
    queryKey: ['userTeams'],
    queryFn: () => teamService.getUserTeams(),
    enabled: !!user,
  });

  const canCreateTeam = user && !userTeams?.createdTeam;

  const handleTeamClick = (team: Team) => {
    navigate(getTeamUrl(team.id, team.name));
  };

  const getTeamTag = (team: Team) => {
    if (team.tagNumber === 1) {
      return `[${team.tag}]`;
    }
    return (
      <>
        [{team.tag}
        <span className="opacity-40">#{team.tagNumber}</span>]
      </>
    );
  };

  // Get flag component from country code
  const getCountryFlag = (countryCode: string) => {
    const code = countryCode.toUpperCase() as keyof typeof Flags;
    const FlagComponent = Flags[code];
    if (FlagComponent) {
      return <FlagComponent className="w-5 h-3.5 rounded-sm" />;
    }
    return null;
  };

  // Get user's team IDs for highlighting
  const userTeamIds = new Set<string>();
  if (userTeams?.createdTeam) {
    userTeamIds.add(userTeams.createdTeam.id);
  }
  if (userTeams?.memberTeams) {
    userTeams.memberTeams.forEach(team => userTeamIds.add(team.id));
  }

  // Sort teams based on selected sort option
  const sortedTeams = teamsData?.teams ? [...teamsData.teams].sort((a, b) => {
    // User's teams always first
    const aIsUserTeam = userTeamIds.has(a.id);
    const bIsUserTeam = userTeamIds.has(b.id);
    if (aIsUserTeam && !bIsUserTeam) return -1;
    if (!aIsUserTeam && bIsUserTeam) return 1;

    // Then apply selected sort
    switch (sortOption) {
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'members_desc':
        return (b._count?.members || 0) - (a._count?.members || 0);
      case 'members_asc':
        return (a._count?.members || 0) - (b._count?.members || 0);
      default:
        return 0;
    }
  }) : [];

  return (
    <>
      <SEO
        title={t.teams.title}
        description="Find and join Lorcana teams in your area"
        path="/teams"
        keywords={['teams', 'community', 'players']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className={`flex-1 container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                {t.teams.title}
              </h1>
              {/* Create Team Button - Mobile (icon only) */}
              {isMobile && canCreateTeam && (
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="p-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg transition-all shadow-lg"
                  aria-label={t.teams.createTeam}
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Search and Filters - Desktop only */}
            {!isMobile && (
              <div className="flex flex-col gap-3 mb-6">
                {/* Search bar row */}
                <div className="flex gap-2 items-center">
                  {/* Search input */}
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder={t.teams.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-10 pl-10 pr-10 bg-gray-800 text-white text-sm rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                        aria-label={t.common.clearAll}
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
                        isFilterOpen || locationQuery || recruitingOnly
                          ? 'bg-gray-800 border border-purple-500/50 text-white'
                          : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                      }`}
                      aria-label={t.collection?.filters || 'Filtres'}
                    >
                      <Filter className="w-4 h-4" />
                    </button>
                    {(locationQuery || recruitingOnly) && (
                      <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                        {(locationQuery ? 1 : 0) + (recruitingOnly ? 1 : 0)}
                      </span>
                    )}
                  </div>

                  {/* Reset button */}
                  {(searchQuery || locationQuery || recruitingOnly) && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        clearGeoFilter();
                        setRecruitingOnly(false);
                      }}
                      className="flex items-center justify-center h-10 px-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                      aria-label={t.filters?.reset || 'Reset'}
                      title={t.filters?.reset || 'Reset'}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  {/* Sort button with dropdown */}
                  <div className="relative" ref={sortDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowSortDropdown(!showSortDropdown)}
                      className={`flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium transition-all ${
                        showSortDropdown || sortOption !== 'default'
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
                          { value: 'default', label: t.teams?.sort?.default || 'Par défaut' },
                          { value: 'name_asc', label: t.teams?.sort?.nameAsc || 'Nom (A-Z)' },
                          { value: 'name_desc', label: t.teams?.sort?.nameDesc || 'Nom (Z-A)' },
                          { value: 'members_desc', label: t.teams?.sort?.membersDesc || 'Membres (décroissant)' },
                          { value: 'members_asc', label: t.teams?.sort?.membersAsc || 'Membres (croissant)' },
                        ].map((option, index, arr) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSortOption(option.value as typeof sortOption);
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

                  {/* Create Team Button - Desktop */}
                  {canCreateTeam && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="flex items-center justify-center gap-2 h-10 px-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-medium transition-all"
                      aria-label={t.teams.createTeam}
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden md:inline">{t.teams.createTeam}</span>
                    </button>
                  )}
                </div>

                {/* Advanced filters (shown when isFilterOpen) */}
                {isFilterOpen && (
                  <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 space-y-4">
                    {/* Location filter */}
                    <div className="flex flex-col md:flex-row gap-4">
                      <div className="flex-1 relative">
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                          {t.teams.searchByLocation}
                        </label>
                        <LocationAutocomplete
                          value={locationQuery}
                          onChange={setLocationQuery}
                          onLocationChange={handleLocationChange}
                          placeholder={t.teams.searchByLocation}
                          className={`w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition ${locationQuery ? 'pr-10' : ''}`}
                        />
                        {locationQuery && (
                          <button
                            onClick={clearGeoFilter}
                            className="absolute right-3 top-[calc(50%+12px)] -translate-y-1/2 text-gray-400 hover:text-white transition"
                            type="button"
                            aria-label="Effacer la localisation"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </div>

                      {/* Recruiting only filter */}
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 text-white cursor-pointer bg-gray-700 px-4 py-2.5 rounded-lg hover:bg-gray-600 transition">
                          <input
                            type="checkbox"
                            checked={recruitingOnly}
                            onChange={(e) => setRecruitingOnly(e.target.checked)}
                            className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                          />
                          {t.teams.recruitingOnly}
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Teams Grid */}
          {isLoading ? (
            <div className="text-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
              <p className="text-red-400 text-lg">Error loading teams</p>
            </div>
          ) : teamsData && teamsData.teams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
              {sortedTeams.map((team) => {
                const isUserTeam = userTeamIds.has(team.id);
                const logoUrl = team.logoUrl ? `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.logoUrl}` : null;
                return (
                <div
                  key={team.id}
                  onClick={() => handleTeamClick(team)}
                  className={`relative rounded-xl overflow-hidden border transition-all cursor-pointer transform hover:scale-[1.02] flex flex-col ${
                    isUserTeam
                      ? 'border-purple-500 hover:border-purple-400 hover:shadow-xl hover:shadow-purple-500/30'
                      : team.isRecruiting
                        ? 'border-gray-600 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-500/10'
                        : 'border-gray-700 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/20'
                  }`}
                >
                  {/* Background with logo */}
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    {/* Base gradient */}
                    <div className={`absolute inset-0 ${
                      isUserTeam
                        ? 'bg-gradient-to-br from-purple-900/60 via-purple-800/30 to-gray-900'
                        : 'bg-gradient-to-br from-gray-800 via-gray-800/95 to-gray-900'
                    }`} />
                    {/* Logo as background */}
                    {logoUrl && (
                      <>
                        <img
                          src={logoUrl}
                          alt=""
                          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250%] h-[250%] object-cover opacity-[0.08]"
                        />
                        {/* Gradient overlay for readability */}
                        <div className={`absolute inset-0 ${
                          isUserTeam
                            ? 'bg-gradient-to-br from-purple-900/70 via-gray-900/50 to-gray-900/80'
                            : 'bg-gradient-to-br from-gray-900/60 via-gray-900/40 to-gray-900/70'
                        }`} />
                      </>
                    )}
                  </div>

                  {/* Content */}
                  <div className="relative p-6 flex flex-col h-full">
                    {/* Team Header */}
                    <div className="flex items-start gap-4 mb-4">
                      {/* Team Logo */}
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-2 ${
                        isUserTeam
                          ? 'bg-purple-900/50 border-purple-500/50'
                          : team.isRecruiting
                            ? 'bg-gray-700 border-emerald-500'
                            : 'bg-gray-700 border-gray-600'
                      }`}>
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt={`${team.name} logo`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl font-bold text-gray-400">
                            {team.tag}
                          </span>
                        )}
                      </div>

                      {/* Team Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold text-white">
                          {getTeamTag(team)} {team.name}
                        </h3>
                      </div>

                      {/* Badges */}
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        {/* My Team Badge */}
                        {isUserTeam && (
                          <span className="px-3 py-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-semibold rounded-full shadow-lg h-fit">
                            {t.teams.myTeam || 'Mon équipe'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Short Description */}
                    {team.shortDescription && (
                      <p className="text-gray-300 text-sm mb-4 line-clamp-2">
                        {team.shortDescription}
                      </p>
                    )}

                    {/* Spacer to push info to bottom */}
                    <div className="flex-1"></div>

                    {/* Bottom Info - Location and Members */}
                    <div className="flex items-center justify-between gap-4 text-sm text-gray-400 mt-auto">
                      {/* Location with flag */}
                      {team.location && (
                        <div className="flex items-center gap-2">
                          {team.countryCode ? (
                            getCountryFlag(team.countryCode)
                          ) : (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                            </svg>
                          )}
                          {team.location}
                        </div>
                      )}

                      {/* Members Count */}
                      <div className="flex items-center gap-2">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                          />
                        </svg>
                        {team._count?.members || 0} {team._count?.members === 1 ? t.teams.member : t.teams.members}
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
              <div className="max-w-md mx-auto">
                <svg
                  className="w-16 h-16 mx-auto mb-4 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
                <p className="text-xl text-gray-300 mb-4">{t.teams.noTeamsFound}</p>
                {canCreateTeam && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams.createTeam}
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        <Footer />

        {/* Spacer for fixed bottom bar on mobile */}
        {isMobile && <div className="h-16" />}
      </div>

      {/* Mobile Filter Bar */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3">
          <div className="flex gap-2">
            {/* Search input */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.teams.searchPlaceholder}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                  aria-label={t.common.clearAll}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Reset button - only show when there are active filters */}
            {(searchQuery || locationQuery || recruitingOnly) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  clearGeoFilter();
                  setRecruitingOnly(false);
                }}
                className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                title={t.filters?.reset || 'Reset'}
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            )}

            {/* Filter button */}
            <button
              onClick={() => setIsFilterOpen(true)}
              className="relative px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-white hover:border-gray-600 transition"
              aria-label={t.collection?.filters || 'Filtres'}
            >
              <Filter className="w-5 h-5" />
              {(locationQuery || recruitingOnly) && (
                <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                  {(locationQuery ? 1 : 0) + (recruitingOnly ? 1 : 0)}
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
          title={t.collection?.filters || 'Filtres'}
          contentClassName="pb-24"
        >
          <div className="p-4 space-y-4">
            {/* Location filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.teams.searchByLocation}
              </label>
              <div className="relative">
                <LocationAutocomplete
                  value={locationQuery}
                  onChange={setLocationQuery}
                  onLocationChange={handleLocationChange}
                  placeholder={t.teams.searchByLocation}
                  className={`w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition ${locationQuery ? 'pr-10' : ''}`}
                />
                {locationQuery && (
                  <button
                    onClick={clearGeoFilter}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                    type="button"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Recruiting only filter */}
            <label className="flex items-center gap-3 text-white cursor-pointer bg-gray-700 px-4 py-3 rounded-lg hover:bg-gray-600 transition">
              <input
                type="checkbox"
                checked={recruitingOnly}
                onChange={(e) => setRecruitingOnly(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
              />
              <span>{t.teams.recruitingOnly}</span>
            </label>
          </div>
        </BottomSheet>
      )}

      {/* Create Team Modal */}
      {isCreateModalOpen && (
        <CreateTeamModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </>
  );
}
