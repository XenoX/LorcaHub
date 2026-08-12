import { api } from './api';
import type { ErrataTextType } from '../types/errata.types';

// ============================================
// TYPES
// ============================================

export interface AdminUser {
  id: string;
  username: string | null;
  email: string | null;
  discordId: string | null;
  discordUsername: string | null;
  avatar: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  preferredLanguage: string;
  isPublicCollection: boolean;
  createdAt: string;
  displayName: string;
  stats: {
    decksCount: number;
    collectionCount: number;
    wishlistCount: number;
    tradelistCount: number;
    duelsCount: number;
  };
  teamName: string | null;
}

export interface AdminDeck {
  id: string;
  name: string;
  description: string | null;
  format: 'INFINITY' | 'CORE';
  colors: string[];
  archetypes: string[];
  isPublic: boolean;
  isOfficial: boolean;
  createdAt: string;
  updatedAt: string;
  authorDisplayName: string;
  stats: {
    likesCount: number;
    cardsCount: number;
    sessionsCount: number;
    matchesCount: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GlobalStats {
  overview: {
    totalUsers: number;
    totalDecks: number;
    totalTeams: number;
    totalTournaments: number;
    totalDuels: number;
    totalLikes: number;
    usersWithCollection: number;
  };
  recentActivity: {
    newUsersLast7Days: number;
    newDecksLast7Days: number;
    newTeamsLast7Days: number;
    newTournamentsLast7Days: number;
    newDuelsLast7Days: number;
  };
}

export interface UserStats {
  total: number;
  admins: number;
  moderators: number;
  recentRegistrations: number;
  usersWithDecks: number;
  usersWithTeams: number;
}

export interface DeckStats {
  total: number;
  public: number;
  official: number;
  infinity: number;
  core: number;
  recentlyCreated: number;
  totalLikes: number;
}

export interface GrowthData {
  date: string;
  count: number;
}

export interface PopularCard {
  cardId: string;
  name: string;
  imageUrl: string | null;
  usageCount: number;
  setCode: string | null;
  number: string | null;
  rarity: string | null;
  colors: string[];
}

export interface FormatDistribution {
  INFINITY: number;
  CORE: number;
}

export interface ColorDistribution {
  color: string;
  count: number;
}

export interface TeamStats {
  totalTeams: number;
  totalMembers: number;
  averageTeamSize: number;
}

export interface RecentActivity {
  type: 'user_created' | 'deck_created' | 'team_created' | 'tournament_created';
  id: string;
  description: string;
  timestamp: string;
}

export type ReportableType = 'DECK' | 'TEAM' | 'TOURNAMENT';
export type ReportStatus = 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface AdminReport {
  id: string;
  reporterId: string;
  reportableType: ReportableType;
  reportableId: string;
  reason: string | null;
  status: ReportStatus;
  resolvedById: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  resolvedBy: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  } | null;
  resource?: {
    id: string;
    name: string;
    [key: string]: any;
  };
}

export interface ReportStats {
  total: number;
  pending: number;
  underReview: number;
  resolvedToday: number;
  byType: Record<ReportableType, number>;
  byStatus: Record<ReportStatus, number>;
}

// ============================================
// USERS
// ============================================

export async function getUsers(params?: {
  search?: string;
  role?: 'USER' | 'MODERATOR' | 'ADMIN';
  page?: number;
  limit?: number;
  sortBy?: 'decks' | 'collection' | 'wishlist' | 'tradelist' | 'duels' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}) {
  const response = await api.get<{ users: AdminUser[]; pagination: Pagination }>(
    '/admin/users',
    { params }
  );
  return response.data;
}

export async function getUserById(userId: string) {
  const response = await api.get(`/admin/users/${userId}`);
  return response.data;
}

export async function getUserStats() {
  const response = await api.get<UserStats>('/admin/users/stats');
  return response.data;
}

export async function getUserActivity(days?: number) {
  const response = await api.get<GrowthData[]>('/admin/users/activity', {
    params: { days },
  });
  return response.data;
}

// ============================================
// DECKS
// ============================================

export async function getDecks(params?: {
  search?: string;
  format?: 'INFINITY' | 'CORE';
  colors?: string[];
  isPublic?: boolean;
  isOfficial?: boolean;
  sortBy?: 'createdAt' | 'sessions' | 'matches';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}) {
  const paramsToSend: any = { ...params };
  if (params?.colors && params.colors.length > 0) {
    paramsToSend.colors = params.colors.join(',');
  }

  const response = await api.get<{ decks: AdminDeck[]; pagination: Pagination }>(
    '/admin/decks',
    { params: paramsToSend }
  );
  return response.data;
}

export async function getDeckById(deckId: string) {
  const response = await api.get(`/admin/decks/${deckId}`);
  return response.data;
}

export async function getDeckStats() {
  const response = await api.get<DeckStats>('/admin/decks/stats');
  return response.data;
}

export async function getMostLikedDecks(limit?: number) {
  const response = await api.get<AdminDeck[]>('/admin/decks/most-liked', {
    params: { limit },
  });
  return response.data;
}

// ============================================
// ANALYTICS
// ============================================

export async function getGlobalStats() {
  const response = await api.get<GlobalStats>('/admin/analytics');
  return response.data;
}

export async function getUserGrowth(days?: number) {
  const response = await api.get<GrowthData[]>('/admin/analytics/user-growth', {
    params: { days },
  });
  return response.data;
}

export async function getDeckGrowth(days?: number) {
  const response = await api.get<GrowthData[]>('/admin/analytics/deck-growth', {
    params: { days },
  });
  return response.data;
}

export async function getPopularCards(limit?: number) {
  const response = await api.get<PopularCard[]>('/admin/analytics/popular-cards', {
    params: { limit },
  });
  return response.data;
}

export async function getFormatDistribution() {
  const response = await api.get<FormatDistribution>(
    '/admin/analytics/format-distribution'
  );
  return response.data;
}

export async function getColorDistribution() {
  const response = await api.get<ColorDistribution[]>(
    '/admin/analytics/color-distribution'
  );
  return response.data;
}

export async function getTeamStats() {
  const response = await api.get<TeamStats>('/admin/analytics/team-stats');
  return response.data;
}

export async function getRecentActivity(limit?: number) {
  const response = await api.get<RecentActivity[]>(
    '/admin/analytics/recent-activity',
    { params: { limit } }
  );
  return response.data;
}

export interface MonthlyGrowthData {
  month: string;
  users: number;
  decks: number;
  teams: number;
  tournaments: number;
  duels: number;
}

export async function getMonthlyGrowth(months?: number) {
  const response = await api.get<MonthlyGrowthData[]>(
    '/admin/analytics/monthly-growth',
    { params: { months } }
  );
  return response.data;
}

export interface LanguageDistribution {
  language: string;
  count: number;
}

export async function getLanguageDistribution() {
  const response = await api.get<LanguageDistribution[]>('/admin/analytics/language-distribution');
  return response.data;
}

// ============================================
// DUELS
// ============================================

export type DuelRoomStatus =
  | 'WAITING'
  | 'DECK_SELECTION'
  | 'TOSS'
  | 'STARTING_HANDS'
  | 'MULLIGAN'
  | 'IN_PROGRESS'
  | 'BETWEEN_GAMES'
  | 'COMPLETED'
  | 'ABANDONED';

export interface AdminDuel {
  id: string;
  status: DuelRoomStatus;
  format: string;
  matchFormat: string;
  options: {
    allowSpectators: boolean;
    spectatorCanSeeHands: boolean;
    trainingMode: boolean;
    revealedHands: boolean;
  };
  createdAt: string;
  host: {
    id: string;
    displayName: string;
    avatar: string | null;
  } | null;
  guest: {
    id: string;
    displayName: string;
    avatar: string | null;
  } | null;
  hostDeck: {
    id: string;
    name: string;
    colors: string[];
  } | null;
  guestDeck: {
    id: string;
    name: string;
    colors: string[];
  } | null;
}

export type DeckFormatType = 'INFINITY' | 'CORE';
export type MatchFormatType = 'BO1' | 'BO3' | 'BO5';

export async function getDuels(params?: {
  page?: number;
  limit?: number;
  status?: DuelRoomStatus;
  format?: DeckFormatType;
  matchFormat?: MatchFormatType;
  sortBy?: 'createdAt' | 'status';
  sortOrder?: 'asc' | 'desc';
}) {
  const response = await api.get<{ duels: AdminDuel[]; pagination: Pagination }>(
    '/admin/duels',
    { params }
  );
  return response.data;
}

export async function closeDuelRoom(roomId: string) {
  const response = await api.post<{ message: string; roomId: string; status: string }>(
    `/admin/duels/${roomId}/close`
  );
  return response.data;
}

// ============================================
// TEAMS
// ============================================

export interface AdminTeam {
  id: string;
  name: string;
  tag: string;
  tagNumber: number;
  description: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  createdAt: string;
  _count: {
    members: number;
  };
  creator: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  };
}

export async function getTeams(params?: {
  search?: string;
  isPublic?: boolean;
  sortBy?: 'default' | 'createdAt';
  page?: number;
  limit?: number;
}) {
  const response = await api.get<{ teams: AdminTeam[]; pagination: Pagination }>(
    '/teams',
    { params }
  );
  return response.data;
}

// ============================================
// TOURNAMENTS
// ============================================

export async function getTournaments(params?: {
  query?: string;
  format?: 'CORE' | 'INFINITY';
  playType?: 'REMOTE' | 'PHYSICAL';
  status?: string;
  sortBy?: 'createdAt' | 'startDate';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}) {
  const response = await api.get<{ tournaments: any[]; total: number }>(
    '/admin/tournaments',
    { params }
  );
  return response.data;
}

export async function getTodayTournaments() {
  // Get ONGOING tournaments
  const ongoingResponse = await api.get<{ tournaments: any[]; total: number }>(
    '/admin/tournaments',
    { params: { status: 'ONGOING', limit: 20 } }
  );

  // Get PUBLISHED tournaments (to filter those starting today)
  const publishedResponse = await api.get<{ tournaments: any[]; total: number }>(
    '/admin/tournaments',
    { params: { status: 'PUBLISHED', limit: 50 } }
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Filter published tournaments starting today
  const startingToday = publishedResponse.data.tournaments.filter((t: any) => {
    const startDate = new Date(t.startDate);
    return startDate >= today && startDate < tomorrow;
  });

  // Combine and deduplicate
  const allTournaments = [...ongoingResponse.data.tournaments, ...startingToday];
  const uniqueTournaments = allTournaments.filter(
    (t, index, self) => index === self.findIndex((t2) => t2.id === t.id)
  );

  // Sort by startDate
  return uniqueTournaments.sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
}

// ============================================
// ROOM STATS
// ============================================

export interface RoomStats {
  loreCounter: {
    activeRooms: number;
    totalParticipants: number;
  };
  duel: {
    activeRooms: number;
    byStatus: Record<string, number>;
  };
}

export async function getRoomStats() {
  const response = await api.get<RoomStats>('/admin/room-stats');
  return response.data;
}

export interface DuelCleanupResult {
  message: string;
  totalCleaned: number;
  byStatus: Record<string, number>;
  roomIds: string[];
}

export async function cleanupDuelRooms() {
  const response = await api.post<DuelCleanupResult>('/admin/duel-rooms/cleanup');
  return response.data;
}

// ============================================
// REPORTS
// ============================================

export async function getReportStats() {
  const response = await api.get<ReportStats>('/admin/reports/stats');
  return response.data;
}

export async function getReports(params?: {
  status?: ReportStatus;
  type?: ReportableType;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get<{ reports: AdminReport[]; pagination: Pagination }>(
    '/admin/reports',
    { params }
  );
  return response.data;
}

export async function getReportById(reportId: string) {
  const response = await api.get<AdminReport>(`/admin/reports/${reportId}`);
  return response.data;
}

export async function resolveReport(reportId: string, note?: string) {
  const response = await api.put<{ message: string; report: AdminReport }>(
    `/admin/reports/${reportId}/resolve`,
    { note }
  );
  return response.data;
}

export async function dismissReport(reportId: string, note?: string) {
  const response = await api.put<{ message: string; report: AdminReport }>(
    `/admin/reports/${reportId}/dismiss`,
    { note }
  );
  return response.data;
}

export async function markReportUnderReview(reportId: string) {
  const response = await api.put<{ message: string; report: AdminReport }>(
    `/admin/reports/${reportId}/under-review`
  );
  return response.data;
}

// ============================================
// CACHE
// ============================================

export interface CacheStats {
  cardCount: number;
  lastReload: string | null;
  memorySizeBytes: number;
  isWarmedUp: boolean;
}

export interface RefDataCacheStats {
  setCount: number;
  abilityCount: number;
  subtypeCount: number;
  lastReload: string | null;
  isWarmedUp: boolean;
}

export async function getCacheStats() {
  const response = await api.get<CacheStats>('/admin/cache/stats');
  return response.data;
}

export async function getRefDataCacheStats() {
  const response = await api.get<RefDataCacheStats>('/admin/cache/refdata/stats');
  return response.data;
}

export async function reloadCache() {
  const response = await api.post<{ message: string; stats: CacheStats }>(
    '/admin/cache/reload'
  );
  return response.data;
}

export async function reloadRefDataCache() {
  const response = await api.post<{ message: string; stats: RefDataCacheStats }>(
    '/admin/cache/refdata/reload'
  );
  return response.data;
}

// Popular Cards Cache
export interface PopularCardsCacheStats {
  keyCount: number;
  cardCount: number;
  keys: string[];
  ttl: number;
  lastReload: string | null;
}

export async function getPopularCardsCacheStats() {
  const response = await api.get<PopularCardsCacheStats>('/admin/cache/popular-cards/stats');
  return response.data;
}

export async function invalidatePopularCardsCache() {
  const response = await api.post<{ message: string; keysDeleted: number }>(
    '/admin/cache/popular-cards/invalidate'
  );
  return response.data;
}

export async function reloadPopularCardsCache() {
  const response = await api.post<{ message: string; stats: PopularCardsCacheStats }>(
    '/admin/cache/popular-cards/reload'
  );
  return response.data;
}

// Price Cache
export interface PriceCacheStats {
  cardCount: number;
  priceEntryCount: number;
  lastReload: string | null;
  isWarmedUp: boolean;
}

export async function getPriceCacheStats() {
  const response = await api.get<PriceCacheStats>('/admin/cache/prices/stats');
  return response.data;
}

export async function reloadPriceCache() {
  const response = await api.post<{ message: string; stats: PriceCacheStats }>(
    '/admin/cache/prices/reload'
  );
  return response.data;
}

// Statistics Cache
export interface StatisticsCacheStats {
  keyCount: number;
  keys: string[];
  ttl: number;
}

export async function getStatisticsCacheStats() {
  const response = await api.get<StatisticsCacheStats>('/admin/cache/statistics/stats');
  return response.data;
}

export async function reloadStatisticsCache() {
  const response = await api.post<{ message: string; keysDeleted: number; stats: StatisticsCacheStats }>(
    '/admin/cache/statistics/reload'
  );
  return response.data;
}

// ============================================
// APP UPDATE BROADCAST
// ============================================

export async function getUpdatesClientsCount() {
  const response = await api.get<{ count: number }>(
    '/admin/updates/clients-count'
  );
  return response.data;
}

export async function broadcastUpdate() {
  const response = await api.post<{ message: string; timestamp: string }>(
    '/admin/broadcast-update'
  );
  return response.data;
}

// ============================================
// CARDS
// ============================================

export interface AdminCard {
  id: string;
  setCode: string;
  number: number;
  name: string;
  fullName: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  colors: string[];
  rarity: string;
  type: string;
  cost: number;
  isCustom: boolean;
}

export interface AdminCardTranslation {
  id: string;
  language: string;
  name: string;
  version: string | null;
  fullName: string;
  text: string;
  flavorText: string | null;
  imageUrl: string;
  story: string | null;
  cardIdentifier: string | null;
  thumbnailUrl: string | null;
  abilities: string[];
  keywordAbilities: string[];
  subtypes: string[];
}

export interface AdminCardDetail {
  id: string;
  globalId: number;
  setCode: string;
  setNumber: number;
  setType: string;
  number: number;
  variant: string | null;
  type: string;
  cost: number;
  inkwell: boolean;
  colors: string[];
  strength: number | null;
  willpower: number | null;
  lore: number | null;
  moveCost: number | null;
  rarity: string;
  imageUrl: string;
  imageFoilUrl: string | null;
  hasNonFoil: boolean;
  hasFoil: boolean;
  cardMarketUrl: string | null;
  cardMarketProductId: number | null;
  coreAllowed: boolean;
  coreBannedSince: string | null;
  infinityAllowed: boolean;
  infinityBannedSince: string | null;
  artists: string[];
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
  translations: Record<string, AdminCardTranslation>;
}

export interface CreateCardTranslation {
  name: string;
  version?: string | null;
  text: string;
  flavorText?: string | null;
  story?: string | null;
  cardIdentifier?: string | null;
  subtypes?: string[];
  keywordAbilities?: string[];
  abilities?: string[];
}

export interface CreateCardData {
  setCode: string;
  number: number;
  variant?: string | null;
  type: string;
  cost: number;
  inkwell: boolean;
  colors: string[];
  rarity: string;
  strength?: number | null;
  willpower?: number | null;
  lore?: number | null;
  moveCost?: number | null;
  coreAllowed?: boolean;
  hasNonFoil?: boolean;
  hasFoil?: boolean;
  cardMarketUrl?: string | null;
  cardMarketProductId?: number | null;
  artists: string[];
  translations: Record<string, CreateCardTranslation>;
}

export async function getAdminCards(params?: {
  query?: string;
  setCode?: string;
  colors?: string[];
  rarity?: string;
  type?: string;
  isCustom?: boolean;
  page?: number;
  limit?: number;
}) {
  const paramsToSend: any = { ...params };
  if (params?.colors && params.colors.length > 0) {
    paramsToSend.colors = params.colors.join(',');
  }

  const response = await api.get<{ cards: AdminCard[]; pagination: Pagination }>(
    '/admin/cards',
    { params: paramsToSend }
  );
  return response.data;
}

export async function getAdminCardById(cardId: string) {
  const response = await api.get<AdminCardDetail>(`/admin/cards/${cardId}`);
  return response.data;
}

export async function createAdminCard(data: CreateCardData) {
  const response = await api.post('/admin/cards', data);
  return response.data;
}

export async function updateAdminCard(cardId: string, data: CreateCardData) {
  const response = await api.put(`/admin/cards/${cardId}`, data);
  return response.data;
}

export async function uploadAdminCardImage(cardId: string, language: string, file: File) {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('language', language);
  const response = await api.post(`/admin/cards/${cardId}/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteAdminCard(cardId: string, targetCardId?: string) {
  const response = await api.delete<{ message: string; migratedTo: string | null }>(`/admin/cards/${cardId}`, {
    data: targetCardId ? { targetCardId } : undefined,
  });
  return response.data;
}

export async function updateAdminCardMarket(cardId: string, data: { cardMarketUrl?: string | null; cardMarketProductId?: number | null }) {
  const response = await api.patch<{ id: string; cardMarketUrl: string | null; cardMarketProductId: number | null }>(
    `/admin/cards/${cardId}/cardmarket`,
    data
  );
  return response.data;
}

// ============================================
// ERRATA
// ============================================

export interface AdminErrataCardRef {
  id: string;
  setCode: string;
  number: number;
  variant: string | null;
  imageUrl: string;
  name: string;
  fullName: string;
}

export interface AdminErrata {
  id: string;
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  cards: AdminErrataCardRef[];
}

export interface UpsertErrataData {
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl?: string | null;
  notes?: string | null;
  cardIds: string[];
}

export async function getAdminErrata(params?: {
  language?: string;
  setCode?: string;
  colors?: string[];
  rarity?: string;
  type?: string;
  textType?: string;
  isOfficial?: boolean;
  gameplayImpact?: boolean;
  page?: number;
  limit?: number;
}) {
  const paramsToSend: any = { ...params };
  if (params?.colors && params.colors.length > 0) {
    paramsToSend.colors = params.colors.join(',');
  }

  const response = await api.get<{ errata: AdminErrata[]; pagination: Pagination }>(
    '/admin/errata',
    { params: paramsToSend }
  );
  return response.data;
}

export async function getAdminErrataById(id: string) {
  const response = await api.get<AdminErrata>(`/admin/errata/${id}`);
  return response.data;
}

export async function createAdminErrata(data: UpsertErrataData) {
  const response = await api.post<AdminErrata>('/admin/errata', data);
  return response.data;
}

export async function updateAdminErrata(id: string, data: UpsertErrataData) {
  const response = await api.put<AdminErrata>(`/admin/errata/${id}`, data);
  return response.data;
}

export async function deleteAdminErrata(id: string) {
  const response = await api.delete<{ message: string }>(`/admin/errata/${id}`);
  return response.data;
}

// ============================================
// REFERENCE DATA
// ============================================

export interface AdminSetTranslation {
  language: string;
  name: string;
}

export interface AdminSet {
  id: string;
  number: number;
  setCode: string;
  type: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  hasAllCards: boolean;
  coreAllowed: boolean;
  infinityAllowed: boolean;
  translations: Record<string, AdminSetTranslation>;
}

export interface AdminAbility {
  id: string;
  keyEn: string;
  translations: Record<string, string>;
}

export interface AdminSubtype {
  id: string;
  keyEn: string;
  translations: Record<string, string>;
}

export async function getRefDataArtists() {
  const response = await api.get<string[]>('/admin/refdata/artists');
  return response.data;
}

export async function getRefDataStories(language: string = 'en') {
  const response = await api.get<string[]>('/admin/refdata/stories', { params: { language } });
  return response.data;
}

export async function getRefDataSets() {
  const response = await api.get<AdminSet[]>('/admin/refdata/sets');
  return response.data;
}

export async function getRefDataAbilities() {
  const response = await api.get<AdminAbility[]>('/admin/refdata/abilities');
  return response.data;
}

export async function getRefDataSubtypes() {
  const response = await api.get<AdminSubtype[]>('/admin/refdata/subtypes');
  return response.data;
}

// ============================================
// CARDMARKET URL MODERATION
// ============================================

export type CardMarketUrlChangeStatus = 'PENDING' | 'APPROVED' | 'REVERTED';

export interface AdminCardMarketUrlChange {
  id: string;
  cardId: string;
  userId: string;
  oldUrl: string | null;
  newUrl: string | null;
  oldProductId: number | null;
  newProductId: number | null;
  status: CardMarketUrlChangeStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  card: {
    id: string;
    setCode: string;
    number: number;
    translations: Array<{
      fullName: string;
      thumbnailUrl: string | null;
      imageUrl: string;
    }>;
  };
  reviewedBy: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  } | null;
}

export interface CardMarketUrlChangeStats {
  total: number;
  pending: number;
  approvedToday: number;
  revertedToday: number;
}

export async function getCardMarketUrlChangeStats() {
  const response = await api.get<CardMarketUrlChangeStats>('/admin/cardmarket-url-changes/stats');
  return response.data;
}

export async function getCardMarketUrlChanges(params?: {
  status?: CardMarketUrlChangeStatus;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get<{
    changes: AdminCardMarketUrlChange[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/cardmarket-url-changes', { params });
  return response.data;
}

export async function approveCardMarketUrlChange(id: string) {
  const response = await api.put<{ message: string; change: AdminCardMarketUrlChange }>(
    `/admin/cardmarket-url-changes/${id}/approve`
  );
  return response.data;
}

export async function revertCardMarketUrlChange(id: string) {
  const response = await api.put<{ message: string; change: AdminCardMarketUrlChange }>(
    `/admin/cardmarket-url-changes/${id}/revert`
  );
  return response.data;
}

export async function toggleCardMarketBan(userId: string, banned: boolean) {
  const response = await api.patch(`/admin/users/${userId}/cardmarket-ban`, { banned });
  return response.data;
}
