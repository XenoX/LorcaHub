import { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Avatar } from '../components/common/Avatar';
import { ColorIcon, sortColors } from '../components/cards/ColorIcon';
import { DecklistViewModal } from '../components/tournaments/DecklistViewModal';
import { ExportTournamentDecksModal } from '../components/tournaments/ExportTournamentDecksModal';
import { RoundsView } from '../components/tournaments/RoundsView';
import { BracketView } from '../components/tournaments/BracketView';
import { RoundsValidationModal } from '../components/tournaments/RoundsValidationModal';
import { TournamentHistory } from '../components/tournaments/TournamentHistory';
import { PermissionsTable } from '../components/tournaments/PermissionsTable';
import { BroadcastMessageModal } from '../components/tournaments/BroadcastMessageModal';
import { StaffNotesModal } from '../components/tournaments/StaffNotesModal';
import { AddManualParticipantsModal } from '../components/tournaments/AddManualParticipantsModal';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTranslation, useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../utils/apiErrors';
import { useTournamentSocket } from '../hooks/useTournamentSocket';
import { format, isValid } from 'date-fns';
import { fr, enUS, de, it } from 'date-fns/locale';
import { slugify } from '../utils/slugUtils';
import {
  TournamentStatus,
  ParticipantRole,
  ParticipantStatus,
  RoundType,
  TournamentRole,
  type Tournament,
  type TournamentParticipant,
} from '../types/tournament.types';
import {
  CheckCircle,
  XCircle,
  X,
  Trash2,
  PlayCircle,
  Eye,
  Clock,
  Users,
  Video,
  Edit,
  RefreshCw,
  ExternalLink,
  Trophy,
  Search,
  Gavel,
  History,
  LogOut,
  Undo2,
  MessageSquare,
  ListX,
  Shield,
  GitBranch,
  Layers,
  Filter,
  FileX,
  Download,
  Settings,
  Crown,
  UserX,
  UserPlus,
  Copy,
  StickyNote,
} from 'lucide-react';

export function TournamentAdminPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showToast } = useToast();
  const t = useTranslation();
  const { language } = useLanguage();
  const { translateError } = useApiError();

  // Fetch tournament first to get its status
  const { data: tournament, isLoading: tournamentLoading } = useQuery({
    queryKey: ['tournament', id],
    queryFn: () => tournamentService.getTournamentById(id!),
    enabled: !!id,
  });

  // Connect to tournament Socket.io for real-time updates (skip if completed)
  useTournamentSocket(id, tournament?.status);

  const getDateFnsLocale = () => {
    switch (language) {
      case 'fr': return fr;
      case 'en': return enUS;
      case 'de': return de;
      case 'it': return it;
      default: return enUS;
    }
  };

  // Dialog states
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showStartDialog, setShowStartDialog] = useState(false);
  const [showStartWithExclusionsDialog, setShowStartWithExclusionsDialog] = useState(false);
  const [nonCheckedInPlayers, setNonCheckedInPlayers] = useState<{ id: string; username: string }[]>([]);
  const [showCancelStartDialog, setShowCancelStartDialog] = useState(false);
  const [showRoundsValidationDialog, setShowRoundsValidationDialog] = useState(false);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [overwriteStreamLink, setOverwriteStreamLink] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDecklistModal, setShowDecklistModal] = useState(false);
  const [selectedTournamentDeckId, setSelectedTournamentDeckId] = useState<string | null>(null);
  const [selectedPlayerName, setSelectedPlayerName] = useState<string>('');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [showExportDecksModal, setShowExportDecksModal] = useState(false);
  const [showAddManualParticipantsModal, setShowAddManualParticipantsModal] = useState(false);
  const [showStaffNotesModal, setShowStaffNotesModal] = useState(false);
  const [staffNotesParticipant, setStaffNotesParticipant] = useState<{ id: string; name: string; notes: string | null } | null>(null);
  const [activeTab, setActiveTab] = useState<'participants' | 'rounds' | 'bracket' | 'history' | 'settings'>('settings');
  const initialTabSetRef = useRef(false);
  const [participantSearchQuery, setParticipantSearchQuery] = useState('');
  const [participantFilter, setParticipantFilter] = useState<'all' | 'pending' | 'waitlisted' | 'not-checked-in' | 'no-deck' | 'no-colors' | 'has-note' | 'has-staff-note'>('all');

  // Fetch standings (only for ONGOING or COMPLETED tournaments)
  const { data: standings = [] } = useQuery({
    queryKey: ['standings', id],
    queryFn: () => tournamentService.getStandings(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
  });

  // Get user's staff roles
  const userStaffEntry = tournament?.staff?.find(s => s.userId === user?.id);
  const isStaffAdmin = userStaffEntry?.roles?.includes(TournamentRole.ADMIN);
  const isStaffHeadJudge = userStaffEntry?.roles?.includes(TournamentRole.HEAD_JUDGE);
  const isStaffJudge = userStaffEntry?.roles?.includes(TournamentRole.JUDGE);
  const isAnyStaff = !!userStaffEntry;

  // Check permissions (judges can only view)
  // Can access the admin page (view)
  const canManage = tournament && user && (
    tournament.creatorId === user.id ||
    isAnyStaff ||
    user.role === 'ADMIN'
  );

  // Fetch rounds to check if any rounds have been generated
  // WebSocket handles real-time updates, polling removed
  const { data: rounds = [] } = useQuery({
    queryKey: ['rounds', id],
    queryFn: () => tournamentService.getRounds(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
  });

  // Fetch matches for bracket view
  // WebSocket handles real-time updates, polling removed
  const { data: matches = [], dataUpdatedAt: matchesUpdatedAt } = useQuery({
    queryKey: ['matches', id],
    queryFn: () => tournamentService.getMatches(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED) && activeTab === 'bracket',
  });

  // Can edit tournament settings (edit, publish, start, cancel, manage participants)
  // Only admins (creator, staff ADMIN, or LH admin)
  const canEditTournament = tournament && user && (
    tournament.creatorId === user.id ||
    isStaffAdmin ||
    user.role === 'ADMIN'
  );

  // Determine if user is only a judge (read-only access)
  // HEAD_JUDGE and JUDGE both have read-only access (can't edit tournament)
  const isJudgeOnly = (isStaffHeadJudge || isStaffJudge) && !canEditTournament;

  // Check if user can view decklists (any judge - HEAD_JUDGE or JUDGE)
  const canViewDecklists = isStaffHeadJudge || isStaffJudge;

  // Can start the round timer (admin, creator, staff ADMIN, or staff HEAD_JUDGE)
  const canStartTimer = canEditTournament || isStaffHeadJudge;

  // Can report results on matches (creator, any staff member, or LH admin)
  const canReportResults = canEditTournament || isAnyStaff;

  // Can add time extension to matches (any staff member or admin)
  const canAddTimeExtension = canEditTournament || isAnyStaff;

  // Redirect if no permission
  useEffect(() => {
    if (tournament && !canManage) {
      showToast(t.tournaments.admin.noAccess, 'error');
      navigate(`/tournaments/${id}/${slugify(tournament.name)}`);
    }
  }, [tournament, canManage, navigate, id, showToast]);

  // Set default tab based on tournament status (only on initial load)
  useEffect(() => {
    if (tournament && !initialTabSetRef.current) {
      initialTabSetRef.current = true;
      if (tournament.status === TournamentStatus.ONGOING) {
        setActiveTab('rounds');
      }
    }
  }, [tournament]);

  // Fetch participants
  const { data: participants, isLoading: participantsLoading } = useQuery({
    queryKey: ['tournament-participants', id],
    queryFn: () => tournamentService.getParticipants(id!),
    enabled: !!id,
  });

  // Build staffNotesMap from participants
  const staffNotesMap = useMemo(() => {
    const map = new Map<string, string>();
    if (participants) {
      for (const p of participants) {
        if (p.staffNotes) {
          map.set(p.id, p.staffNotes);
        }
      }
    }
    return map;
  }, [participants]);

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: ({ participantId, overwriteStreamUrl }: { participantId: string, overwriteStreamUrl?: boolean }) =>
      tournamentService.approveParticipant(id!, participantId, overwriteStreamUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast(t.tournaments.admin.participantApproved, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.approvalError), 'error');
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.rejectParticipant(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      showToast(t.tournaments.admin.participantRejected, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.rejectionError), 'error');
    },
  });

  // Waitlist mutation
  const waitlistMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.waitlistParticipant(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast(t.tournaments.admin.participantWaitlisted, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.waitlistError), 'error');
    },
  });

  // Remove mutation
  const removeMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.removeParticipant(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast(t.tournaments.admin.participantRemoved, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.removalError), 'error');
    },
  });

  // Drop mutation (drop player from ongoing tournament)
  const dropMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.dropPlayer(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['standings', id] });
      setShowDropDialog(false);
      showToast(t.tournaments.admin.playerDropped, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.dropError), 'error');
    },
  });

  // Undrop mutation (cancel player drop - only during same round)
  const undropMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.undropPlayer(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['standings', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament-matches', id] });
      showToast(t.tournaments.admin.playerUndropped, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.undropError), 'error');
    },
  });

  // Admin check-in mutation
  const adminCheckInMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.adminCheckIn(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast((t.tournaments.checkIn as any)?.adminCheckInSuccess || 'Participant checked in', 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, (t.tournaments.checkIn as any)?.adminCheckInError || 'Check-in error'), 'error');
    },
  });

  // Cancel check-in mutation
  const cancelCheckInMutation = useMutation({
    mutationFn: (participantId: string) => tournamentService.cancelCheckIn(id!, participantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast((t.tournaments.checkIn as any)?.cancelCheckInSuccess || 'Check-in cancelled', 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, (t.tournaments.checkIn as any)?.cancelCheckInError || 'Cancel check-in error'), 'error');
    },
  });

  // Staff notes mutation
  const staffNotesMutation = useMutation({
    mutationFn: ({ participantId, staffNotes }: { participantId: string; staffNotes: string | null }) =>
      tournamentService.updateStaffNotes(id!, participantId, staffNotes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      showToast(t.tournaments.admin.staffNotesUpdated || 'Staff notes updated', 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.staffNotesError || 'Failed to update staff notes'), 'error');
    },
  });

  // Start tournament mutation
  const startMutation = useMutation({
    mutationFn: () => tournamentService.startTournament(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.admin.tournamentStarted, 'success');
      setActiveTab('rounds');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.startError), 'error');
    },
  });

  // Update broadcast message mutation
  const updateBroadcastMutation = useMutation({
    mutationFn: (message: string | null) => tournamentService.updateBroadcastMessage(id!, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      showToast(t.tournaments.admin.broadcastMessageUpdated || 'Message de diffusion mis à jour', 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.broadcastMessageError || 'Erreur lors de la mise à jour du message'), 'error');
    },
  });

  // Cancel tournament start mutation (revert ONGOING -> PUBLISHED)
  const cancelStartMutation = useMutation({
    mutationFn: () => tournamentService.cancelTournamentStart(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      setShowCancelStartDialog(false);
      showToast(t.tournaments.admin.tournamentStarted, 'success');
    },
    onError: (error: any) => {
      setShowCancelStartDialog(false);
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.cancelStartError), 'error');
    },
  });

  // Cancel tournament mutation
  const cancelMutation = useMutation({
    mutationFn: () => tournamentService.cancelTournament(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.admin.tournamentCancelled, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.cancelError), 'error');
    },
  });

  // Publish tournament mutation (DRAFT -> PUBLISHED)
  const publishMutation = useMutation({
    mutationFn: () => tournamentService.updateTournament(id!, { status: TournamentStatus.PUBLISHED }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.admin.tournamentPublished, 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.publishError), 'error');
    },
  });

  // Recalculate standings mutation
  const recalculateStandingsMutation = useMutation({
    mutationFn: () => tournamentService.recalculateStandings(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['standings', id] });
      showToast(t.tournaments.admin.standingsRecalculated || 'Classement recalculé avec succès', 'success');
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.recalculateError || 'Erreur lors du recalcul'), 'error');
    },
  });

  // Update tournament settings mutation (quick toggles)
  const updateSettingsMutation = useMutation({
    mutationFn: (data: Partial<Pick<Tournament, 'publicDecklists' | 'publicColors' | 'isPublic' | 'publicStandings' | 'liveStandings'>>) => tournamentService.updateTournament(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.updateError), 'error');
    },
  });

  const addManualParticipantsMutation = useMutation({
    mutationFn: (participants: { pseudo: string; colors?: string[] }[]) =>
      tournamentService.addManualParticipants(id!, participants),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
      queryClient.invalidateQueries({ queryKey: ['standings', id] });
      showToast(
        (t.tournaments.manualParticipants?.successMessage || '{count} participant(s) ajouté(s)').replace('{count}', String(data.length)),
        'success'
      );
    },
    onError: (error: any) => {
      // Error is handled in the modal
      throw error;
    },
  });

  const handleApprove = (participantId: string) => {
    setSelectedParticipantId(participantId);
    setShowApproveDialog(true);
  };

  const handleConfirmApprove = () => {
    if (selectedParticipantId) {
      approveMutation.mutate({ participantId: selectedParticipantId, overwriteStreamUrl: overwriteStreamLink });
      setShowApproveDialog(false);
      setSelectedParticipantId(null);
      setOverwriteStreamLink(false);
    }
  };

  const handleReject = (participantId: string) => {
    setSelectedParticipantId(participantId);
    setShowRejectDialog(true);
  };

  const handleConfirmReject = () => {
    if (selectedParticipantId) {
      rejectMutation.mutate(selectedParticipantId);
      setShowRejectDialog(false);
      setSelectedParticipantId(null);
    }
  };

  const handleRemove = (participantId: string) => {
    setSelectedParticipantId(participantId);
    setShowRemoveDialog(true);
  };

  const handleConfirmRemove = () => {
    if (selectedParticipantId) {
      removeMutation.mutate(selectedParticipantId);
      setShowRemoveDialog(false);
      setSelectedParticipantId(null);
    }
  };

  const handleDrop = (participantId: string) => {
    setSelectedParticipantId(participantId);
    setShowDropDialog(true);
  };

  const handleConfirmDrop = () => {
    if (selectedParticipantId) {
      dropMutation.mutate(selectedParticipantId);
      setSelectedParticipantId(null);
    }
  };

  // Calculate recommended rounds based on player count
  const getRecommendedRounds = (playerCount: number): number => {
    if (playerCount <= 8) return 3;
    if (playerCount <= 16) return 4;
    if (playerCount <= 32) return 5;
    if (playerCount <= 64) return 6;
    if (playerCount <= 128) return 7;
    if (playerCount <= 226) return 8;
    return 9;
  };

  const handleStart = async () => {
    if (!tournament || !participants) return;

    // Count approved players
    const approvedPlayers = participants.filter(
      p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
    );
    const playerCount = approvedPlayers.length;

    if (playerCount === 0) {
      showToast(t.tournaments.admin.noApprovedPlayers, 'error');
      return;
    }

    // Check for non-checked-in players if check-in is enabled and deck is required
    if (tournament.checkInEnabled && tournament.requireDeckRegistration) {
      try {
        const nonCheckedIn = await tournamentService.getNonCheckedInPlayers(id!);
        if (nonCheckedIn.length > 0) {
          setNonCheckedInPlayers(nonCheckedIn);
          setShowStartWithExclusionsDialog(true);
          return;
        }
      } catch (error) {
        // If we can't fetch non-checked-in players, continue with normal flow
        console.error('Failed to fetch non-checked-in players:', error);
      }
    }

    const recommendedRounds = getRecommendedRounds(playerCount);
    const currentRounds = tournament.numberOfRounds;

    // If currentRounds is null (auto) or matches recommended, show simple dialog
    if (currentRounds === null || currentRounds === recommendedRounds) {
      setShowStartDialog(true);
    } else {
      // Show rounds validation dialog
      setShowRoundsValidationDialog(true);
    }
  };

  const handleConfirmStart = () => {
    setShowStartDialog(false);
    startMutation.mutate();
  };

  const handleConfirmStartWithExclusions = () => {
    setShowStartWithExclusionsDialog(false);
    setNonCheckedInPlayers([]);
    startMutation.mutate();
  };

  const handleStartWithRecommended = async () => {
    if (!tournament || !participants) return;

    const approvedPlayers = participants.filter(
      p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
    );
    const playerCount = approvedPlayers.length;
    const recommendedRounds = getRecommendedRounds(playerCount);

    try {
      // Update tournament with recommended rounds first
      await tournamentService.updateTournament(id!, {
        numberOfRounds: recommendedRounds,
      });

      // Invalidate queries to refresh tournament data
      await queryClient.invalidateQueries({ queryKey: ['tournament', id] });

      // Then start the tournament
      setShowRoundsValidationDialog(false);
      startMutation.mutate();
    } catch (error: any) {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.updateError), 'error');
    }
  };

  const handleStartAnyway = () => {
    setShowRoundsValidationDialog(false);
    startMutation.mutate();
  };

  const handleConfirmCancel = () => {
    setShowCancelDialog(false);
    cancelMutation.mutate();
  };

  const handleCancelStart = () => {
    setShowCancelStartDialog(true);
  };

  const handleConfirmCancelStart = () => {
    cancelStartMutation.mutate();
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['tournament-participants', id] });
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleViewDecklist = (tournamentDeckId: string, playerName: string) => {
    setSelectedTournamentDeckId(tournamentDeckId);
    setSelectedPlayerName(playerName);
    setShowDecklistModal(true);
  };

  const handlePublish = () => {
    setShowPublishDialog(true);
  };

  const handleConfirmPublish = () => {
    setShowPublishDialog(false);
    publishMutation.mutate();
  };

  const getRoleIcon = (role: ParticipantRole) => {
    switch (role) {
      case ParticipantRole.PLAYER:
        return <Users size={18} className="text-cyan-400" />;
      case ParticipantRole.STREAMER:
        return <Video size={18} className="text-pink-400" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: ParticipantStatus) => {
    const badges = {
      [ParticipantStatus.PENDING]: { icon: <Clock size={14} />, text: t.tournaments.participantStatuses.pending, color: 'bg-yellow-600' },
      [ParticipantStatus.APPROVED]: { icon: <CheckCircle size={14} />, text: t.tournaments.participantStatuses.approved, color: 'bg-green-600' },
      [ParticipantStatus.WAITLISTED]: { icon: <Clock size={14} />, text: t.tournaments.participantStatuses.waitlisted, color: 'bg-orange-600' },
      [ParticipantStatus.REJECTED]: { icon: <XCircle size={14} />, text: t.tournaments.participantStatuses.rejected, color: 'bg-red-600' },
      [ParticipantStatus.WITHDRAWN]: { icon: <XCircle size={14} />, text: t.tournaments.participantStatuses.withdrawn, color: 'bg-gray-600' },
    };
    const badge = badges[status];
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold text-white ${badge.color}`}>
        {badge.icon}
        {badge.text}
      </span>
    );
  };

  const getRoleLabel = (role: ParticipantRole) => {
    const labels = {
      [ParticipantRole.PLAYER]: t.tournaments.roles.player,
      [ParticipantRole.STREAMER]: t.tournaments.roles.streamer,
    };
    return labels[role];
  };

  // Sort participants by registration date (newest first) before grouping
  const sortedParticipants = participants?.slice().sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Filter participants by search query and status filter
  const filteredParticipants = sortedParticipants?.filter((p) => {
    // Search filter
    if (participantSearchQuery.trim()) {
      const query = participantSearchQuery.toLowerCase();
      // For manual participants, search by pseudo; for regular, search by username/discordUsername
      if (p.isManual) {
        const pseudo = (p.pseudo || '').toLowerCase();
        if (!pseudo.includes(query)) {
          return false;
        }
      } else {
        const username = (p.user?.username || '').toLowerCase();
        const discordUsername = (p.user?.discordUsername || '').toLowerCase();
        if (!username.includes(query) && !discordUsername.includes(query)) {
          return false;
        }
      }
    }

    // Status filter
    if (participantFilter !== 'all') {
      switch (participantFilter) {
        case 'pending':
          if (p.status !== ParticipantStatus.PENDING) return false;
          break;
        case 'waitlisted':
          if (p.status !== ParticipantStatus.WAITLISTED) return false;
          break;
        case 'not-checked-in':
          // Only applies to approved players when check-in is enabled
          if (p.role !== ParticipantRole.PLAYER ||
              p.status !== ParticipantStatus.APPROVED ||
              p.checkedIn) return false;
          break;
        case 'no-deck':
          // Only applies to approved players when deck registration is required
          if (p.role !== ParticipantRole.PLAYER ||
              p.status !== ParticipantStatus.APPROVED ||
              (p.tournamentDeckId || p.hasDeck)) return false;
          break;
        case 'no-colors':
          // Only applies to approved players when colors are required
          if (p.role !== ParticipantRole.PLAYER ||
              p.status !== ParticipantStatus.APPROVED ||
              (p.colors && p.colors.length > 0)) return false;
          break;
        case 'has-note':
          if (!p.notes) return false;
          break;
        case 'has-staff-note':
          if (!p.staffNotes) return false;
          break;
      }
    }

    return true;
  });

  const groupedParticipants = filteredParticipants?.reduce((acc, p) => {
    if (!acc[p.role]) acc[p.role] = [];
    acc[p.role].push(p);
    return acc;
  }, {} as Record<ParticipantRole, TournamentParticipant[]>);

  // Calculate players who dropped during current round (can be undropped)
  const currentRoundNumber = tournament?.currentRound ?? 0;
  const currentRound = rounds.find(r => r.roundNumber === currentRoundNumber);
  const isCurrentRoundSwiss = currentRound?.roundType === RoundType.SWISS;

  const recentlyDroppedPlayers = tournament?.status === TournamentStatus.ONGOING && isCurrentRoundSwiss
    ? filteredParticipants?.filter(p => {
        if (p.role !== ParticipantRole.PLAYER) return false;
        const playerStanding = standings.find(s => s.participantId === p.id);
        return playerStanding?.isDropped && playerStanding.droppedAfterRound === currentRoundNumber;
      }) ?? []
    : [];

  if (tournamentLoading || participantsLoading) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="min-h-screen page-bg flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto py-8">
          <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
            <p className="text-red-400 text-lg">{t.tournaments.admin.tournamentNotFound}</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <SEO
        title={`Admin - ${tournament.name}`}
        description={t.tournaments.admin.pageTitle}
        path={`/tournaments/${id}/admin`}
      />
      <div className="min-h-screen page-bg flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto py-8">
          {/* Back Button */}
          <button
            onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}`)}
            className="text-gray-400 hover:text-white mb-4 flex items-center gap-2"
          >
            {t.tournaments.admin.backToTournament}
          </button>

          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}`)}
              className="text-3xl font-bold text-white mb-2 hover:text-purple-400 transition-colors flex items-center gap-2 group"
            >
              {tournament.name}
              <Eye size={24} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <div className="flex items-center gap-3">
              <p className="text-gray-400">{t.tournaments.admin.pageTitle}</p>
              {isJudgeOnly && (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-900/30 border border-blue-600/50 rounded-lg">
                  <Eye size={14} className="text-blue-400" />
                  <span className="text-xs font-medium text-blue-300">{t.tournaments.admin.judgeViewMode}</span>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b border-gray-700">
            {/* Settings tab - visible for TO/creator/admin/judges */}
            {(canEditTournament || isStaffHeadJudge || isStaffJudge) && (
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 md:flex-none px-3 md:px-4 py-3 font-semibold transition flex items-center justify-center gap-2 ${
                  activeTab === 'settings'
                    ? 'text-purple-400 border-b-2 border-purple-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Settings size={20} />
                <span className="hidden md:inline">{t.tournaments.admin.settingsTab}</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('participants')}
              className={`flex-1 md:flex-none px-3 md:px-4 py-3 font-semibold transition flex items-center justify-center gap-2 ${
                activeTab === 'participants'
                  ? 'text-purple-400 border-b-2 border-purple-400'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Users size={20} />
              <span className="hidden md:inline">{t.tournaments.admin.participantsTab}</span>
            </button>
            {tournament.status === TournamentStatus.ONGOING && (
              <button
                onClick={() => setActiveTab('rounds')}
                className={`flex-1 md:flex-none px-3 md:px-4 py-3 font-semibold transition flex items-center justify-center gap-2 ${
                  activeTab === 'rounds'
                    ? 'text-purple-400 border-b-2 border-purple-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Layers size={20} />
                <span className="hidden md:inline">{t.tournaments.admin.roundsTab}</span>
              </button>
            )}
            {/* Bracket tab for SE/Hybrid tournaments */}
            {tournament.status === TournamentStatus.ONGOING &&
             (tournament.structure === 'SINGLE_ELIMINATION' ||
              (tournament.structure === 'HYBRID' && rounds.some(r => r.roundType === 'ELIMINATION'))) && (
              <button
                onClick={() => setActiveTab('bracket')}
                className={`flex-1 md:flex-none px-3 md:px-4 py-3 font-semibold transition flex items-center justify-center gap-2 ${
                  activeTab === 'bracket'
                    ? 'text-purple-400 border-b-2 border-purple-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <GitBranch size={20} />
                <span className="hidden md:inline">{t.tournaments.admin.bracketTab || 'Bracket'}</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 md:flex-none px-3 md:px-4 py-3 font-semibold transition flex items-center justify-center gap-2 ${
                activeTab === 'history'
                  ? 'text-purple-400 border-b-2 border-purple-400'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <History size={20} />
              <span className="hidden md:inline">{t.tournaments.admin.historyTab}</span>
            </button>
          </div>

          {/* Rounds Tab Content */}
          {activeTab === 'rounds' && tournament.status === TournamentStatus.ONGOING && (
            <div className="md:bg-gray-800 md:rounded-xl md:p-6 md:border md:border-gray-700 mb-6">
              <RoundsView
                tournament={tournament}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                canManage={!!canEditTournament}
                canGenerateRounds={!!canEditTournament}
                canReportResults={!!canReportResults}
                canViewDecklists={canViewDecklists}
                canStartTimer={!!canStartTimer}
                canAddTimeExtension={!!canAddTimeExtension}
                canDeletePublishedRound={!!(canEditTournament || isStaffHeadJudge)}
                staffNotesMap={staffNotesMap}
              />
            </div>
          )}

          {/* Bracket Tab Content */}
          {activeTab === 'bracket' && tournament.status === TournamentStatus.ONGOING && (
            <div className="md:bg-gray-800 md:rounded-xl md:p-6 md:border md:border-gray-700 mb-6">
              <BracketView
                rounds={rounds}
                matches={matches}
                canManage={!!canEditTournament}
                dataUpdatedAt={matchesUpdatedAt}
                tournament={tournament}
              />
            </div>
          )}

          {/* Participants Tab Content */}
          {activeTab === 'participants' && (
            <>
              {/* Info Banner */}
              {tournament.requireDeckRegistration && (
                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <Eye size={20} className="text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-blue-300 font-medium">
                        {t.tournaments.admin.decklistVisibility}
                      </p>
                      <p className="text-xs text-blue-200 mt-1">
                        {t.tournaments.admin.decklistVisibilityHelp}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Search and Refresh */}
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={participantSearchQuery}
                    onChange={(e) => setParticipantSearchQuery(e.target.value)}
                    placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
                    className={`w-full pl-10 ${participantSearchQuery ? 'pr-10' : 'pr-4'} py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500`}
                  />
                  {participantSearchQuery && (
                    <button
                      onClick={() => setParticipantSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                  {t.tournaments.admin.refreshDecklists}
                </button>
                {/* Add manual participants button - only for PUBLISHED tournaments without deck registration */}
                {tournament?.status === TournamentStatus.PUBLISHED && !tournament?.requireDeckRegistration && (
                  <button
                    onClick={() => setShowAddManualParticipantsModal(true)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                  >
                    <UserPlus size={18} />
                    <span className="hidden sm:inline">{t.tournaments.manualParticipants?.buttonText || 'Ajouter manuellement'}</span>
                  </button>
                )}
              </div>

              {/* Filter buttons */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <Filter size={16} className="text-gray-400" />
                <button
                  onClick={() => setParticipantFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    participantFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {(t.tournaments.admin as any).filterAll || 'Tous'}
                </button>
                <button
                  onClick={() => setParticipantFilter('pending')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                    participantFilter === 'pending'
                      ? 'bg-yellow-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Clock size={14} />
                  {(t.tournaments.admin as any).filterPending || 'En attente'}
                </button>
                <button
                  onClick={() => setParticipantFilter('waitlisted')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                    participantFilter === 'waitlisted'
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <ListX size={14} />
                  {(t.tournaments.admin as any).filterWaitlisted || 'Liste d\'attente'}
                </button>
                {tournament?.checkInEnabled && tournament?.status === TournamentStatus.PUBLISHED && (
                  <button
                    onClick={() => setParticipantFilter('not-checked-in')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      participantFilter === 'not-checked-in'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <XCircle size={14} />
                    {(t.tournaments.admin as any).filterNotCheckedIn || 'Non check-in'}
                  </button>
                )}
                {tournament?.requireDeckRegistration && tournament?.status === TournamentStatus.PUBLISHED && (
                  <button
                    onClick={() => setParticipantFilter('no-deck')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      participantFilter === 'no-deck'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <FileX size={14} />
                    {(t.tournaments.admin as any).filterNoDeck || 'Sans deck'}
                  </button>
                )}
                {tournament?.requireColors && !tournament?.requireDeckRegistration && tournament?.status === TournamentStatus.PUBLISHED && (
                  <button
                    onClick={() => setParticipantFilter('no-colors')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      participantFilter === 'no-colors'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <FileX size={14} />
                    {(t.tournaments.admin as any).filterNoColors || 'Sans couleurs'}
                  </button>
                )}
                <button
                  onClick={() => setParticipantFilter('has-note')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                    participantFilter === 'has-note'
                      ? 'bg-gray-500 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <MessageSquare size={14} />
                  {t.tournaments.admin.filterHasNote || 'With note'}
                </button>
                <button
                  onClick={() => setParticipantFilter('has-staff-note')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                    participantFilter === 'has-staff-note'
                      ? 'bg-yellow-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <StickyNote size={14} />
                  {t.tournaments.admin.filterHasStaffNote || 'With staff note'}
                </button>
              </div>
            </>
          )}

          {activeTab === 'participants' && groupedParticipants && Object.keys(groupedParticipants).length > 0 ? (
            <div className="space-y-6">
              {/* Section for recently dropped players (can be undropped) */}
              {recentlyDroppedPlayers.length > 0 && (
                <div className="bg-amber-900/30 border border-amber-600/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <UserX className="text-amber-400" size={20} />
                    <h3 className="text-lg font-semibold text-amber-300">
                      {t.tournaments.admin.recentDropsTitle}
                    </h3>
                    <span className="text-amber-400/70 text-sm">({recentlyDroppedPlayers.length})</span>
                  </div>
                  <p className="text-sm text-amber-200/70 mb-4">
                    {t.tournaments.admin.recentDropsDescription}
                  </p>
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                    {recentlyDroppedPlayers.map((participant) => (
                      <div
                        key={participant.id}
                        className="bg-gray-700/80 rounded-lg p-4 border border-amber-600/30"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={participant.isManual ? null : participant.user?.avatar}
                              username={participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername)}
                              size="md"
                            />
                            <div>
                              <p className="text-white font-semibold">
                                {participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername || 'Unknown')}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                <span>R{currentRoundNumber}</span>
                                {participant.isManual && (
                                  <span className="text-purple-400">{t.tournaments.manualParticipants?.badge || 'Manuel'}</span>
                                )}
                                {!participant.isManual && participant.user?.username && participant.user?.discordUsername && participant.user?.username !== participant.user?.discordUsername && (
                                  <span className="text-gray-500">({participant.user.discordUsername})</span>
                                )}
                              </div>
                            </div>
                          </div>
                          {canEditTournament && (
                            <button
                              onClick={() => undropMutation.mutate(participant.id)}
                              disabled={undropMutation.isPending}
                              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-2 transition disabled:opacity-50"
                            >
                              <Undo2 size={14} />
                              <span className="text-sm">{t.tournaments.admin.cancelDrop}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Object.entries(groupedParticipants).map(([role, roleParticipants]) => (
                <div key={role} className="md:bg-gray-800 md:rounded-xl md:p-6 md:border md:border-gray-700">
                  <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    {getRoleIcon(role as ParticipantRole)}
                    {getRoleLabel(role as ParticipantRole)}s ({roleParticipants.length}
                    {role === ParticipantRole.PLAYER && tournament?.maxPlayers && ` / ${tournament.maxPlayers}`})
                  </h2>

                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                    {roleParticipants.map((participant) => {
                      // Check if player is dropped (only for players in ONGOING/COMPLETED tournaments)
                      const playerStanding = participant.role === ParticipantRole.PLAYER
                        ? standings.find(s => s.participantId === participant.id)
                        : null;
                      const isDropped = playerStanding?.isDropped || false;

                      return (
                        <div
                          key={participant.id}
                          className={`bg-gray-700 rounded-lg p-4 transition-opacity ${
                            isDropped ? 'opacity-50' : ''
                          }`}
                        >
                          {/* Row 1: Avatar, name, date */}
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={participant.isManual ? null : participant.user?.avatar}
                              username={participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername)}
                              size="md"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-white font-semibold">
                                  {participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername || 'Unknown')}
                                </p>
                                {!participant.isManual && participant.user?.username && participant.user?.discordUsername && participant.user?.username !== participant.user?.discordUsername && (
                                  <span className="text-xs text-gray-500">({participant.user.discordUsername})</span>
                                )}
                                {participant.isManual && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-900/30 text-purple-400">
                                    {t.tournaments.manualParticipants?.badge || 'Manuel'}
                                  </span>
                                )}
                                {isDropped && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-900/30 text-red-400">
                                    {t.tournaments.admin.droppedAfterRound} {playerStanding?.droppedAfterRound ? `(R${playerStanding.droppedAfterRound})` : ''}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {t.tournaments.admin.registeredOn || 'Inscrit le'} {
                                  (() => {
                                    if (!participant.createdAt) return 'N/A';
                                    const date = new Date(participant.createdAt);
                                    return isValid(date) ? format(date, 'PPpp', { locale: getDateFnsLocale() }) : 'N/A';
                                  })()
                                }
                              </p>
                            </div>
                          </div>

                          {/* Row 2: Deck, colors, stream, notes (if any) */}
                          {(participant.notes || participant.staffNotes || participant.streamUrl || (canViewDecklists && participant.role === ParticipantRole.PLAYER && (participant.tournamentDeck || (participant.colors && participant.colors.length > 0)))) && (
                            <div className="mt-2 pl-12 space-y-1">
                              {canViewDecklists && participant.role === ParticipantRole.PLAYER && participant.tournamentDeck && (
                                <div className="flex items-center gap-2">
                                  {participant.tournamentDeckId ? (
                                    <button
                                      onClick={() => handleViewDecklist(
                                        participant.tournamentDeckId!,
                                        participant.isManual ? (participant.pseudo || 'Unknown') : (participant.user?.username || participant.user?.discordUsername || 'Unknown')
                                      )}
                                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 transition-colors group"
                                      title={t.tournaments.admin.viewDecklist}
                                    >
                                      <div className="flex gap-0.5">
                                        {sortColors(participant.tournamentDeck.colors).map(color => (
                                          <ColorIcon key={color} color={color} size="sm" />
                                        ))}
                                      </div>
                                      <Eye size={12} className="text-gray-400 group-hover:text-blue-400 transition-colors" />
                                    </button>
                                  ) : (
                                    <div className="flex gap-0.5">
                                      {sortColors(participant.tournamentDeck.colors).map(color => (
                                        <ColorIcon key={color} color={color} size="sm" />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                              {/* Show participant colors (without deck) when colors are required */}
                              {canViewDecklists && participant.role === ParticipantRole.PLAYER && !participant.tournamentDeck && participant.colors && participant.colors.length > 0 && (
                                <div className="flex items-center gap-2">
                                  <div className="flex gap-0.5">
                                    {sortColors(participant.colors).map(color => (
                                      <ColorIcon key={color} color={color} size="sm" />
                                    ))}
                                  </div>
                                </div>
                              )}
                              {participant.streamUrl && (
                                <a
                                  href={participant.streamUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1 truncate transition-colors"
                                >
                                  <span className="truncate">Stream: {participant.streamUrl}</span>
                                  <ExternalLink size={14} className="flex-shrink-0" />
                                </a>
                              )}
                              {participant.notes && (
                                <p className="text-sm text-gray-400 italic">
                                  {t.tournaments.admin.note}{participant.notes}
                                </p>
                              )}
                              {participant.staffNotes && (
                                <p className="text-sm text-yellow-400 italic flex items-center gap-1">
                                  <StickyNote size={14} className="flex-shrink-0" />
                                  {t.tournaments.admin.staffNote || 'Staff: '}{participant.staffNotes}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Row 3: Status badges and action buttons */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {getStatusBadge(participant.status)}
                              {/* Check-in status badge for players */}
                              {participant.role === ParticipantRole.PLAYER &&
                               participant.status === ParticipantStatus.APPROVED &&
                               tournament?.checkInEnabled && (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                                  participant.checkedIn
                                    ? 'bg-green-900/30 text-green-300 border border-green-600/50'
                                    : 'bg-gray-700 text-gray-400 border border-gray-600/50'
                                }`}>
                                  <CheckCircle size={12} />
                                  {participant.checkedIn
                                    ? ((t.tournaments.checkIn as any)?.checkedIn || 'Checked-in')
                                    : ((t.tournaments.checkIn as any)?.notCheckedIn || 'Not checked-in')}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                          {/* Staff notes button - visible to all staff */}
                          <button
                            onClick={() => {
                              const name = participant.isManual
                                ? (participant.pseudo || 'Unknown')
                                : (participant.user?.username || participant.user?.discordUsername || 'Unknown');
                              setStaffNotesParticipant({ id: participant.id, name, notes: participant.staffNotes || null });
                              setShowStaffNotesModal(true);
                            }}
                            className={`p-1.5 rounded transition ${
                              participant.staffNotes
                                ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                                : 'bg-gray-600 hover:bg-gray-500 text-white'
                            }`}
                            title={t.tournaments.admin.staffNotesButton || 'Staff notes'}
                          >
                            <StickyNote size={14} />
                          </button>
                          {canEditTournament &&
                            tournament?.status === TournamentStatus.ONGOING &&
                            participant.role === ParticipantRole.PLAYER &&
                            participant.status === ParticipantStatus.APPROVED &&
                            (() => {
                              const playerStanding = standings.find(s => s.participantId === participant.id);
                              return !playerStanding?.isDropped;
                            })() && (
                            <button
                              onClick={() => handleDrop(participant.id)}
                              disabled={dropMutation.isPending}
                              className="p-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded transition disabled:opacity-50"
                              title={t.tournaments.admin.dropFromTournament}
                            >
                              <LogOut size={14} />
                            </button>
                          )}
                          {canEditTournament && participant.role === ParticipantRole.PLAYER &&
                            participant.status === ParticipantStatus.APPROVED &&
                            tournament?.status === TournamentStatus.PUBLISHED && (
                            <button
                              onClick={() => waitlistMutation.mutate(participant.id)}
                              disabled={waitlistMutation.isPending}
                              className="p-1.5 bg-yellow-600 hover:bg-yellow-700 text-white rounded transition disabled:opacity-50"
                              title={t.tournaments.admin.waitlist}
                            >
                              <ListX size={14} />
                            </button>
                          )}
                          {/* Manual check-in button */}
                          {canEditTournament &&
                            participant.role === ParticipantRole.PLAYER &&
                            participant.status === ParticipantStatus.APPROVED &&
                            tournament?.status === TournamentStatus.PUBLISHED &&
                            tournament?.checkInEnabled &&
                            !participant.checkedIn && (() => {
                              const hasDeck = !!participant.tournamentDeckId || !!participant.hasDeck;
                              const deckRequired = tournament?.requireDeckRegistration;
                              const hasColors = participant.colors && participant.colors.length > 0;
                              const colorsRequired = tournament?.requireColors && !tournament?.requireDeckRegistration;
                              const canCheckIn = (!deckRequired || hasDeck) && (!colorsRequired || hasColors);
                              const missingDeck = deckRequired && !hasDeck;
                              const missingColors = colorsRequired && !hasColors;
                              return (
                                <button
                                  onClick={() => canCheckIn && adminCheckInMutation.mutate(participant.id)}
                                  disabled={adminCheckInMutation.isPending || !canCheckIn}
                                  className={`p-1.5 text-white rounded transition disabled:opacity-50 ${
                                    canCheckIn
                                      ? 'bg-green-600 hover:bg-green-700'
                                      : 'bg-gray-600 cursor-not-allowed'
                                  }`}
                                  title={canCheckIn
                                    ? ((t.tournaments.checkIn as any)?.manualCheckIn || 'Manual check-in')
                                    : missingDeck
                                      ? ((t.tournaments.checkIn as any)?.deckRequiredTitle || 'Deck requis')
                                      : missingColors
                                        ? ((t.tournaments.checkIn as any)?.colorsRequiredTitle || 'Couleurs requises')
                                        : ''
                                  }
                                >
                                  <CheckCircle size={14} />
                                </button>
                              );
                            })()}
                          {/* Cancel check-in button */}
                          {canEditTournament &&
                            participant.role === ParticipantRole.PLAYER &&
                            participant.status === ParticipantStatus.APPROVED &&
                            tournament?.status === TournamentStatus.PUBLISHED &&
                            tournament?.checkInEnabled &&
                            participant.checkedIn && (
                            <button
                              onClick={() => cancelCheckInMutation.mutate(participant.id)}
                              disabled={cancelCheckInMutation.isPending}
                              className="p-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded transition disabled:opacity-50"
                              title={(t.tournaments.checkIn as any)?.cancelCheckIn || 'Cancel check-in'}
                            >
                              <XCircle size={14} />
                            </button>
                          )}
                          {canEditTournament && (participant.status === ParticipantStatus.PENDING ||
                            participant.status === ParticipantStatus.WAITLISTED) && (
                            <>
                              <button
                                onClick={() => handleApprove(participant.id)}
                                disabled={approveMutation.isPending}
                                className="p-1.5 bg-green-600 hover:bg-green-700 text-white rounded transition disabled:opacity-50"
                                title={t.tournaments.admin.approve}
                              >
                                <CheckCircle size={14} />
                              </button>
                              <button
                                onClick={() => handleReject(participant.id)}
                                disabled={rejectMutation.isPending}
                                className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded transition disabled:opacity-50"
                                title={t.tournaments.admin.reject}
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                          {canEditTournament && (participant.status === ParticipantStatus.APPROVED ||
                            participant.status === ParticipantStatus.REJECTED ||
                            participant.status === ParticipantStatus.WITHDRAWN) && (() => {
                              // Cannot remove participant if tournament is completed
                              // or if tournament is ongoing with rounds already generated
                              const cannotRemove = tournament?.status === TournamentStatus.COMPLETED ||
                                (tournament?.status === TournamentStatus.ONGOING && rounds.length > 0);

                              return !cannotRemove;
                            })() && (
                            <button
                              onClick={() => handleRemove(participant.id)}
                              disabled={removeMutation.isPending}
                              className="p-1.5 bg-gray-600 hover:bg-gray-500 text-white rounded transition disabled:opacity-50"
                              title={t.tournaments.admin.remove}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                            </div>
                          </div>
                        </div>
                    );
                  })}
                  </div>
                </div>
              ))}
            </div>
          ) : activeTab === 'participants' ? (
            <div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
              <Users size={48} className="mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 text-lg">{t.tournaments.admin.noParticipants}</p>
            </div>
          ) : null}

          {/* History Tab Content */}
          {activeTab === 'history' && (
            <div className="md:bg-gray-800 md:rounded-xl md:p-6 md:border md:border-gray-700">
              <TournamentHistory tournamentId={id!} />
            </div>
          )}

          {/* Settings Tab Content */}
          {activeTab === 'settings' && (canEditTournament || isStaffHeadJudge || isStaffJudge) && (
            <div className="md:bg-gray-800 md:rounded-xl md:p-6 md:border md:border-gray-700 space-y-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Settings size={24} className="text-purple-400" />
                {t.tournaments.admin.settingsTab}
              </h2>

              {/* Actions Section */}
              {canEditTournament && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">{t.tournaments.admin.actions}</h3>
                  <div className="flex flex-wrap gap-3">
                    {/* Edit Button */}
                    {tournament.status !== TournamentStatus.CANCELLED && (
                      <button
                        onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/edit`)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                      >
                        <Edit size={18} />
                        {t.tournaments.admin.edit}
                      </button>
                    )}

                    {/* Duplicate Button */}
                    <button
                      onClick={() => navigate('/tournaments/new', {
                        state: {
                          duplicate: {
                            name: tournament.name,
                            playType: tournament.playType,
                            location: tournament.location,
                            description: tournament.description,
                            maxPlayers: tournament.maxPlayers,
                            entryFee: tournament.entryFee,
                            format: tournament.format,
                            proxiesAllowed: tournament.proxiesAllowed,
                            allowedProxySets: tournament.allowedProxySets,
                            streamUrl: tournament.streamUrl,
                            isPublic: tournament.isPublic,
                            organizedBy: tournament.organizedBy,
                            timezone: tournament.timezone,
                            structure: tournament.structure,
                            topCutSize: tournament.topCutSize,
                            topCutMatchFormat: tournament.topCutMatchFormat,
                            topCutRoundDurationMinutes: tournament.topCutRoundDurationMinutes,
                            thirdPlaceMatch: tournament.thirdPlaceMatch,
                            isInterTeam: tournament.isInterTeam,
                            numberOfRounds: tournament.numberOfRounds,
                            matchFormat: tournament.matchFormat,
                            roundDurationMinutes: tournament.roundDurationMinutes,
                            requireDeckRegistration: tournament.requireDeckRegistration,
                            requireColors: tournament.requireColors,
                            requireApproval: tournament.requireApproval,
                            checkInEnabled: tournament.checkInEnabled,
                            checkInStartMinutes: tournament.checkInStartMinutes,
                            checkInEndMinutes: tournament.checkInEndMinutes,
                          }
                        }
                      })}
                      className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                    >
                      <Copy size={18} />
                      {t.tournaments.admin.duplicate || 'Dupliquer'}
                    </button>

                    {/* Broadcast Message Button */}
                    <button
                      onClick={() => setShowBroadcastModal(true)}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                    >
                      <MessageSquare size={18} />
                      {t.tournaments.admin.broadcastMessageButton || 'Message de diffusion'}
                    </button>

                    {/* Publish Button (DRAFT only) */}
                    {tournament.status === TournamentStatus.DRAFT && (
                      <button
                        onClick={handlePublish}
                        disabled={publishMutation.isPending}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50"
                      >
                        <CheckCircle size={18} />
                        {t.tournaments.admin.publish}
                      </button>
                    )}

                    {/* Start Button (PUBLISHED only) */}
                    {tournament.status === TournamentStatus.PUBLISHED && (() => {
                      const approvedPlayersCount = participants?.filter(
                        p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
                      ).length || 0;
                      const canStart = approvedPlayersCount >= 2;

                      return (
                        <div className="relative group">
                          <button
                            onClick={handleStart}
                            disabled={startMutation.isPending || !canStart}
                            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <PlayCircle size={18} />
                            {t.tournaments.admin.start}
                          </button>
                          {!canStart && (
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                              {t.tournaments.admin.minimumTwoPlayers || 'Minimum 2 joueurs approuvés requis'}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Cancel Start Button (ONGOING, no rounds published) */}
                    {tournament.status === TournamentStatus.ONGOING && !rounds.some(r => r.isPublished) && (
                      <button
                        onClick={handleCancelStart}
                        disabled={cancelStartMutation.isPending}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50"
                      >
                        <Undo2 size={18} />
                        {t.tournaments.admin.cancelStart}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Tools Section */}
              {((canEditTournament || isStaffHeadJudge) && tournament.status === TournamentStatus.ONGOING) ||
               (tournament.requireDeckRegistration &&
                (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) &&
                (isStaffHeadJudge || isStaffJudge ||
                 (canEditTournament && (tournament.status === TournamentStatus.COMPLETED || tournament.publicDecklists)))) ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">{t.tournaments.admin.tools || 'Outils'}</h3>
                  <div className="flex flex-wrap gap-3">
                    {/* Recalculate Standings Button */}
                    {(canEditTournament || isStaffHeadJudge) && tournament.status === TournamentStatus.ONGOING && (
                      <button
                        onClick={() => recalculateStandingsMutation.mutate()}
                        disabled={recalculateStandingsMutation.isPending}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50"
                        title={t.tournaments.admin.recalculateStandingsTooltip || 'Forcer le recalcul du classement'}
                      >
                        <RefreshCw size={18} className={recalculateStandingsMutation.isPending ? 'animate-spin' : ''} />
                        {t.tournaments.admin.recalculateStandings || 'Recalculer classement'}
                      </button>
                    )}

                    {/* Export Decks Button */}
                    {tournament.requireDeckRegistration &&
                     (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) &&
                     (isStaffHeadJudge || isStaffJudge ||
                      (canEditTournament && (tournament.status === TournamentStatus.COMPLETED || tournament.publicDecklists))) && (
                      <button
                        onClick={() => setShowExportDecksModal(true)}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                      >
                        <Download size={18} />
                        {t.tournaments.exportDecks}
                      </button>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Broadcast Message Section */}
              {tournament.broadcastMessage && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <MessageSquare size={18} className="text-purple-400" />
                    {t.tournaments.admin.broadcastMessageTitle || 'Message de diffusion'}
                  </h3>
                  <div className="p-4 bg-purple-900/20 border border-purple-600/30 rounded-lg">
                    <p className="text-gray-200 whitespace-pre-wrap">{tournament.broadcastMessage}</p>
                  </div>
                </div>
              )}

              {/* Quick Options Section */}
              {(canEditTournament || (isStaffHeadJudge && (tournament.requireDeckRegistration || tournament.requireColors))) && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">{t.tournaments.admin.quickOptions || 'Options rapides'}</h3>

                  {/* Public Tournament Toggle (only for Creator, TO, Admin) */}
                  {canEditTournament && (
                    <div className="flex items-start justify-between gap-4 p-4 bg-gray-700/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-white">
                          {t.tournaments.admin.publicTournament || 'Tournoi public'}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {t.tournaments.admin.publicTournamentDescription || 'Le tournoi sera visible par tout le monde dans la liste des tournois du site'}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tournament.isPublic}
                          onChange={(e) => updateSettingsMutation.mutate({ isPublic: e.target.checked })}
                          disabled={updateSettingsMutation.isPending}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  )}

                  {/* Standings toggles (only for Creator, TO, Admin; pointless once everything is revealed) */}
                  {canEditTournament && tournament.status !== TournamentStatus.COMPLETED && (
                    <div className="flex items-start justify-between gap-4 p-4 bg-gray-700/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-white">
                          {t.tournaments.admin.publicStandings}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {t.tournaments.admin.publicStandingsDescription}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={t.tournaments.admin.publicStandings}
                          checked={tournament.publicStandings}
                          onChange={(e) => updateSettingsMutation.mutate({ publicStandings: e.target.checked })}
                          disabled={updateSettingsMutation.isPending}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  )}

                  {canEditTournament && tournament.status !== TournamentStatus.COMPLETED && (
                    <div className="flex items-start justify-between gap-4 p-4 bg-gray-700/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-white">
                          {t.tournaments.admin.liveStandings}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {t.tournaments.admin.liveStandingsDescription}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={t.tournaments.admin.liveStandings}
                          checked={tournament.liveStandings}
                          onChange={(e) => updateSettingsMutation.mutate({ liveStandings: e.target.checked })}
                          disabled={updateSettingsMutation.isPending}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  )}

                  {/* Public Colors Toggle (Creator, TO, Head Judge, Admin - if deck registration or colors are required) */}
                  {(tournament.requireDeckRegistration || tournament.requireColors) && (canEditTournament || isStaffHeadJudge) && (
                    <div className="flex items-start justify-between gap-4 p-4 bg-gray-700/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-white">
                          {t.tournaments.admin.publicColors}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {t.tournaments.admin.publicColorsDescription}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tournament.publicColors || tournament.publicDecklists}
                          onChange={(e) => updateSettingsMutation.mutate(
                            e.target.checked ? { publicColors: true } : { publicColors: false, publicDecklists: false }
                          )}
                          disabled={updateSettingsMutation.isPending}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  )}

                  {/* Public Decklists Toggle (only if deck registration is required and colors are already public) */}
                  {tournament.requireDeckRegistration && (canEditTournament || isStaffHeadJudge) &&
                   (tournament.publicColors || tournament.publicDecklists) && (
                    <div className="flex items-start justify-between gap-4 p-4 ml-6 bg-gray-700/50 rounded-lg border-l-2 border-purple-500/50">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-white">
                          {t.tournaments.admin.publicDecklists}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {t.tournaments.admin.publicDecklistsDescription}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tournament.publicDecklists}
                          onChange={(e) => updateSettingsMutation.mutate({ publicDecklists: e.target.checked })}
                          disabled={updateSettingsMutation.isPending}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Staff Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">{t.tournaments.admin.staffTab}</h3>

                {/* Staff by role */}
                {(() => {
                  const admins = tournament.staff?.filter(s => s.roles?.includes(TournamentRole.ADMIN)) || [];
                  const headJudgesOnly = tournament.staff?.filter(s => s.roles?.includes(TournamentRole.HEAD_JUDGE) && !s.roles?.includes(TournamentRole.ADMIN)) || [];
                  const judgesOnly = tournament.staff?.filter(s => s.roles?.includes(TournamentRole.JUDGE) && !s.roles?.includes(TournamentRole.ADMIN) && !s.roles?.includes(TournamentRole.HEAD_JUDGE)) || [];

                  const getRoleLabel = (role: TournamentRole) => {
                    switch (role) {
                      case TournamentRole.ADMIN:
                        return t.tournaments.roles?.admin || 'Admin';
                      case TournamentRole.HEAD_JUDGE:
                        return t.tournaments.roles?.headJudge || 'Head Judge';
                      case TournamentRole.JUDGE:
                        return t.tournaments.roles?.judge || 'Judge';
                      default:
                        return role;
                    }
                  };

                  const getRoleIcon = (role: TournamentRole) => {
                    switch (role) {
                      case TournamentRole.ADMIN:
                        return <Trophy size={18} className="text-blue-400" />;
                      case TournamentRole.HEAD_JUDGE:
                        return <Gavel size={18} className="text-amber-400" />;
                      case TournamentRole.JUDGE:
                        return <Gavel size={18} className="text-gray-400" />;
                      default:
                        return null;
                    }
                  };

                  const renderStaffMember = (staffMember: { id: string; userId: string; user: { avatar?: string | null; username?: string | null; discordUsername?: string | null } }, isCreator?: boolean) => (
                    <div key={staffMember.id} className={`flex items-center gap-2 p-2 rounded-lg ${isCreator ? 'bg-purple-900/30 border border-purple-700' : 'bg-gray-600/50'}`}>
                      <Avatar
                        src={staffMember.user.avatar}
                        username={staffMember.user.username || staffMember.user.discordUsername}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                          {staffMember.userId === user?.id && (
                            <span className="text-xs text-purple-400 ml-1">{t.tournaments.admin.you}</span>
                          )}
                        </p>
                        {isCreator && (
                          <p className="text-xs text-purple-300 flex items-center gap-1">
                            <Crown size={12} />
                            {t.tournaments.staffManager?.creatorRole || 'Tournament Creator'}
                          </p>
                        )}
                      </div>
                    </div>
                  );

                  const renderStaffSection = (staffList: typeof admins, title: string, role: TournamentRole, includeCreator?: boolean) => {
                    const totalCount = includeCreator ? staffList.length + 1 : staffList.length;
                    if (totalCount === 0) return null;
                    return (
                      <div className="p-4 bg-gray-700/50 rounded-lg">
                        <h4 className="text-base font-medium text-white mb-3 flex items-center gap-2">
                          {getRoleIcon(role)}
                          {title} ({totalCount})
                        </h4>
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                          {includeCreator && renderStaffMember({
                            id: 'creator',
                            userId: tournament.creatorId,
                            user: tournament.creator
                          }, true)}
                          {staffList.map((staff) => renderStaffMember(staff))}
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-4">
                      {renderStaffSection(admins, getRoleLabel(TournamentRole.ADMIN), TournamentRole.ADMIN, true)}
                      {renderStaffSection(headJudgesOnly, getRoleLabel(TournamentRole.HEAD_JUDGE), TournamentRole.HEAD_JUDGE)}
                      {renderStaffSection(judgesOnly, getRoleLabel(TournamentRole.JUDGE), TournamentRole.JUDGE)}
                    </div>
                  );
                })()}
              </div>

              {/* Permissions Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Shield size={18} className="text-purple-400" />
                  {t.tournaments.admin.permissionsTab || 'Permissions'}
                </h3>
                <div className="p-4 bg-gray-700/50 rounded-lg overflow-x-auto">
                  <PermissionsTable />
                </div>
              </div>
            </div>
          )}
        </main>

        <Footer />
      </div>

      {/* Decklist View Modal */}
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

      {showBroadcastModal && (
        <BroadcastMessageModal
          currentMessage={tournament.broadcastMessage || null}
          onSave={async (message) => await updateBroadcastMutation.mutateAsync(message)}
          onClose={() => setShowBroadcastModal(false)}
        />
      )}

      {showStaffNotesModal && staffNotesParticipant && (
        <StaffNotesModal
          participantName={staffNotesParticipant.name}
          currentNotes={staffNotesParticipant.notes}
          onSave={async (notes) => {
            await staffNotesMutation.mutateAsync({ participantId: staffNotesParticipant.id, staffNotes: notes });
          }}
          onClose={() => {
            setShowStaffNotesModal(false);
            setStaffNotesParticipant(null);
          }}
        />
      )}

      {/* Export Tournament Decks Modal */}
      {showExportDecksModal && tournament && (
        <ExportTournamentDecksModal
          isOpen={showExportDecksModal}
          onClose={() => setShowExportDecksModal(false)}
          tournament={tournament}
          standings={standings}
        />
      )}

      {/* Add Manual Participants Modal */}
      {showAddManualParticipantsModal && tournament && (
        <AddManualParticipantsModal
          tournamentId={tournament.id}
          requireColors={tournament.requireColors}
          onAdd={async (participants) => { await addManualParticipantsMutation.mutateAsync(participants); }}
          onClose={() => setShowAddManualParticipantsModal(false)}
        />
      )}

      {/* Publish Dialog */}
      <ConfirmDialog
        isOpen={showPublishDialog}
        onClose={() => setShowPublishDialog(false)}
        onConfirm={handleConfirmPublish}
        title={t.tournaments.admin.publishDialog.title}
        message={t.tournaments.admin.publishDialog.message}
        confirmLabel={t.tournaments.admin.publishDialog.confirm}
        cancelLabel={t.tournaments.admin.publishDialog.cancel}
        variant="info"
      />

      {/* Start Dialog */}
      <ConfirmDialog
        isOpen={showStartDialog}
        onClose={() => setShowStartDialog(false)}
        onConfirm={handleConfirmStart}
        title={t.tournaments.admin.startDialog.title}
        message={t.tournaments.admin.startDialog.message}
        confirmLabel={t.tournaments.admin.startDialog.confirm}
        cancelLabel={t.tournaments.admin.startDialog.cancel}
        variant="warning"
      />

      {/* Start With Exclusions Dialog */}
      <ConfirmDialog
        isOpen={showStartWithExclusionsDialog}
        onClose={() => {
          setShowStartWithExclusionsDialog(false);
          setNonCheckedInPlayers([]);
        }}
        onConfirm={handleConfirmStartWithExclusions}
        title={(t.tournaments.admin as any).startWithExclusionsDialog?.title || 'Players Not Checked-In'}
        message={(t.tournaments.admin as any).startWithExclusionsDialog?.message || 'The following players have not checked in and will be excluded from the tournament:'}
        confirmLabel={(t.tournaments.admin as any).startWithExclusionsDialog?.confirm || 'Start Anyway'}
        cancelLabel={(t.tournaments.admin as any).startWithExclusionsDialog?.cancel || 'Cancel'}
        variant="warning"
      >
        <ul className="mt-3 space-y-1 max-h-48 overflow-y-auto">
          {nonCheckedInPlayers.map((player) => (
            <li key={player.id} className="text-sm text-orange-300 flex items-center gap-2">
              <XCircle size={14} />
              {player.username}
            </li>
          ))}
        </ul>
      </ConfirmDialog>

      {/* Cancel Start Dialog */}
      <ConfirmDialog
        isOpen={showCancelStartDialog}
        onClose={() => setShowCancelStartDialog(false)}
        onConfirm={handleConfirmCancelStart}
        title={t.tournaments.admin.cancelStartDialog.title}
        message={t.tournaments.admin.cancelStartDialog.message}
        confirmLabel={t.tournaments.admin.cancelStartDialog.confirm}
        cancelLabel={t.tournaments.admin.cancelStartDialog.cancel}
        variant="warning"
      />

      {/* Rounds Validation Dialog */}
      {tournament && participants && (
        <RoundsValidationModal
          isOpen={showRoundsValidationDialog}
          onClose={() => setShowRoundsValidationDialog(false)}
          onStartAnyway={handleStartAnyway}
          onStartWithRecommended={handleStartWithRecommended}
          currentRounds={tournament.numberOfRounds ?? null}
          recommendedRounds={getRecommendedRounds(
            participants.filter(
              p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
            ).length
          )}
          playerCount={
            participants.filter(
              p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
            ).length
          }
        />
      )}

      {/* Cancel Dialog */}
      <ConfirmDialog
        isOpen={showCancelDialog}
        onClose={() => setShowCancelDialog(false)}
        onConfirm={handleConfirmCancel}
        title={t.tournaments.admin.cancelDialog.title}
        message={t.tournaments.admin.cancelDialog.message}
        confirmLabel={t.tournaments.admin.cancelDialog.confirm}
        cancelLabel={t.tournaments.admin.cancelDialog.cancel}
        variant="danger"
      />

      {/* Approve Participant Dialog */}
      <ConfirmDialog
        isOpen={showApproveDialog}
        onClose={() => {
          setShowApproveDialog(false);
          setSelectedParticipantId(null);
          setOverwriteStreamLink(false);
        }}
        onConfirm={handleConfirmApprove}
        title={t.tournaments.admin.approveDialog.title}
        message={t.tournaments.admin.approveDialog.message}
        confirmLabel={t.tournaments.admin.approveDialog.confirm}
        cancelLabel={t.tournaments.admin.approveDialog.cancel}
        variant="info"
      >
        {/* Show checkbox only for streamers with streamUrl */}
        {(() => {
          const selectedParticipant = participants?.find(p => p.id === selectedParticipantId);
          if (selectedParticipant?.role === ParticipantRole.STREAMER && selectedParticipant?.streamUrl) {
            return (
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="overwrite-stream"
                  checked={overwriteStreamLink}
                  onChange={(e) => setOverwriteStreamLink(e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                />
                <label htmlFor="overwrite-stream" className="text-sm text-gray-300">
                  {t.tournaments.admin.approveDialog.overwriteStreamUrl || 'Écraser le lien du stream du tournoi avec celui du streamer'}
                </label>
              </div>
            );
          }
          return null;
        })()}
      </ConfirmDialog>

      {/* Reject Participant Dialog */}
      <ConfirmDialog
        isOpen={showRejectDialog}
        onClose={() => {
          setShowRejectDialog(false);
          setSelectedParticipantId(null);
        }}
        onConfirm={handleConfirmReject}
        title={t.tournaments.admin.rejectDialog.title}
        message={t.tournaments.admin.rejectDialog.message}
        confirmLabel={t.tournaments.admin.rejectDialog.confirm}
        cancelLabel={t.tournaments.admin.rejectDialog.cancel}
        variant="warning"
      />

      {/* Remove Participant Dialog */}
      <ConfirmDialog
        isOpen={showRemoveDialog}
        onClose={() => {
          setShowRemoveDialog(false);
          setSelectedParticipantId(null);
        }}
        onConfirm={handleConfirmRemove}
        title={t.tournaments.admin.removeDialog.title}
        message={t.tournaments.admin.removeDialog.message}
        confirmLabel={t.tournaments.admin.removeDialog.confirm}
        cancelLabel={t.tournaments.admin.removeDialog.cancel}
        variant="danger"
      />

      {/* Drop Player Dialog */}
      <ConfirmDialog
        isOpen={showDropDialog}
        onClose={() => {
          setShowDropDialog(false);
          setSelectedParticipantId(null);
        }}
        onConfirm={handleConfirmDrop}
        title={t.tournaments.admin.dropDialog.title}
        message={t.tournaments.admin.dropDialog.message}
        confirmLabel={t.tournaments.admin.dropDialog.confirm}
        cancelLabel={t.tournaments.admin.dropDialog.cancel}
        variant="danger"
      />
    </>
  );
}
