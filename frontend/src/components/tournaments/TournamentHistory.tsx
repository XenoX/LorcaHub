import { useState } from 'react';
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
  Trophy,
  XCircle,
  Trash2,
  Pencil,
  Undo2,
  RefreshCw
} from 'lucide-react';
import { TournamentActionType } from '../../types/tournament.types';
import { formatDistanceToNow } from 'date-fns';
import { fr, enUS, de, it } from 'date-fns/locale';

interface TournamentHistoryProps {
  tournamentId: string;
}

export function TournamentHistory({ tournamentId }: TournamentHistoryProps) {
  const t = useTranslation();
  const { language } = useLanguage();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: history = [], isLoading, refetch } = useQuery({
    queryKey: ['tournament-history', tournamentId],
    queryFn: () => tournamentService.getHistory(tournamentId),
    staleTime: 0, // Always refetch on manual refresh
  });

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
      case TournamentActionType.MATCH_EDITED:
        return <Edit2 size={18} className="text-orange-400" />;
      case TournamentActionType.RESULT_REPORTED:
        return <Flag size={18} className="text-cyan-400" />;
      case TournamentActionType.RESULT_OVERRIDDEN:
        return <Ban size={18} className="text-red-400" />;
      case TournamentActionType.PLAYER_DROPPED:
        return <UserMinus size={18} className="text-gray-400" />;
      case TournamentActionType.TOURNAMENT_COMPLETED:
        return <Trophy size={18} className="text-amber-400" />;
      case TournamentActionType.TOURNAMENT_CANCELLED:
        return <XCircle size={18} className="text-red-400" />;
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
      case TournamentActionType.TOURNAMENT_COMPLETED:
        return t.tournaments.history.tournamentCompleted;
      case TournamentActionType.TOURNAMENT_CANCELLED:
        return t.tournaments.history.tournamentCancelled;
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

  return (
    <div className="space-y-4">
      {/* Refresh Button */}
      <div className="flex justify-end">
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition disabled:opacity-50"
        >
          <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
          {t.tournaments.admin.refreshHistory || 'Rafraîchir'}
        </button>
      </div>

      {/* History List */}
      <div className="space-y-3">
        {history.map((action) => (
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
