import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tournamentService } from '../../services/tournamentService';
import { useTranslation, useLanguage } from '../../i18n/LanguageContext';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Avatar } from '../common/Avatar';
import {
  Clock,
  PlayCircle,
  Plus,
  Eye,
  Edit2,
  Flag,
  Ban,
  UserMinus,
  UserPlus,
  Trophy,
  XCircle,
  Trash2,
  Pencil,
  Undo2,
  RefreshCw,
  Filter,
  ChevronDown,
  ChevronUp,
  Timer
} from 'lucide-react';
import { TournamentActionType } from '../../types/tournament.types';
import { formatDistanceToNow } from 'date-fns';
import { fr, enUS, de, it } from 'date-fns/locale';

// All action types for the filter
const ALL_ACTION_TYPES = Object.values(TournamentActionType);

interface TournamentHistoryProps {
  tournamentId: string;
}

export function TournamentHistory({ tournamentId }: TournamentHistoryProps) {
  const t = useTranslation();
  const { language } = useLanguage();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<Set<TournamentActionType>>(
    new Set(ALL_ACTION_TYPES)
  );

  const { data: history = [], isLoading, refetch } = useQuery({
    queryKey: ['tournament-history', tournamentId],
    queryFn: () => tournamentService.getHistory(tournamentId),
    staleTime: 0, // Always refetch on manual refresh
  });

  // Filter history based on selected types
  const filteredHistory = useMemo(() => {
    return history.filter((action) => selectedTypes.has(action.actionType));
  }, [history, selectedTypes]);

  const toggleType = (type: TournamentActionType) => {
    setSelectedTypes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(type)) {
        newSet.delete(type);
      } else {
        newSet.add(type);
      }
      return newSet;
    });
  };

  const selectAll = () => setSelectedTypes(new Set(ALL_ACTION_TYPES));
  const selectNone = () => setSelectedTypes(new Set());

  // Get short label for filter checkboxes
  const getFilterLabel = (type: TournamentActionType): string => {
    const labels: Record<TournamentActionType, string> = {
      [TournamentActionType.TOURNAMENT_CREATED]: t.tournaments.history.filterLabels?.created || 'Créé',
      [TournamentActionType.TOURNAMENT_UPDATED]: t.tournaments.history.filterLabels?.updated || 'Modifié',
      [TournamentActionType.TOURNAMENT_PUBLISHED]: t.tournaments.history.filterLabels?.published || 'Publié',
      [TournamentActionType.TOURNAMENT_STARTED]: t.tournaments.history.filterLabels?.started || 'Démarré',
      [TournamentActionType.TOURNAMENT_START_CANCELLED]: t.tournaments.history.filterLabels?.startCancelled || 'Démarrage annulé',
      [TournamentActionType.ROUND_GENERATED]: t.tournaments.history.filterLabels?.roundGenerated || 'Ronde générée',
      [TournamentActionType.ROUND_PUBLISHED]: t.tournaments.history.filterLabels?.roundPublished || 'Ronde publiée',
      [TournamentActionType.ROUND_DELETED]: t.tournaments.history.filterLabels?.roundDeleted || 'Ronde supprimée',
      [TournamentActionType.TIMER_STARTED]: t.tournaments.history.filterLabels?.timerStarted || 'Timer lancé',
      [TournamentActionType.MATCH_EDITED]: t.tournaments.history.filterLabels?.matchEdited || 'Match modifié',
      [TournamentActionType.RESULT_REPORTED]: t.tournaments.history.filterLabels?.resultReported || 'Résultat reporté',
      [TournamentActionType.RESULT_OVERRIDDEN]: t.tournaments.history.filterLabels?.resultOverridden || 'Résultat modifié',
      [TournamentActionType.PLAYER_DROPPED]: t.tournaments.history.filterLabels?.playerDropped || 'Joueur retiré',
      [TournamentActionType.PLAYER_UNDROPPED]: t.tournaments.history.filterLabels?.playerUndropped || 'Joueur réintégré',
      [TournamentActionType.TOURNAMENT_COMPLETED]: t.tournaments.history.filterLabels?.completed || 'Terminé',
      [TournamentActionType.TOURNAMENT_CANCELLED]: t.tournaments.history.filterLabels?.cancelled || 'Annulé',
      [TournamentActionType.TIME_EXTENSION_ADDED]: t.tournaments.history.filterLabels?.timeExtension || 'Extension de temps',
    };
    return labels[type] || type;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    // Keep the animation for at least 1 second
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  const getDateFnsLocale = () => {
    switch (language) {
      case 'fr': return fr;
      case 'en': return enUS;
      case 'de': return de;
      case 'it': return it;
      default: return enUS;
    }
  };

  const getActionIcon = (actionType: TournamentActionType) => {
    switch (actionType) {
      case TournamentActionType.TOURNAMENT_CREATED:
        return <Plus size={18} className="text-blue-400" />;
      case TournamentActionType.TOURNAMENT_UPDATED:
        return <Pencil size={18} className="text-blue-400" />;
      case TournamentActionType.TOURNAMENT_PUBLISHED:
        return <Eye size={18} className="text-green-400" />;
      case TournamentActionType.TOURNAMENT_STARTED:
        return <PlayCircle size={18} className="text-yellow-400" />;
      case TournamentActionType.TOURNAMENT_START_CANCELLED:
        return <Undo2 size={18} className="text-orange-400" />;
      case TournamentActionType.ROUND_GENERATED:
        return <Plus size={18} className="text-purple-400" />;
      case TournamentActionType.ROUND_PUBLISHED:
        return <Eye size={18} className="text-indigo-400" />;
      case TournamentActionType.ROUND_DELETED:
        return <Trash2 size={18} className="text-red-400" />;
      case TournamentActionType.TIMER_STARTED:
        return <Timer size={18} className="text-green-400" />;
      case TournamentActionType.MATCH_EDITED:
        return <Edit2 size={18} className="text-orange-400" />;
      case TournamentActionType.RESULT_REPORTED:
        return <Flag size={18} className="text-cyan-400" />;
      case TournamentActionType.RESULT_OVERRIDDEN:
        return <Ban size={18} className="text-red-400" />;
      case TournamentActionType.PLAYER_DROPPED:
        return <UserMinus size={18} className="text-gray-400" />;
      case TournamentActionType.PLAYER_UNDROPPED:
        return <UserPlus size={18} className="text-green-400" />;
      case TournamentActionType.TOURNAMENT_COMPLETED:
        return <Trophy size={18} className="text-amber-400" />;
      case TournamentActionType.TOURNAMENT_CANCELLED:
        return <XCircle size={18} className="text-red-400" />;
      case TournamentActionType.TIME_EXTENSION_ADDED:
        return <Timer size={18} className="text-purple-400" />;
      default:
        return <Clock size={18} className="text-gray-400" />;
    }
  };

  const getActionLabel = (actionType: TournamentActionType, actionData: any) => {
    const getPlayersLabel = (data: any) => {
      if (!data?.player1) return '';
      const player1Name = data.player1.name || t.tournaments.history.player1;
      const player2Name = data.player2?.name || t.tournaments.history.bye;
      return ` : ${player1Name} ${t.tournaments.history.vs} ${player2Name}`;
    };

    switch (actionType) {
      case TournamentActionType.TOURNAMENT_CREATED:
        return t.tournaments.history.tournamentCreated;
      case TournamentActionType.TOURNAMENT_UPDATED:
        return t.tournaments.history.tournamentUpdated;
      case TournamentActionType.TOURNAMENT_PUBLISHED:
        return t.tournaments.history.tournamentPublished;
      case TournamentActionType.TOURNAMENT_STARTED:
        return t.tournaments.history.tournamentStarted;
      case TournamentActionType.TOURNAMENT_START_CANCELLED:
        return t.tournaments.history.tournamentStartCancelled;
      case TournamentActionType.ROUND_GENERATED:
        return t.tournaments.history.roundGenerated.replace('{number}', String(actionData?.roundNumber || ''));
      case TournamentActionType.ROUND_PUBLISHED:
        return t.tournaments.history.roundPublished.replace('{number}', String(actionData?.roundNumber || ''));
      case TournamentActionType.ROUND_DELETED:
        return t.tournaments.history.roundDeleted
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{count}', String(actionData?.matchCount || 0))
          .replace('{plural}', (actionData?.matchCount > 1 ? 's' : ''));
      case TournamentActionType.TIMER_STARTED:
        return (t.tournaments.history.timerStarted || 'Timer lancé - Ronde {number}')
          .replace('{number}', String(actionData?.roundNumber || ''));
      case TournamentActionType.MATCH_EDITED:
        return t.tournaments.history.matchEdited.replace('{number}', String(actionData?.roundNumber || ''));
      case TournamentActionType.RESULT_REPORTED:
        return t.tournaments.history.resultReported
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{players}', getPlayersLabel(actionData));
      case TournamentActionType.RESULT_OVERRIDDEN:
        return t.tournaments.history.resultOverridden
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{players}', getPlayersLabel(actionData));
      case TournamentActionType.PLAYER_DROPPED:
        return t.tournaments.history.playerDropped
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{name}', actionData?.playerName || '');
      case TournamentActionType.PLAYER_UNDROPPED:
        return t.tournaments.history.playerUndropped
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{name}', actionData?.playerName || '');
      case TournamentActionType.TOURNAMENT_COMPLETED:
        return t.tournaments.history.tournamentCompleted;
      case TournamentActionType.TOURNAMENT_CANCELLED:
        return t.tournaments.history.tournamentCancelled;
      case TournamentActionType.TIME_EXTENSION_ADDED:
        return (t.tournaments.history.timeExtensionAdded || 'Extension de temps (+{minutes}min) - Ronde {number}')
          .replace('{minutes}', String(actionData?.minutes || 0))
          .replace('{number}', String(actionData?.roundNumber || ''))
          .replace('{players}', getPlayersLabel(actionData));
      default:
        return actionType;
    }
  };

  const getActionDetails = (actionType: TournamentActionType, actionData: any) => {
    if (!actionData) return null;

    switch (actionType) {
      case TournamentActionType.RESULT_REPORTED:
      case TournamentActionType.RESULT_OVERRIDDEN:
        return (
          <span className="text-xs text-gray-400">
            {actionData.resultType && `${t.tournaments.history.type}: ${actionData.resultType}`}
            {actionData.reason && ` - ${t.tournaments.history.reason}: ${actionData.reason}`}
          </span>
        );
      case TournamentActionType.TIME_EXTENSION_ADDED:
        return (
          <span className="text-xs text-gray-400">
            {actionData.player1?.name} vs {actionData.player2?.name || t.tournaments.history.bye}
            {actionData.totalExtension > actionData.minutes && ` (${t.tournaments.history.totalExtension || 'Total'}: +${actionData.totalExtension}min)`}
          </span>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="bg-gray-700 rounded-lg p-8 text-center">
        <Clock size={48} className="mx-auto mb-4 text-gray-500" />
        <p className="text-gray-400">{t.tournaments.history.noActions}</p>
      </div>
    );
  }

  const activeFiltersCount = selectedTypes.size;
  const allFiltersActive = activeFiltersCount === ALL_ACTION_TYPES.length;

  return (
    <div className="space-y-4">
      {/* Toolbar: Filter + Refresh */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
            showFilters || !allFiltersActive
              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
        >
          <Filter size={18} />
          {t.tournaments.history.filter || 'Filtrer'}
          {!allFiltersActive && (
            <span className="px-2 py-0.5 bg-white/20 rounded-full text-xs">
              {activeFiltersCount}/{ALL_ACTION_TYPES.length}
            </span>
          )}
          {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        <div className="flex items-center gap-3">
          {filteredHistory.length !== history.length && (
            <span className="text-sm text-gray-400">
              {filteredHistory.length} / {history.length}
            </span>
          )}
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition disabled:opacity-50"
          >
            <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
            {t.tournaments.admin.refreshHistory || 'Rafraîchir'}
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-300">
              {t.tournaments.history.filterByType || 'Filtrer par type d\'action'}
            </span>
            <div className="flex gap-2">
              <button
                onClick={selectAll}
                className="text-xs px-2 py-1 text-indigo-400 hover:text-indigo-300 transition"
              >
                {t.tournaments.history.selectAll || 'Tout'}
              </button>
              <span className="text-gray-600">|</span>
              <button
                onClick={selectNone}
                className="text-xs px-2 py-1 text-indigo-400 hover:text-indigo-300 transition"
              >
                {t.tournaments.history.selectNone || 'Aucun'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
            {ALL_ACTION_TYPES.map((type) => (
              <label
                key={type}
                className="flex items-center gap-2 cursor-pointer hover:bg-gray-700/50 rounded px-2 py-1.5 transition"
              >
                <input
                  type="checkbox"
                  checked={selectedTypes.has(type)}
                  onChange={() => toggleType(type)}
                  className="w-4 h-4 rounded border-gray-500 bg-gray-700 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-gray-800"
                />
                <span className="flex items-center gap-1.5 text-sm text-gray-300">
                  {getActionIcon(type)}
                  {getFilterLabel(type)}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* History List */}
      <div className="space-y-3">
        {filteredHistory.length === 0 ? (
          <div className="bg-gray-700 rounded-lg p-8 text-center">
            <Filter size={48} className="mx-auto mb-4 text-gray-500" />
            <p className="text-gray-400">{t.tournaments.history.noMatchingActions || 'Aucune action ne correspond aux filtres'}</p>
          </div>
        ) : filteredHistory.map((action) => (
        <div
          key={action.id}
          className="bg-gray-700 rounded-lg p-4 flex items-start gap-4 hover:bg-gray-600/50 transition-colors"
        >
          <div className="flex-shrink-0 mt-1">
            {getActionIcon(action.actionType)}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 mb-1">
              <div className="flex-1">
                <p className="text-white font-medium">
                  {getActionLabel(action.actionType, action.actionData)}
                </p>
                {getActionDetails(action.actionType, action.actionData)}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {action.user ? (
                  <>
                    <Avatar
                      src={action.user.avatar}
                      username={action.user.username || action.user.discordUsername}
                      size="sm"
                    />
                    <span className="text-sm text-gray-400 hidden sm:inline">
                      {action.user.username || action.user.discordUsername || 'Utilisateur'}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                      <span className="text-xs text-gray-400">🤖</span>
                    </div>
                    <span className="text-sm text-gray-400 hidden sm:inline">
                      {t.tournaments.history.system}
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(action.createdAt), {
                addSuffix: true,
                locale: getDateFnsLocale()
              })}
            </p>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
