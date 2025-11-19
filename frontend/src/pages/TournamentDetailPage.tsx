import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTranslation } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { MatchLoreCounter } from '../components/tournaments/MatchLoreCounter';
import {
  TournamentStatus,
  ParticipantRole,
  ParticipantStatus,
  TournamentPlayType,
  TournamentFormat,
  TournamentStructure
} from '../types/tournament.types';
import {
  Calendar,
  MapPin,
  Users,
  Trophy,
  DollarSign,
  Wifi,
  Store,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Info,
  ExternalLink,
  Printer,
  User,
  Gavel,
  Video,
  Hash,
  Target,
  LogOut,
  Flag,
  Edit2,
  Sparkles,
  Circle,
  Share2,
  Copy,
  Check,
  X,
  Eye,
  MessageSquare
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { formatTournamentDateWithTimezone } from '../utils/dateUtils';
import { slugify } from '../utils/slugUtils';
import { GoogleMap } from '../components/common/GoogleMap';
import { Avatar } from '../components/common/Avatar';
import { ColorIcons } from '../components/cards/ColorIcon';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { TournamentRegistrationModal } from '../components/tournaments/TournamentRegistrationModal';
import { RoundsView } from '../components/tournaments/RoundsView';
import { StandingsView } from '../components/tournaments/StandingsView';
import { ReportButton } from '../components/reports/ReportButton';
import { BracketView } from '../components/tournaments/BracketView';
import { Podium } from '../components/tournaments/Podium';
import { ResultModal } from '../components/tournaments/ResultModal';
import { MatchIncidentModal } from '../components/tournaments/MatchIncidentModal';
import { RoundTimer } from '../components/tournaments/RoundTimer';
import { DecklistViewModal } from '../components/tournaments/DecklistViewModal';
import { useTournamentSocket } from '../hooks/useTournamentSocket';

export function TournamentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  // Fetch tournament first to get its status
  const { data: tournament, isLoading, error } = useQuery({
    queryKey: ['tournament', id],
    queryFn: () => tournamentService.getTournamentById(id!),
    enabled: !!id,
  });

  // Connect to tournament Socket.io for real-time updates (skip if completed)
  useTournamentSocket(id, tournament?.status);
  const { language } = useLanguage();
  const t = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'rounds' | 'standings' | 'bracket'>('info');
  const [showDecklistModal, setShowDecklistModal] = useState(false);
  const [selectedTournamentDeckId, setSelectedTournamentDeckId] = useState<string | null>(null);
  const [selectedPlayerName, setSelectedPlayerName] = useState<string>('');

  // Check if Web Share API is available
  useEffect(() => {
    setCanShare(!!navigator.share);
  }, []);

  // Fetch broadcast message with fallback polling (WebSocket will handle real-time updates)
  const { data: broadcastMessage } = useQuery({
    queryKey: ['broadcastMessage', id],
    queryFn: () => tournamentService.getBroadcastMessage(id!),
    enabled: !!id && tournament?.status === TournamentStatus.ONGOING,
    refetchInterval: tournament?.status === TournamentStatus.ONGOING ? 120000 : false, // Fallback poll every 2 minutes
  });

  // Fetch standings (only for ONGOING or COMPLETED tournaments)
  // Fetch rounds (only for ONGOING or COMPLETED tournaments)
  // WebSocket handles real-time updates, polling is just fallback
  const { data: rounds = [] } = useQuery({
    queryKey: ['rounds', id],
    queryFn: () => tournamentService.getRounds(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
    refetchInterval: tournament?.status === TournamentStatus.ONGOING ? 120000 : false, // Fallback poll every 2 minutes
  });

  const { data: standings = [] } = useQuery({
    queryKey: ['standings', id],
    queryFn: () => tournamentService.getStandings(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
    refetchInterval: tournament?.status === TournamentStatus.ONGOING ? 120000 : false, // Fallback poll every 2 minutes
  });

  // Extract matches from rounds instead of a separate API call
  const matches = rounds.flatMap(round => round.matches || []);

  // Poll tournament status every 60 seconds if:
  // - Tournament is PUBLISHED
  // - Tournament starts today
  // - User is a participant
  useEffect(() => {
    if (!tournament || !user) return;

    const isPublished = tournament.status === TournamentStatus.PUBLISHED;
    const isParticipant = tournament.participants?.some(
      p => p.userId === user.id &&
           (p.status === ParticipantStatus.APPROVED ||
            p.status === ParticipantStatus.PENDING ||
            p.status === ParticipantStatus.WAITLISTED)
    );

    if (!isPublished || !isParticipant) return;

    // Check if tournament starts today
    const tournamentDate = new Date(tournament.startDate);
    const today = new Date();
    const isSameDay = tournamentDate.getDate() === today.getDate() &&
                      tournamentDate.getMonth() === today.getMonth() &&
                      tournamentDate.getFullYear() === today.getFullYear();

    if (!isSameDay) return;

    // Poll every 60 seconds
    const pollInterval = setInterval(async () => {
      try {
        const { status } = await tournamentService.getTournamentStatus(id!);
        if (status === TournamentStatus.ONGOING) {
          // Tournament has started, reload the page
          window.location.reload();
        }
      } catch (error) {
        console.error('Error polling tournament status:', error);
      }
    }, 60000); // 60 seconds

    return () => clearInterval(pollInterval);
  }, [tournament, user, id]);

  // Set default tab to "rounds" if tournament is ongoing and user is a participating player
  // If tournament is completed, keep default tab as "info" to show the podium
  useEffect(() => {
    if (tournament && user) {
      const isOngoing = tournament.status === TournamentStatus.ONGOING;

      const isParticipatingPlayer = tournament.participants?.some(
        p => p.userId === user.id &&
             p.role === ParticipantRole.PLAYER &&
             p.status === ParticipantStatus.APPROVED
      );

      if (isOngoing && isParticipatingPlayer) {
        setActiveTab('rounds');
      }
    }
  }, [tournament, user]);

  // Withdraw mutation
  const withdrawMutation = useMutation({
    mutationFn: () => tournamentService.withdrawFromTournament(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast(t.tournaments.detail.withdrawnSuccess, 'success');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.detail.withdrawnError, 'error');
    },
  });

  // Drop mutation (abandon tournament while ongoing)
  const dropMutation = useMutation({
    mutationFn: () => {
      const participantId = tournament?.userParticipation?.id;
      if (!participantId) throw new Error('Participant ID not found');
      return tournamentService.dropPlayer(id!, participantId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['standings', id] });
      showToast(t.tournaments.detail.droppedSuccess, 'success');
      setShowDropDialog(false);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.detail.droppedError, 'error');
    },
  });

  const getStatusBadge = (status: TournamentStatus) => {
    const badges = {
      [TournamentStatus.DRAFT]: { color: 'bg-gray-600', label: t.tournaments.statuses.draft },
      [TournamentStatus.PUBLISHED]: { color: 'bg-green-600', label: t.tournaments.statuses.published },
      [TournamentStatus.ONGOING]: { color: 'bg-blue-600', label: t.tournaments.statuses.ongoing },
      [TournamentStatus.COMPLETED]: { color: 'bg-purple-600', label: t.tournaments.statuses.completed },
      [TournamentStatus.CANCELLED]: { color: 'bg-red-600', label: t.tournaments.statuses.cancelled },
    };
    return badges[status] || { color: 'bg-gray-600', label: status };
  };

  const getParticipantStatusIcon = (status: ParticipantStatus) => {
    switch (status) {
      case ParticipantStatus.APPROVED:
        return <CheckCircle size={16} className="text-green-400" />;
      case ParticipantStatus.PENDING:
        return <Clock size={16} className="text-yellow-400" />;
      case ParticipantStatus.WAITLISTED:
        return <Clock size={16} className="text-orange-400" />;
      case ParticipantStatus.REJECTED:
        return <XCircle size={16} className="text-red-400" />;
      case ParticipantStatus.WITHDRAWN:
        return <XCircle size={16} className="text-gray-400" />;
      default:
        return null;
    }
  };

  const getParticipantRoleBadge = (role: ParticipantRole, isHeadJudge: boolean = false) => {
    switch (role) {
      case ParticipantRole.PLAYER:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-900/30 border border-green-600/50 text-green-300 rounded text-xs font-medium">
            <User size={12} />
            {t.tournaments.roles.player}
          </span>
        );
      case ParticipantRole.JUDGE:
        if (isHeadJudge) {
          return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-900/30 border border-amber-600/50 text-amber-300 rounded text-xs font-medium">
              <Gavel size={12} />
              {t.tournaments.roles.headJudge}
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-900/30 border border-red-600/50 text-red-300 rounded text-xs font-medium">
            <Gavel size={12} />
            {t.tournaments.roles.judge}
          </span>
        );
      case ParticipantRole.STREAMER:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-900/30 border border-purple-600/50 text-purple-300 rounded text-xs font-medium">
            <Video size={12} />
            {t.tournaments.roles.streamer}
          </span>
        );
      default:
        return <span className="text-sm text-gray-400">{role}</span>;
    }
  };

  const userParticipation = tournament?.userParticipation;
  const isRegistered = userParticipation &&
    userParticipation.status !== ParticipantStatus.WITHDRAWN &&
    userParticipation.status !== ParticipantStatus.REJECTED;

  // Check if user is an approved judge
  const isApprovedJudge = userParticipation &&
    userParticipation.role === ParticipantRole.JUDGE &&
    userParticipation.status === ParticipantStatus.APPROVED;

  // Can manage tournament settings (edit, publish, start, cancel)
  // Head Judge does NOT have these permissions
  const canManageTournament = tournament && user && (
    tournament.creatorId === user.id ||
    tournament.tournamentOrganizerId === user.id ||
    user.role === 'ADMIN'
  );

  // Can manage rounds and results (generate, publish, delete rounds, edit matches)
  // Head Judge and Judges do NOT have these permissions (read-only access)
  const canGenerateRounds = tournament && user && (
    tournament.creatorId === user.id ||
    tournament.tournamentOrganizerId === user.id ||
    user.role === 'ADMIN'
  );

  // Can access the admin page
  // Includes judges and head judge who can view and perform their specific actions
  const canAccessAdminPage = tournament && user && (
    tournament.creatorId === user.id ||
    tournament.tournamentOrganizerId === user.id ||
    tournament.headJudgeId === user.id ||
    user.role === 'ADMIN' ||
    isApprovedJudge
  );

  const handleRegister = () => {
    setShowRegistrationModal(true);
  };

  const handleWithdraw = () => {
    setShowWithdrawDialog(true);
  };

  const handleConfirmWithdraw = () => {
    withdrawMutation.mutate();
    setShowWithdrawDialog(false);
  };

  const handleCopyLink = async () => {
    const tournamentUrl = `${window.location.origin}/tournaments/${id}/${slugify(tournament?.name || '')}`;
    try {
      await navigator.clipboard.writeText(tournamentUrl);
      setLinkCopied(true);
      showToast(t.tournaments.detail.linkCopied, 'success');
      setTimeout(() => {
        setLinkCopied(false);
        setShowShareModal(false);
      }, 1000);
    } catch (err) {
      showToast(t.tournaments.detail.linkCopyError, 'error');
    }
  };

  const handleShareSocial = (platform: 'twitter' | 'facebook' | 'reddit' | 'discord') => {
    const tournamentUrl = `${window.location.origin}/tournaments/${id}/${slugify(tournament?.name || '')}`;
    const shareText = t.tournaments.detail.shareMessage.replace('{name}', tournament?.name || '');

    let shareUrl = '';
    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(tournamentUrl)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(tournamentUrl)}`;
        break;
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${encodeURIComponent(tournamentUrl)}&title=${encodeURIComponent(shareText)}`;
        break;
      case 'discord':
        // Discord doesn't have a direct share URL, just copy the link
        handleCopyLink();
        showToast(t.tournaments.detail.discordCopyMessage, 'success');
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleNativeShare = async () => {
    const tournamentUrl = `${window.location.origin}/tournaments/${id}/${slugify(tournament?.name || '')}`;
    const shareText = `Rejoignez-moi au tournoi ${tournament?.name} sur LorcaHub !`;

    try {
      await navigator.share({
        title: tournament?.name || 'Tournoi LorcaHub',
        text: shareText,
        url: tournamentUrl,
      });
    } catch (error) {
      // User cancelled or sharing failed
      console.error('Native share failed:', error);
    }
  };

  const handleViewDecklist = (tournamentDeckId: string, playerName: string) => {
    setSelectedTournamentDeckId(tournamentDeckId);
    setSelectedPlayerName(playerName);
    setShowDecklistModal(true);
  };

  const getTournamentImage = (tournament: any) => {
    if (tournament.imageUrl) {
      return tournament.imageUrl;
    }
    // Generate placeholder URL based on tournament name
    const encodedName = encodeURIComponent(tournament.name);
    return `https://placehold.co/800x400/1f2937/818cf8?text=${encodedName}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
            <p className="text-red-400 text-lg">Tournoi non trouvé</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const statusBadge = getStatusBadge(tournament.status);
  const approvedPlayers = tournament.participants?.filter(
    p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
  ).length || 0;

  // Build rich description for social media sharing
  const formattedDate = formatTournamentDateWithTimezone(tournament.startDate, tournament.timezone, tournament.playType === TournamentPlayType.REMOTE, language);
  const playTypeText = tournament.playType === TournamentPlayType.PHYSICAL ?
    (language === 'fr' ? 'Physique' : language === 'de' ? 'Physisch' : language === 'it' ? 'Fisico' : 'Physical') :
    (language === 'fr' ? 'En ligne' : language === 'de' ? 'Online' : language === 'it' ? 'Online' : 'Remote');

  const formatText = tournament.format === TournamentFormat.CORE ? 'CORE' : 'INFINITY';

  const locationText = tournament.playType === TournamentPlayType.PHYSICAL && tournament.location
    ? ` | ${tournament.location}`
    : '';

  const entryFeeText = tournament.entryFee && tournament.entryFee > 0
    ? ` | ${tournament.entryFee}€`
    : (language === 'fr' ? ' | Gratuit' : language === 'de' ? ' | Kostenlos' : language === 'it' ? ' | Gratuito' : ' | Free');

  const playersText = language === 'fr' ? 'joueurs' :
    language === 'de' ? 'Spieler' :
    language === 'it' ? 'giocatori' :
    'players';

  const richDescription = tournament.description
    ? `${tournament.description}\n\n${formatText} | ${playTypeText}${locationText} | ${formattedDate} | ${approvedPlayers}/${tournament.maxPlayers} ${playersText}${entryFeeText}`
    : `Tournoi Disney Lorcana ${formatText} - ${playTypeText}${locationText} | ${formattedDate} | ${approvedPlayers}/${tournament.maxPlayers} ${playersText}${entryFeeText}`;

  return (
    <>
      <SEO
        title={tournament.name}
        description={richDescription}
        path={`/tournaments/${id}`}
        image={tournament.imageUrl || undefined}
        type="article"
        keywords={[
          'tournoi lorcana',
          tournament.format.toLowerCase(),
          tournament.playType === TournamentPlayType.PHYSICAL ? 'physique' : 'en ligne',
          tournament.location || '',
        ].filter(Boolean)}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Back Button */}
          <button
            onClick={() => navigate('/tournaments')}
            className="text-gray-400 hover:text-white mb-4 flex items-center gap-2"
          >
            {t.tournaments.detail.backToTournaments}
          </button>

          {/* Draft Warning Banner */}
          {tournament.status === TournamentStatus.DRAFT && (
            <div className="bg-amber-900/30 border border-amber-700 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-amber-400 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-amber-200 text-sm">
                  {t.tournaments.detail.draftWarning}
                </p>
              </div>
            </div>
          )}

          {/* Tournament Image */}
          <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 mb-6">
            <div className="relative h-64 md:h-80 w-full overflow-hidden">
              <img
                src={getTournamentImage(tournament)}
                alt={tournament.name}
                className="w-full h-full object-cover"
                loading="lazy"
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  const encodedName = encodeURIComponent(tournament.name);
                  target.src = `https://placehold.co/800x400/1f2937/818cf8?text=${encodedName}`;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/50 to-transparent"></div>
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                  <div>
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{tournament.name}</h1>
                    <span className={`inline-block px-4 py-1 rounded-full text-sm font-semibold ${statusBadge.color} text-white`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => setShowShareModal(true)}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition flex items-center gap-2"
                    >
                      <Share2 size={18} />
                      {t.tournaments.detail.share}
                    </button>
                    {canAccessAdminPage && (
                      <button
                        onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/admin`)}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
                      >
                        {t.tournaments.detail.manageTournament}
                      </button>
                    )}
                    {user && tournament.status === TournamentStatus.PUBLISHED && !isRegistered && (
                      <button
                        onClick={handleRegister}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition"
                      >
                        {t.tournaments.detail.register}
                      </button>
                    )}
                    {isRegistered && tournament.status === TournamentStatus.PUBLISHED && (
                      <button
                        onClick={handleWithdraw}
                        disabled={withdrawMutation.isPending}
                        className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white border border-gray-600 rounded-lg font-medium transition disabled:opacity-50"
                      >
                        {t.tournaments.detail.withdraw}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Broadcast Message Banner */}
          {(() => {
            const currentMessage = tournament.status === TournamentStatus.ONGOING ? broadcastMessage : tournament.broadcastMessage;
            return currentMessage && (
              <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-6">
                <div className="flex items-start gap-3">
                  <MessageSquare className="text-blue-400 flex-shrink-0 mt-0.5" size={20} />
                  <div className="flex-1">
                    <p className="text-blue-300 font-semibold mb-1">
                      {t.tournaments.admin.broadcastMessage || 'Message de diffusion'}
                    </p>
                    <p className="text-blue-100 text-sm whitespace-pre-wrap">
                      {currentMessage}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Ma Participation - Only for approved players during ONGOING tournament */}
          {tournament.status === TournamentStatus.ONGOING &&
           user &&
           tournament.userParticipation?.role === ParticipantRole.PLAYER &&
           tournament.userParticipation?.status === ParticipantStatus.APPROVED && (
            (() => {
              const myStanding = standings.find(s => s.participant?.userId === user.id);
              const isDropped = myStanding?.isDropped || false;

              // Find current match for this player (PENDING or IN_PROGRESS in any published round)
              const myCurrentMatch = matches.find(m => {
                if (m.player1Id !== user.id && m.player2Id !== user.id) return false;
                if (m.status !== 'PENDING' && m.status !== 'IN_PROGRESS') return false;
                const matchRound = rounds.find(r => r.id === m.roundId);
                return matchRound?.isPublished;
              });

              // Find current published round based on player's current match, or fallback to last published round
              const currentRound = myCurrentMatch
                ? rounds.find(r => r.id === myCurrentMatch.roundId)
                : rounds
                    .filter(r => r.isPublished)
                    .sort((a, b) => b.roundNumber - a.roundNumber)[0];

              // Check for BYE match to show the BYE message
              const myByeMatch = currentRound ? matches.find(m =>
                (m.player1Id === user.id || m.player2Id === user.id) &&
                m.roundId === currentRound.id &&
                m.status === 'COMPLETED' &&
                m.isBye
              ) : undefined;

              // Check if player has any future matches (in any round, published or not)
              const hasFutureMatch = matches.some(m => {
                if (m.player1Id !== user.id && m.player2Id !== user.id) return false;
                const matchRound = rounds.find(r => r.id === m.roundId);
                return matchRound && matchRound.roundNumber > (currentRound?.roundNumber || 0);
              });

              // Find completed match in current round that can be contested
              const myCompletedMatch = currentRound ? matches.find(m =>
                (m.player1Id === user.id || m.player2Id === user.id) &&
                m.roundId === currentRound.id &&
                m.status === 'COMPLETED' &&
                !m.isBye
              ) : undefined;

              // Check if next round is published (if so, cannot contest anymore)
              const nextRound = currentRound ? rounds.find(r => r.roundNumber === currentRound.roundNumber + 1) : undefined;
              const canContestMatch = myCompletedMatch &&
                tournament.status === TournamentStatus.ONGOING &&
                (!nextRound || !nextRound.isPublished);

              // Check if player is eliminated (no match in an ELIMINATION round)
              // Exclude players with BYE matches or future matches - they are not eliminated
              const isEliminated = currentRound?.roundType === 'ELIMINATION' && !myCurrentMatch && !myByeMatch && !hasFutureMatch && !isDropped;

              // Check if current round is completed (all matches in the round are completed)
              const isRoundFullyCompleted = currentRound && matches
                .filter(m => m.roundId === currentRound.id)
                .every(m => m.status === 'COMPLETED');

              // Check if this is the last round of a Swiss tournament
              const isLastSwissRound = currentRound &&
                tournament.structure === TournamentStructure.SWISS &&
                tournament.numberOfRounds &&
                currentRound.roundNumber >= tournament.numberOfRounds;

              // Show "round completed" message when:
              // - Round is fully completed (all matches done)
              // - Player is not eliminated
              // - Either player has no active match OR player had a BYE (already completed)
              const isCurrentRoundCompleted = currentRound && isRoundFullyCompleted && !isEliminated;

              return (
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">{t.tournaments.detail.myParticipation}</h2>
                  </div>

                  {/* Eliminated message - Show when player is eliminated in an ELIMINATION round */}
                  {isEliminated && (
                    <div className="mb-6 p-4 rounded-lg border bg-blue-900/20 border-blue-500/50">
                      <div className="flex items-start gap-3">
                        <Trophy size={24} className="text-blue-400 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-blue-300 font-medium">
                            {t.tournaments.detail.tournamentFinishedTitle || 'Tournoi terminé'}
                          </p>
                          <p className="text-blue-200 text-sm mt-1">
                            {t.tournaments.detail.tournamentFinishedMessage || 'Votre tournoi est terminé. Merci d\'avoir participé !'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Round completed message - Show when round is done but next one isn't published */}
                  {isCurrentRoundCompleted && (
                    <div className="mb-6 p-4 rounded-lg border bg-blue-900/20 border-blue-500/50">
                      <div className="flex items-start gap-3">
                        <Info size={24} className="text-blue-400 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-blue-300 font-medium">
                            {t.tournaments.detail.roundCompletedTitle || 'Ronde terminée'}
                          </p>
                          <p className="text-blue-200 text-sm mt-1">
                            {isLastSwissRound
                              ? (t.tournaments.detail.lastRoundCompletedMessage || 'La dernière ronde est terminée. Veuillez attendre que l\'organisateur termine le tournoi.')
                              : (t.tournaments.detail.roundCompletedMessage || 'La ronde est terminée. Veuillez attendre que l\'organisateur lance la prochaine ronde.')
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BYE Match Info - Show when player has BYE but round is not completed */}
                  {myByeMatch && !isRoundFullyCompleted && !isDropped && (
                    <div className="mb-6 p-4 bg-green-900/20 border border-green-700 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="text-green-400 text-xl">✓</div>
                        <div className="flex-1">
                          <p className="text-green-300 font-medium">{t.tournaments.detail.byeMatchTitle || 'BYE - Victoire automatique'}</p>
                          <p className="text-green-200 text-sm mt-1">
                            {t.tournaments.detail.byeMatchMessage || 'Vous avez un BYE pour ce tour. Vous gagnez automatiquement et passez au tour suivant. Veuillez attendre le prochain match.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Completed Match with Contest Button - Show when match is completed and can be contested */}
                  {canContestMatch && myCompletedMatch && !isDropped && (
                    <div className="mb-6 p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Trophy size={20} className="text-green-400" />
                          {t.tournaments.detail.completedMatch || 'Match terminé'}
                        </h3>
                      </div>

                      {/* Players info */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={myCompletedMatch.player1?.avatar}
                            alt={myCompletedMatch.player1?.username || myCompletedMatch.player1?.discordUsername || ''}
                            size="md"
                          />
                          <div>
                            <p className="text-white font-medium">
                              {myCompletedMatch.player1?.username || myCompletedMatch.player1?.discordUsername}
                              {myCompletedMatch.player1Id === user.id && <span className="text-indigo-400 ml-2">{t.tournaments.detail.you}</span>}
                            </p>
                            {myCompletedMatch.winnerId === myCompletedMatch.player1Id && (
                              <span className="text-green-400 text-sm flex items-center gap-1">
                                <Trophy size={14} /> {t.tournaments.detail.winner || 'Vainqueur'}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-gray-400 text-xl font-bold">{t.tournaments.detail.vs}</span>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-white font-medium">
                              {myCompletedMatch.player2Id === user.id && <span className="text-indigo-400 mr-2">{t.tournaments.detail.you}</span>}
                              {myCompletedMatch.player2?.username || myCompletedMatch.player2?.discordUsername}
                            </p>
                            {myCompletedMatch.winnerId === myCompletedMatch.player2Id && (
                              <span className="text-green-400 text-sm flex items-center gap-1 justify-end">
                                <Trophy size={14} /> {t.tournaments.detail.winner || 'Vainqueur'}
                              </span>
                            )}
                          </div>
                          <Avatar
                            src={myCompletedMatch.player2?.avatar}
                            alt={myCompletedMatch.player2?.username || myCompletedMatch.player2?.discordUsername || ''}
                            size="md"
                          />
                        </div>
                      </div>

                      {/* Contest Button */}
                      <button
                        onClick={() => {
                          setSelectedMatch(myCompletedMatch);
                          setShowIncidentModal(true);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
                      >
                        <Flag size={18} />
                        {t.tournaments.detail.contestResult || 'Contester le résultat'}
                      </button>
                    </div>
                  )}

                  {/* Timer - Only show if round has duration and match is active (not BYE) */}
                  {currentRound && tournament.roundDurationMinutes && myCurrentMatch && !isRoundFullyCompleted && (
                    <div className="mb-6">
                      <RoundTimer
                        tournament={tournament as any}
                        round={currentRound}
                      />
                    </div>
                  )}

                  {/* Current Match - Only show for active matches (PENDING/IN_PROGRESS) */}
                  {myCurrentMatch && !isDropped && (
                    <div className="mb-6 p-4 bg-gray-700/50 rounded-lg border border-indigo-500/30">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Trophy size={20} className="text-indigo-400" />
                          {t.tournaments.detail.currentMatch.replace('{round}', myCurrentMatch.round?.roundNumber.toString() || '')}
                          {myCurrentMatch.tableNumber && (
                            <span className="text-sm text-gray-400">• {t.tournaments.detail.table} {myCurrentMatch.tableNumber}</span>
                          )}
                        </h3>
                      </div>

                      {/* Players info */}
                      {(
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={myCurrentMatch.player1?.avatar}
                              alt={myCurrentMatch.player1?.username || myCurrentMatch.player1?.discordUsername || ''}
                              size="md"
                            />
                            <button
                              onClick={() => navigate(`/profile/${myCurrentMatch.player1Id}`)}
                              className="text-white font-medium hover:text-indigo-400 transition-colors"
                            >
                              {myCurrentMatch.player1?.username || myCurrentMatch.player1?.discordUsername}
                              {myCurrentMatch.player1Id === user.id && <span className="text-indigo-400 ml-2">{t.tournaments.detail.you}</span>}
                            </button>
                          </div>
                          <span className="text-gray-400 text-xl font-bold">{t.tournaments.detail.vs}</span>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => navigate(`/profile/${myCurrentMatch.player2Id}`)}
                              className="text-white font-medium hover:text-indigo-400 transition-colors"
                            >
                              {myCurrentMatch.player2Id === user.id && <span className="text-indigo-400 mr-2">{t.tournaments.detail.you}</span>}
                              {myCurrentMatch.player2?.username || myCurrentMatch.player2?.discordUsername}
                            </button>
                            <Avatar
                              src={myCurrentMatch.player2?.avatar}
                              alt={myCurrentMatch.player2?.username || myCurrentMatch.player2?.discordUsername || ''}
                              size="md"
                            />
                          </div>
                        </div>
                      )}

                      {/* Action Buttons - Hidden for BYE matches */}
                      {!myCurrentMatch.isBye && (
                        <div className="flex gap-3 mb-4">
                          <button
                            onClick={() => {
                              setSelectedMatch(myCurrentMatch);
                              setShowResultModal(true);
                            }}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                          >
                            <Edit2 size={18} />
                            {t.tournaments.detail.reportResult}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMatch(myCurrentMatch);
                              setShowIncidentModal(true);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
                          >
                            <Flag size={18} />
                            {t.tournaments.detail.callJudge}
                          </button>
                        </div>
                      )}

                      {/* Lore Counter - Show for PENDING and IN_PROGRESS matches */}
                      {(myCurrentMatch.status === 'PENDING' || myCurrentMatch.status === 'IN_PROGRESS') && !myCurrentMatch.isBye && myCurrentMatch.player1 && myCurrentMatch.player2 && (
                        <MatchLoreCounter
                          tournamentId={tournament.id}
                          matchId={myCurrentMatch.id}
                          player1Id={myCurrentMatch.player1Id!}
                          currentUserId={user.id}
                          player1Lore={myCurrentMatch.player1Lore || 0}
                          player2Lore={myCurrentMatch.player2Lore || 0}
                          player1Name={myCurrentMatch.player1.username || myCurrentMatch.player1.discordUsername || 'Player 1'}
                          player2Name={myCurrentMatch.player2.username || myCurrentMatch.player2.discordUsername || 'Player 2'}
                        />
                      )}
                    </div>
                  )}

                  {/* Player Stats - Hide if eliminated */}
                  {!isEliminated && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Player Info */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={user.avatar}
                              alt={user.username || user.discordUsername || 'Player'}
                              size="md"
                            />
                            <div>
                              <p className="text-white font-medium">
                                {user.username || user.discordUsername}
                              </p>
                              <p className="text-sm text-gray-400">
                                {isDropped ? (
                                  <span className="text-red-400">
                                    {myStanding?.droppedAfterRound
                                      ? t.tournaments.detail.droppedAfterRound.replace('{round}', myStanding.droppedAfterRound.toString())
                                      : t.tournaments.detail.dropped
                                    }
                                  </span>
                                ) : (
                                  <span className="text-green-400">{t.tournaments.detail.active}</span>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Deck Info */}
                          {tournament.requireDeckRegistration && tournament.userParticipation?.deck && (
                            <div className="p-3 bg-gray-900/50 rounded-lg">
                              <p className="text-xs text-gray-400 mb-1">{t.tournaments.detail.registeredDeck}</p>
                              <p className="text-white font-medium">{tournament.userParticipation.deck.name}</p>
                            </div>
                          )}
                        </div>

                        {/* Stats */}
                        <div className="space-y-3">
                          {myStanding && (
                            <>
                              {/* Don't show Match Points for SE-only tournaments */}
                              {tournament.structure !== TournamentStructure.SINGLE_ELIMINATION && (
                                <div className="p-3 bg-gray-900/50 rounded-lg">
                                  <p className="text-xs text-gray-400 mb-1">
                                    {t.tournaments.detail.matchPoints}
                                    {tournament.structure === TournamentStructure.HYBRID && (
                                      <span className="ml-1 text-gray-500">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</span>
                                    )}
                                  </p>
                                  <p className="text-2xl font-bold text-white">{myStanding.matchPoints}</p>
                                </div>
                              )}
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 bg-gray-900/50 rounded-lg">
                                  <p className="text-xs text-gray-400 mb-1">
                                    {t.tournaments.detail.matches} ({tournament.structure === TournamentStructure.SINGLE_ELIMINATION ? t.tournaments.detail.wl : t.tournaments.detail.wld})
                                    {tournament.structure === TournamentStructure.HYBRID && (
                                      <span className="ml-1 text-gray-500">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</span>
                                    )}
                                  </p>
                                  <p className="text-white font-medium">
                                    {tournament.structure === TournamentStructure.SINGLE_ELIMINATION
                                      ? (() => {
                                          // For SE, calculate from actual matches
                                          const myMatches = matches.filter(m =>
                                            (m.player1Id === user.id || m.player2Id === user.id) &&
                                            m.status === 'COMPLETED' &&
                                            !m.isBye
                                          );
                                          const wins = myMatches.filter(m => m.winnerId === user.id).length;
                                          const losses = myMatches.filter(m => m.winnerId && m.winnerId !== user.id).length;
                                          return `${wins}-${losses}`;
                                        })()
                                      : `${myStanding.matchWins}-${myStanding.matchLosses}-${myStanding.matchDraws}`
                                    }
                                  </p>
                                </div>
                                <div className="p-3 bg-gray-900/50 rounded-lg">
                                  <p className="text-xs text-gray-400 mb-1">
                                    {t.tournaments.detail.games} ({t.tournaments.detail.wl})
                                    {tournament.structure === TournamentStructure.HYBRID && (
                                      <span className="ml-1 text-gray-500">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</span>
                                    )}
                                  </p>
                                  <p className="text-white font-medium">
                                    {tournament.structure === TournamentStructure.SINGLE_ELIMINATION
                                      ? (() => {
                                          // For SE, calculate game stats from elimination matches
                                          const myMatches = matches.filter(m =>
                                            (m.player1Id === user.id || m.player2Id === user.id) &&
                                            m.status === 'COMPLETED' &&
                                            !m.isBye
                                          );
                                          let gWins = 0;
                                          let gLosses = 0;
                                          myMatches.forEach(m => {
                                            const result = m.resultType;
                                            if (!result) return;
                                            const isWinner = m.winnerId === user.id;
                                            // Parse result type (e.g., WIN_2_1)
                                            // resultType is always from winner's perspective
                                            const match = result.match(/WIN_(\d+)_(\d+)/);
                                            if (match) {
                                              const [, winnerGames, loserGames] = match;
                                              if (isWinner) {
                                                gWins += parseInt(winnerGames);
                                                gLosses += parseInt(loserGames);
                                              } else {
                                                gWins += parseInt(loserGames);
                                                gLosses += parseInt(winnerGames);
                                              }
                                            }
                                          });
                                          return `${gWins}-${gLosses}`;
                                        })()
                                      : `${myStanding.gameWins}-${myStanding.gameLosses}`
                                    }
                                  </p>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Drop Button */}
                      {!isDropped && (
                        <div className="mt-6 pt-6 border-t border-gray-700">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-white font-medium">{t.tournaments.detail.dropTournament}</p>
                              <p className="text-sm text-gray-400 mt-1">
                                {t.tournaments.detail.dropDescription}
                              </p>
                            </div>
                            <button
                              onClick={() => setShowDropDialog(true)}
                              className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700/50 rounded-lg text-sm font-normal transition-colors"
                            >
                              <LogOut size={16} />
                              {t.tournaments.detail.dropButton}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()
          )}

          {/* Tabs (for ONGOING or COMPLETED tournaments) */}
          {(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 mb-6">
              <div className="flex border-b border-gray-700">
                <button
                  onClick={() => setActiveTab('info')}
                  className={`px-6 py-4 font-semibold transition-colors ${
                    activeTab === 'info'
                      ? 'text-white border-b-2 border-indigo-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {t.tournaments.detail.infoTab}
                </button>
                <button
                  onClick={() => setActiveTab('rounds')}
                  className={`px-6 py-4 font-semibold transition-colors ${
                    activeTab === 'rounds'
                      ? 'text-white border-b-2 border-indigo-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {t.tournaments.detail.roundsTab}
                </button>
                {/* Bracket tab for SE/Hybrid tournaments */}
                {(tournament.structure === TournamentStructure.SINGLE_ELIMINATION ||
                  (tournament.structure === TournamentStructure.HYBRID && rounds.some(r => r.roundType === 'ELIMINATION'))) && (
                  <button
                    onClick={() => setActiveTab('bracket')}
                    className={`px-6 py-4 font-semibold transition-colors ${
                      activeTab === 'bracket'
                        ? 'text-white border-b-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {t.tournaments.detail.bracketTab || 'Bracket'}
                  </button>
                )}
                {/* Hide standings tab for SE-only tournaments until completed */}
                {!(tournament.structure === TournamentStructure.SINGLE_ELIMINATION && tournament.status !== TournamentStatus.COMPLETED) && (
                  <button
                    onClick={() => setActiveTab('standings')}
                    className={`px-6 py-4 font-semibold transition-colors ${
                      activeTab === 'standings'
                        ? 'text-white border-b-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {t.tournaments.detail.standingsTab}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Rounds Tab Content */}
          {activeTab === 'rounds' && (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
              <RoundsView
                tournament={tournament}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                canManage={canManageTournament || false}
                canGenerateRounds={canGenerateRounds || false}
              />
            </div>
          )}

          {/* Bracket Tab Content */}
          {activeTab === 'bracket' && (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
              {rounds.some(r => r.roundType === 'ELIMINATION' && r.isPublished) ? (
                <BracketView
                  rounds={rounds}
                  matches={matches}
                  canManage={canManageTournament || false}
                  currentUserId={user?.id}
                />
              ) : (
                <div className="text-center py-12">
                  <Trophy size={48} className="mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400 text-lg mb-2">{t.tournaments.bracket.notStartedYet || 'Le bracket sera disponible une fois la première ronde lancée'}</p>
                  <p className="text-gray-500 text-sm">{t.tournaments.bracket.waitForOrganizer || 'Veuillez attendre que l\'organisateur lance la première ronde d\'élimination.'}</p>
                </div>
              )}
            </div>
          )}

          {/* Standings Tab Content - Hide for SE-only tournaments until completed */}
          {activeTab === 'standings' &&
           (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) &&
           !(tournament.structure === TournamentStructure.SINGLE_ELIMINATION && tournament.status !== TournamentStatus.COMPLETED) && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
              <h2 className="text-2xl font-bold text-white mb-6">{t.tournaments.detail.tournamentStandings}</h2>
              {rounds.some(r => r.isPublished) ? (
                <StandingsView
                  standings={standings}
                  tournamentStatus={tournament.status}
                  tournamentStructure={tournament.structure}
                  onViewDecklist={handleViewDecklist}
                  showDecklistButton={tournament.status === TournamentStatus.COMPLETED && tournament.requireDeckRegistration}
                />
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-400 text-lg">
                    {t.tournaments.detail.noPublishedRounds || 'Aucune ronde publiée pour le moment.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Info Tab Content (or default for non-ONGOING/COMPLETED tournaments) */}
          {(activeTab === 'info' || (tournament.status !== TournamentStatus.ONGOING && tournament.status !== TournamentStatus.COMPLETED)) && (
            <>
              {/* Podium - Only show when tournament is completed */}
              {tournament.status === TournamentStatus.COMPLETED && standings.length > 0 && (
                <Podium standings={standings} tournamentStructure={tournament.structure} />
              )}

          {/* Main Content Grid: Info on left, Map on right (large screens) */}
          <div className={`grid gap-6 mb-6 ${
            tournament.playType === TournamentPlayType.PHYSICAL &&
            tournament.location &&
            !tournament.location.startsWith('http://') &&
            !tournament.location.startsWith('https://')
              ? 'grid-cols-1 xl:grid-cols-[2fr_1fr]'
              : 'grid-cols-1'
          }`}>
            {/* Tournament Info */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                {/* Tournament Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-300">
              <div className="flex items-center gap-3">
                <Calendar size={20} className="text-purple-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.startDate}</p>
                  {(() => {
                    const dateInfo = formatTournamentDateWithTimezone(
                      tournament.startDate,
                      tournament.timezone,
                      tournament.playType === TournamentPlayType.REMOTE,
                      language
                    );
                    return (
                      <>
                        <p className="font-semibold">{dateInfo.primary}</p>
                        {dateInfo.secondary && (
                          <p className="text-xs text-gray-400">{dateInfo.secondary}</p>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {tournament.endDate && (
                <div className="flex items-center gap-3">
                  <Calendar size={20} className="text-purple-400" />
                  <div>
                    <p className="text-sm text-gray-400">{t.tournaments.detail.endDate}</p>
                    {(() => {
                      const dateInfo = formatTournamentDateWithTimezone(
                        tournament.endDate,
                        tournament.timezone,
                        tournament.playType === TournamentPlayType.REMOTE,
                        language
                      );
                      return (
                        <>
                          <p className="font-semibold">{dateInfo.primary}</p>
                          {dateInfo.secondary && (
                            <p className="text-xs text-gray-400">{dateInfo.secondary}</p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                {tournament.format === TournamentFormat.INFINITY ? (
                  <Sparkles size={20} className="text-purple-400" />
                ) : (
                  <Circle size={20} className="text-blue-400" />
                )}
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.format}</p>
                  <p className="font-semibold">{tournament.format}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {tournament.playType === TournamentPlayType.REMOTE ? (
                  <Wifi size={20} className="text-blue-400" />
                ) : (
                  <Store size={20} className="text-green-400" />
                )}
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.type}</p>
                  <p className="font-semibold">
                    {tournament.playType === TournamentPlayType.REMOTE ? t.tournaments.detail.typeRemote : t.tournaments.detail.typePhysical}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Target size={20} className="text-purple-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.matchFormat}</p>
                  <p className="font-semibold">
                    {tournament.matchFormat === 'BO1' ? t.tournaments.detail.bestOf1 : tournament.matchFormat === 'BO3' ? t.tournaments.detail.bestOf3 : t.tournaments.detail.bestOf5}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Trophy size={20} className="text-yellow-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.structure || 'Structure'}</p>
                  <p className="font-semibold">
                    {tournament.structure === TournamentStructure.SWISS && (t.tournaments.form.structureSwiss || 'Swiss Rounds')}
                    {tournament.structure === TournamentStructure.SINGLE_ELIMINATION && (t.tournaments.form.structureSingleElimination || 'Single Elimination')}
                    {tournament.structure === TournamentStructure.HYBRID && (t.tournaments.form.structureHybrid || 'Hybrid (Swiss + Top Cut)')}
                  </p>
                  {tournament.structure === TournamentStructure.HYBRID && tournament.topCutSize && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Top {tournament.topCutSize} {t.tournaments.detail.topCutPlayers || 'players'}
                      {tournament.topCutMatchFormat && tournament.topCutMatchFormat !== tournament.matchFormat && (
                        <span> • {tournament.topCutMatchFormat === 'BO1' ? t.tournaments.detail.bestOf1 : tournament.topCutMatchFormat === 'BO3' ? t.tournaments.detail.bestOf3 : t.tournaments.detail.bestOf5}</span>
                      )}
                    </p>
                  )}
                </div>
              </div>

              {(tournament.structure === TournamentStructure.SWISS || tournament.structure === TournamentStructure.HYBRID) && (
              <div className="flex items-center gap-3">
                <Hash size={20} className="text-pink-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.rounds}</p>
                  <p className="font-semibold">
                    {(() => {
                      if (tournament.numberOfRounds) return tournament.numberOfRounds;
                      // Swiss system default calculation
                      const playerCount = tournament.maxPlayers;
                      if (playerCount <= 8) return 3;
                      if (playerCount <= 16) return 4;
                      if (playerCount <= 32) return 5;
                      if (playerCount <= 64) return 6;
                      if (playerCount <= 128) return 7;
                      if (playerCount <= 226) return 8;
                      return 9;
                    })()}
                  </p>
                  {!tournament.numberOfRounds && (
                    <p className="text-xs text-gray-500 italic mt-0.5">
                      {t.tournaments.detail.roundsFlexible}
                    </p>
                  )}
                </div>
              </div>
              )}

              {tournament.roundDurationMinutes && (
                <div className="flex items-center gap-3">
                  <Clock size={20} className="text-amber-400" />
                  <div>
                    <p className="text-sm text-gray-400">{t.tournaments.detail.roundDuration}</p>
                    <p className="font-semibold">{tournament.roundDurationMinutes} {t.tournaments.detail.minutes}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Users size={20} className="text-cyan-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.participants}</p>
                  <p className="font-semibold">{approvedPlayers} / {tournament.maxPlayers}</p>
                  {(() => {
                    const waitlistCapacity = Math.ceil(tournament.maxPlayers * 0.25);
                    return (
                      <p className="text-xs text-gray-400">
                        {waitlistCapacity} {waitlistCapacity > 1 ? t.tournaments.detail.spots : t.tournaments.detail.spot} {t.tournaments.detail.waitlist}
                      </p>
                    );
                  })()}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Printer size={20} className="text-indigo-400" />
                <div>
                  <p className="text-sm text-gray-400">{t.tournaments.detail.proxies}</p>
                  <p className="font-semibold">
                    {tournament.proxiesAllowed ? t.tournaments.detail.allowed : t.tournaments.detail.forbidden}
                  </p>
                </div>
              </div>

              {tournament.entryFee && tournament.entryFee > 0 && (
                <div className="flex items-center gap-3">
                  <DollarSign size={20} className="text-yellow-400" />
                  <div>
                    <p className="text-sm text-gray-400">{t.tournaments.detail.entryFee}</p>
                    <p className="font-semibold">{tournament.entryFee}€</p>
                  </div>
                </div>
              )}

              {tournament.location && (
                <div className="flex items-center gap-3 md:col-span-2">
                  <MapPin size={20} className="text-red-400" />
                  <div>
                    <p className="text-sm text-gray-400">{t.tournaments.detail.location}</p>
                    {tournament.location.startsWith('http://') || tournament.location.startsWith('https://') ? (
                      <a
                        href={tournament.location}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-red-400 hover:text-red-300 hover:underline inline-flex items-center gap-1"
                      >
                        {tournament.location}
                        <ExternalLink size={16} className="flex-shrink-0" />
                      </a>
                    ) : (
                      <p className="font-semibold">{tournament.location}</p>
                    )}
                  </div>
                </div>
              )}

              {tournament.streamUrl && (
                <div className="flex items-center gap-3 md:col-span-2">
                  <ExternalLink size={20} className="text-pink-400" />
                  <div>
                    <p className="text-sm text-gray-400">{t.tournaments.detail.streamUrl}</p>
                    <a
                      href={tournament.streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-pink-400 hover:text-pink-300 hover:underline"
                    >
                      {t.tournaments.detail.watchStream}
                    </a>
                  </div>
                </div>
              )}
                </div>
            </div>

            {/* Right Column: Google Map (Large screens only) */}
            {tournament.playType === TournamentPlayType.PHYSICAL &&
              tournament.location &&
              !tournament.location.startsWith('http://') &&
              !tournament.location.startsWith('https://') && (
                <div className="hidden xl:block">
                  <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 h-full flex flex-col">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <MapPin size={24} className="text-red-400" />
                      {t.tournaments.detail.locationTitle}
                    </h2>
                    <div className="flex-1">
                      <GoogleMap address={tournament.location} className="h-full" />
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Description - Full width */}
          {tournament.description && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
              <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.detail.description}</h2>
              <div
                className="text-gray-300 prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: tournament.description }}
              />
              {/* Report button - shown when not creator */}
              {user && tournament.creatorId !== user.id && (
                <div className="mt-4">
                  <ReportButton
                    resourceType="TOURNAMENT"
                    resourceId={tournament.id}
                    resourceName={tournament.name}
                  />
                </div>
              )}
            </div>
          )}

          {/* Google Map for Mobile - Only for physical tournaments with address */}
          {tournament.playType === TournamentPlayType.PHYSICAL &&
            tournament.location &&
            !tournament.location.startsWith('http://') &&
            !tournament.location.startsWith('https://') && (
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 xl:hidden mb-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <MapPin size={24} className="text-red-400" />
                  {t.tournaments.detail.locationTitle}
                </h2>
                <GoogleMap address={tournament.location} className="h-80" />
              </div>
            )}

          {/* Tournament Staff Info - Grid Layout on Desktop */}
          <div className={`grid grid-cols-1 gap-6 mb-6 ${
            tournament.tournamentOrganizer && tournament.headJudge
              ? 'lg:grid-cols-3'
              : tournament.tournamentOrganizer || tournament.headJudge
              ? 'lg:grid-cols-2'
              : 'lg:grid-cols-1'
          }`}>
            {/* Organizer Info */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-xl font-bold text-white mb-4">
                {tournament.tournamentOrganizer ? t.tournaments.detail.creator : t.tournaments.detail.organizer}
              </h2>
              <div className="flex items-center gap-4">
                <User size={48} className="text-purple-400" />
                <div>
                  <p className="text-lg font-semibold text-white">
                    {tournament.organizedBy || tournament.creator.username || tournament.creator.discordUsername || 'Unknown'}
                  </p>
                  {tournament.organizedBy && (
                    <p className="text-sm text-gray-400">
                      {t.tournaments.detail.createdBy} {tournament.creator.username || tournament.creator.discordUsername}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Tournament Organizer Info */}
            {tournament.tournamentOrganizer && (
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.detail.tournamentOrganizer}</h2>
                <div className="flex items-center gap-4">
                  <Trophy size={48} className="text-blue-400" />
                  <div>
                    <p className="text-lg font-semibold text-white">
                      {tournament.tournamentOrganizer.username || tournament.tournamentOrganizer.discordUsername || 'Unknown'}
                    </p>
                    <p className="text-sm text-gray-400">
                      {t.tournaments.detail.organizationManager}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Head Judge Info */}
            {tournament.headJudge && (
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.detail.headJudge}</h2>
                <div className="flex items-center gap-4">
                  <Gavel size={48} className="text-amber-400" />
                  <div>
                    <p className="text-lg font-semibold text-white">
                      {tournament.headJudge.username || tournament.headJudge.discordUsername || 'Unknown'}
                    </p>
                    <p className="text-sm text-gray-400">
                      {t.tournaments.detail.chiefJudge}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Participants List */}
          {tournament.participants && tournament.participants.length > 0 && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.detail.participantsList}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {tournament.participants
                  .filter(p =>
                    p.status === ParticipantStatus.APPROVED ||
                    p.status === ParticipantStatus.PENDING ||
                    p.status === ParticipantStatus.WAITLISTED
                  )
                  .map((participant) => {
                    const isCurrentUser = user?.id === participant.userId;
                    const isPending = participant.status === ParticipantStatus.PENDING;
                    const isWaitlisted = participant.status === ParticipantStatus.WAITLISTED;
                    const isHeadJudge = tournament.headJudgeId === participant.userId && participant.role === ParticipantRole.JUDGE;

                    // Check if player is dropped (only for ongoing/completed tournaments)
                    const playerStanding = participant.role === ParticipantRole.PLAYER
                      ? standings.find(s => s.participantId === participant.id)
                      : null;
                    const isDropped = playerStanding?.isDropped || false;

                    return (
                      <div
                        key={participant.id}
                        className={`flex items-center justify-between rounded-lg p-4 ${
                          isPending
                            ? 'bg-yellow-900/20 border border-yellow-800'
                            : isWaitlisted
                            ? 'bg-orange-900/20 border border-orange-800'
                            : isDropped
                            ? 'bg-red-900/20 border border-red-800 opacity-70'
                            : 'bg-gray-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={participant.user.avatar}
                            username={participant.user.username || participant.user.discordUsername}
                            size="md"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => navigate(`/profile/${participant.userId}`)}
                                className="text-white font-semibold hover:text-indigo-400 transition-colors text-left"
                              >
                                {participant.user.username || participant.user.discordUsername || 'Unknown'}
                                {isCurrentUser && <span className="text-xs text-purple-400 ml-2">{t.tournaments.detail.you}</span>}
                              </button>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {getParticipantRoleBadge(participant.role, isHeadJudge)}
                              {isPending && (
                                <span className="text-xs px-2 py-0.5 bg-yellow-600 text-white rounded">
                                  {t.tournaments.detail.pendingApproval}
                                </span>
                              )}
                              {isWaitlisted && (
                                <span className="text-xs px-2 py-0.5 bg-orange-600 text-white rounded">
                                  {t.tournaments.detail.waitlistedStatus}
                                </span>
                              )}
                              {isDropped && (
                                <span className="text-xs px-2 py-0.5 bg-red-600 text-white rounded flex items-center gap-1">
                                  <LogOut size={12} />
                                  {t.tournaments.detail.droppedStatus || 'Abandon'}
                                  {playerStanding?.droppedAfterRound !== null && playerStanding?.droppedAfterRound !== undefined && ` (R${playerStanding.droppedAfterRound})`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {/* Show decklist button for completed tournaments with deck requirement */}
                          {tournament?.status === TournamentStatus.COMPLETED &&
                            tournament?.requireDeckRegistration &&
                            participant.role === ParticipantRole.PLAYER &&
                            participant.status === ParticipantStatus.APPROVED &&
                            participant.tournamentDeckId &&
                            participant.tournamentDeck?.colors && (
                            <button
                              onClick={() => handleViewDecklist(
                                participant.tournamentDeckId!,
                                participant.user.username || participant.user.discordUsername || 'Unknown'
                              )}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 transition-colors group"
                              title={t.tournaments.admin.viewDecklist}
                            >
                              <ColorIcons colors={participant.tournamentDeck.colors} size="sm" />
                              <Eye size={12} className="text-gray-400 group-hover:text-blue-400 transition-colors" />
                            </button>
                          )}
                          {getParticipantStatusIcon(participant.status)}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
            </>
          )}
        </main>

        <Footer />
      </div>

      {/* Registration Modal */}
      {showRegistrationModal && tournament && (
        <TournamentRegistrationModal
          tournament={tournament}
          onClose={() => setShowRegistrationModal(false)}
        />
      )}

      {/* Result Modal */}
      {showResultModal && selectedMatch && tournament && (
        <ResultModal
          match={selectedMatch}
          tournament={tournament}
          onClose={() => {
            setShowResultModal(false);
            setSelectedMatch(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['rounds', id] });
            queryClient.invalidateQueries({ queryKey: ['standings', id] });
            queryClient.invalidateQueries({ queryKey: ['tournament', id] });
            setShowResultModal(false);
            setSelectedMatch(null);
          }}
        />
      )}

      {/* Incident Modal */}
      {showIncidentModal && selectedMatch && tournament && (
        <MatchIncidentModal
          isOpen={showIncidentModal}
          match={selectedMatch}
          tournament={tournament}
          currentUserId={user?.id}
          canManage={canManageTournament || false}
          onClose={() => {
            setShowIncidentModal(false);
            setSelectedMatch(null);
          }}
        />
      )}

      {/* Decklist Modal */}
      {showDecklistModal && selectedTournamentDeckId && (
        <DecklistViewModal
          tournamentDeckId={selectedTournamentDeckId}
          playerName={selectedPlayerName}
          onClose={() => {
            setShowDecklistModal(false);
            setSelectedTournamentDeckId(null);
            setSelectedPlayerName('');
          }}
        />
      )}

      {/* Drop Dialog */}
      <ConfirmDialog
        isOpen={showDropDialog}
        onClose={() => setShowDropDialog(false)}
        onConfirm={() => dropMutation.mutate()}
        title={t.tournaments.detail.dropTitle}
        message={t.tournaments.detail.dropMessage}
        confirmLabel={t.tournaments.detail.dropConfirm}
        cancelLabel={t.tournaments.detail.dropCancel}
        variant="danger"
      />

      {/* Withdraw Dialog */}
      <ConfirmDialog
        isOpen={showWithdrawDialog}
        onClose={() => setShowWithdrawDialog(false)}
        onConfirm={handleConfirmWithdraw}
        title={t.tournaments.detail.withdrawTitle}
        message={t.tournaments.detail.withdrawMessage}
        confirmLabel={t.tournaments.detail.withdrawConfirm}
        cancelLabel={t.tournaments.detail.withdrawCancel}
        variant="warning"
      />

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowShareModal(false)}>
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">{t.tournaments.detail.shareTitle}</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X size={24} />
              </button>
            </div>

            {/* Copy Link Section */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.tournaments.detail.linkLabel}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={`${window.location.origin}/tournaments/${id}/${slugify(tournament?.name || '')}`}
                  readOnly
                  className="flex-1 px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 text-sm"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition flex items-center gap-2"
                >
                  {linkCopied ? <Check size={18} /> : <Copy size={18} />}
                  {linkCopied ? t.tournaments.detail.copied : t.tournaments.detail.copyButton}
                </button>
              </div>
            </div>

            {/* Native share button (mobile only) */}
            {canShare && (
              <div className="mb-6">
                <button
                  onClick={handleNativeShare}
                  className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                >
                  <Share2 size={20} />
                  <span>{t.tournaments.detail.nativeShare}</span>
                </button>
              </div>
            )}

            {/* Social Media Share */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.tournaments.detail.shareOnSocial}</label>
              <div className="grid grid-cols-2 gap-3">
                {/* Twitter */}
                <button
                  onClick={() => handleShareSocial('twitter')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-black hover:bg-gray-800 text-white rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                  X
                </button>

                {/* Facebook */}
                <button
                  onClick={() => handleShareSocial('facebook')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1877F2] hover:bg-[#166fe5] text-white rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  Facebook
                </button>

                {/* Reddit */}
                <button
                  onClick={() => handleShareSocial('reddit')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-[#FF4500] hover:bg-[#e63e00] text-white rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
                  </svg>
                  Reddit
                </button>

                {/* Discord */}
                <button
                  onClick={() => handleShareSocial('discord')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-[#5865F2] hover:bg-[#4752c4] text-white rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                  Discord
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowShareModal(false)}
              className="mt-6 w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition"
            >
              {t.tournaments.detail.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
