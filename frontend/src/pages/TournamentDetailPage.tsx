import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTranslation } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { MatchLoreCounter } from '../components/tournaments/MatchLoreCounter';
import { MatchChat } from '../components/tournaments/MatchChat';
import {
  TournamentStatus,
  ParticipantRole,
  ParticipantStatus,
  TournamentPlayType,
  TournamentFormat,
  TournamentStructure,
  TournamentRole,
  MatchResultType
} from '../types/tournament.types';
import {
  Calendar,
  MapPin,
  Users,
  Trophy,
  Euro,
  Shield,
  Wifi,
  Store,
  CheckCircle,
  Clock,
  AlertCircle,
  Info,
  ExternalLink,
  Printer,
  User,
  Video,
  Hash,
  Target,
  FileCheck,
  LogOut,
  LogIn,
  Flag,
  Infinity,
  Copyright,
  Circle,
  Share2,
  Copy,
  Check,
  X,
  Award,
  Hourglass,
  Gem,
  ActivitySquare,
  Activity,
  BarChart3,
  MessageSquare,
  AlertTriangle,
  Search,
  Volume2,
  Layers,
  GitBranch,
  ChevronDown,
  ChevronRight,
  Settings,
  Eye,
  EyeOff,
  Book,
  Wrench,
  BadgeInfo,
  Download,
  Image,
  PieChart
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { formatTournamentDateWithTimezone } from '../utils/dateUtils';
import { slugify } from '../utils/slugUtils';
import { GoogleMap } from '../components/common/GoogleMap';
import { Avatar } from '../components/common/Avatar';
import { ColorIcons, sortColors } from '../components/cards/ColorIcon';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { TournamentRegistrationModal } from '../components/tournaments/TournamentRegistrationModal';
import { RoundsView } from '../components/tournaments/RoundsView';
import { StandingsView } from '../components/tournaments/StandingsView';
import { ReportButton } from '../components/reports/ReportButton';
import { BracketView } from '../components/tournaments/BracketView';
import { Podium } from '../components/tournaments/Podium';
import { TeamPodium } from '../components/tournaments/TeamPodium';
import { ResultModal } from '../components/tournaments/ResultModal';
import { MatchIncidentModal } from '../components/tournaments/MatchIncidentModal';
import { DecklistViewModal } from '../components/tournaments/DecklistViewModal';
import { TournamentImageExporter, downloadTournamentImage, copyTournamentImageToClipboard } from '../components/tournaments/TournamentImageExporter';
import { TournamentStatsView } from '../components/tournaments/TournamentStatsView';
import { sanitizeHtml } from '../utils/sanitizeHtml';

// Color map for gradient text
const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

function getTitleGradientStyle(colors: string[]): React.CSSProperties {
  const textStroke = {
    WebkitTextStroke: '0.5px rgba(255, 255, 255, 0.3)',
  } as React.CSSProperties;

  if (colors.length === 0) {
    return { color: '#FFFFFF' };
  }

  const sorted = sortColors(colors);

  if (sorted.length === 1) {
    const color = COLOR_MAP[sorted[0]] || '#FFFFFF';
    return { color, ...textStroke };
  }
  const gradientColors = sorted.map(c => COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    backgroundImage: `linear-gradient(to right, ${gradientColors})`,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    ...textStroke,
  };
}
import { TournamentCheckInModal } from '../components/tournaments/TournamentCheckInModal';
import { DeckSelector } from '../components/tournaments/DeckSelector';
import { useTournamentSocket } from '../hooks/useTournamentSocket';
// Helper to check if we're in check-in period
// If checkInEndMinutes is 0, check-in remains open as long as tournament status is PUBLISHED
function isInCheckInPeriod(tournament: {
  startDate: Date;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
  status?: TournamentStatus;
}): boolean {
  if (!tournament.checkInEnabled) return false;

  const now = new Date();
  const startDate = new Date(tournament.startDate);
  const checkInStartMinutes = tournament.checkInStartMinutes ?? 60;
  const checkInEndMinutes = tournament.checkInEndMinutes ?? 0;

  const checkInStart = new Date(startDate.getTime() - checkInStartMinutes * 60 * 1000);

  // Check if we've passed the start time
  if (now < checkInStart) {
    return false;
  }

  // If checkInEndMinutes is 0, check-in remains open as long as tournament is PUBLISHED
  if (checkInEndMinutes === 0) {
    if (tournament.status !== undefined) {
      return tournament.status === TournamentStatus.PUBLISHED;
    }
    // Fallback: check if we haven't passed the start date
    return now <= startDate;
  }

  // Normal case: check against the end time
  const checkInEnd = new Date(startDate.getTime() - checkInEndMinutes * 60 * 1000);
  return now <= checkInEnd;
}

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
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [qrCodeCopied, setQrCodeCopied] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [showQrCodeFullscreen, setShowQrCodeFullscreen] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'rounds' | 'standings' | 'bracket' | 'stats'>('info');
  const [showDecklistModal, setShowDecklistModal] = useState(false);
  const [selectedTournamentDeckId, setSelectedTournamentDeckId] = useState<string | null>(null);
  const [selectedPlayerName, setSelectedPlayerName] = useState<string>('');
  const [selectedPlayerAvatar, setSelectedPlayerAvatar] = useState<string | null>(null);
  const [showModifyDeckModal, setShowModifyDeckModal] = useState(false);
  const [modifyDeckSelectedId, setModifyDeckSelectedId] = useState<string | undefined>(undefined);
  const [showMyDeckModal, setShowMyDeckModal] = useState(false);
  const [showDeckInfo, setShowDeckInfo] = useState(false);
  const [showColorsInfo, setShowColorsInfo] = useState(false);
  const [showModifyColorsModal, setShowModifyColorsModal] = useState(false);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [participantSearchQuery, setParticipantSearchQuery] = useState('');
  const [expandedParticipantSections, setExpandedParticipantSections] = useState<Set<string>>(new Set(['approved']));
  const [now, setNow] = useState(new Date());
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  // Check if Web Share API is available
  useEffect(() => {
    setCanShare(!!navigator.share);
  }, []);

  // Generate QR code when share modal opens
  useEffect(() => {
    if (showShareModal && tournament) {
      const tournamentUrl = `${window.location.origin}/tournaments/${id}/${slugify(tournament.name)}`;
      QRCode.toDataURL(tournamentUrl, {
        width: 200,
        margin: 2,
        color: {
          dark: '#FFFFFF',
          light: '#1F2937',
        },
      }).then(setQrCodeDataUrl).catch(console.error);

      // Reset copied state when modal opens
      setQrCodeCopied(false);
      setLinkCopied(false);
    }
  }, [showShareModal, tournament, id]);

  // Detect mobile device via user agent AND screen size (must be below md breakpoint 768px)
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
      const isMobileScreen = window.innerWidth < 768; // md breakpoint
      setIsMobileDevice(isMobileUA && isMobileScreen);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Update current time every second for countdowns
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Format countdown helper with translations
  const formatCountdown = (targetDate: Date): string | null => {
    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    // Time unit abbreviations by language
    const units = {
      fr: { d: 'j', h: 'h', m: 'm', s: 's' },
      en: { d: 'd', h: 'h', m: 'm', s: 's' },
      de: { d: 'T', h: 'h', m: 'm', s: 's' },
      it: { d: 'g', h: 'h', m: 'm', s: 's' },
    };
    const u = units[language as keyof typeof units] || units.en;

    if (days > 0) {
      return `${days}${u.d} ${hours}${u.h} ${minutes}${u.m}`;
    } else if (hours > 0) {
      return `${hours}${u.h} ${minutes}${u.m} ${seconds}${u.s}`;
    } else {
      return `${minutes}${u.m} ${seconds}${u.s}`;
    }
  };

  // Fetch broadcast message (WebSocket handles real-time updates via useTournamentSocket)
  const { data: broadcastMessage } = useQuery({
    queryKey: ['broadcastMessage', id],
    queryFn: () => tournamentService.getBroadcastMessage(id!),
    enabled: !!id && tournament?.status === TournamentStatus.ONGOING,
  });

  // Fetch rounds (only for ONGOING or COMPLETED tournaments)
  // WebSocket handles real-time updates via useTournamentSocket
  const { data: rounds = [] } = useQuery({
    queryKey: ['rounds', id],
    queryFn: () => tournamentService.getRounds(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
  });

  // Fetch standings (only for ONGOING or COMPLETED tournaments)
  // WebSocket handles real-time updates via useTournamentSocket
  const { data: standings = [] } = useQuery({
    queryKey: ['standings', id],
    queryFn: () => tournamentService.getStandings(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
  });

  // Fetch team standings for all tournaments that are ONGOING or COMPLETED
  const { data: teamStandings = [] } = useQuery({
    queryKey: ['team-standings', id],
    queryFn: () => tournamentService.getTeamStandings(id!),
    enabled: !!id && (tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED),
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

  // Update deck during check-in phase mutation
  const updateCheckInDeckMutation = useMutation({
    mutationFn: (deckId: string | null) => tournamentService.updateCheckInDeck(id!, deckId),
    onSuccess: async () => {
      // Invalidate and refetch tournament data to get new tournamentDeckId
      await queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      await queryClient.refetchQueries({ queryKey: ['tournament', id] });
      // Also invalidate any cached tournament deck views (old tournamentDeckId may be stale)
      await queryClient.invalidateQueries({ queryKey: ['tournament-deck'] });
      showToast((t.tournaments.checkIn as any)?.modifyDeckSuccess || 'Deck updated', 'success');
      setShowModifyDeckModal(false);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || (t.tournaments.checkIn as any)?.modifyDeckError || 'Error updating deck', 'error');
    },
  });

  // Update participant colors mutation
  const updateColorsMutation = useMutation({
    mutationFn: (colors: string[]) => tournamentService.updateParticipantColors(id!, colors),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      await queryClient.refetchQueries({ queryKey: ['tournament', id] });
      showToast((t.tournaments.detail as any)?.colorsUpdated || 'Colors updated', 'success');
      setShowModifyColorsModal(false);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || (t.tournaments.detail as any)?.colorsUpdateError || 'Error updating colors', 'error');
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

  const userParticipation = tournament?.userParticipation;
  const isRegistered = userParticipation &&
    userParticipation.status !== ParticipantStatus.WITHDRAWN &&
    userParticipation.status !== ParticipantStatus.REJECTED;

  // Get user's staff roles if they're in staff
  const userStaffEntry = tournament?.staff?.find(s => s.userId === user?.id);
  const isStaffAdmin = userStaffEntry?.roles?.includes(TournamentRole.ADMIN);
  const isStaffHeadJudge = userStaffEntry?.roles?.includes(TournamentRole.HEAD_JUDGE);
  const isStaffJudge = userStaffEntry?.roles?.includes(TournamentRole.JUDGE);
  const isAnyStaff = !!userStaffEntry;

  // Can manage tournament settings (edit, publish, start, cancel)
  // Only admins (creator, staff ADMIN, or LH admin)
  const canManageTournament = tournament && user && (
    tournament.creatorId === user.id ||
    isStaffAdmin ||
    user.role === 'ADMIN'
  );

  // Can manage rounds and results (generate, publish, delete rounds, edit matches)
  // Only admins (creator, staff ADMIN, or LH admin)
  const canGenerateRounds = tournament && user && (
    tournament.creatorId === user.id ||
    isStaffAdmin ||
    user.role === 'ADMIN'
  );

  // Can access the admin page
  // Includes all staff members who can view and perform their specific actions
  const canAccessAdminPage = tournament && user && (
    tournament.creatorId === user.id ||
    isAnyStaff ||
    user.role === 'ADMIN'
  );

  // Can view decklists (any judge - staff HEAD_JUDGE or JUDGE)
  const canViewDecklists = tournament && user && (
    isStaffHeadJudge ||
    isStaffJudge
  );

  // Can view colors (same logic: judges can always see, or when public/completed)
  const canViewColors = tournament && (
    tournament.status === TournamentStatus.COMPLETED || // Auto-révélé à la fin
    tournament.publicColors || // Rendu public par l'admin
    tournament.publicDecklists || // Decklists publiques => couleurs publiques
    (user && (isStaffHeadJudge || isStaffJudge)) // Arbitres peuvent toujours voir
  );

  // Until completion, organizers can hide the standings or freeze them between rounds.
  // The API enforces both; staff still see hidden standings, but frozen ones are the same for all.
  const isOngoing = tournament?.status === TournamentStatus.ONGOING;
  const standingsHidden = isOngoing && !tournament.publicStandings && !canAccessAdminPage;
  const standingsNotice = isOngoing && !standingsHidden
    ? [
        !tournament.publicStandings && t.tournaments.detail.standingsHiddenStaffNotice,
        !tournament.liveStandings && t.tournaments.detail.standingsBetweenRoundsNotice,
      ].filter(Boolean).join(' ')
    : '';

  // Can view stats (judges always, or when colors are public/completed, and tournament has color data)
  const hasColorData = tournament && (tournament.requireDeckRegistration || tournament.requireColors);
  const canViewStats = hasColorData && (
    tournament.status === TournamentStatus.COMPLETED ||
    tournament.publicColors ||
    tournament.publicDecklists ||
    isStaffHeadJudge ||
    isStaffJudge
  );

  // Can start the round timer (admin, creator, staff ADMIN, or staff HEAD_JUDGE)
  const canStartTimer = tournament && user && (
    tournament.creatorId === user.id ||
    isStaffAdmin ||
    isStaffHeadJudge ||
    user.role === 'ADMIN'
  );

  // Can report results on matches (creator, any staff member, or LH admin)
  const canReportResults = tournament && user && (
    tournament.creatorId === user.id ||
    isAnyStaff ||
    user.role === 'ADMIN'
  );

  // Can add time extension to matches (any staff member or admin)
  const canAddTimeExtension = tournament && user && (
    tournament.creatorId === user.id ||
    isAnyStaff ||
    user.role === 'ADMIN'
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
      }, 2000);
    } catch (err) {
      showToast(t.tournaments.detail.linkCopyError, 'error');
    }
  };

  const handleCopyQrCode = async () => {
    if (!qrCodeDataUrl) return;

    try {
      // Convert data URL to blob
      const response = await fetch(qrCodeDataUrl);
      const blob = await response.blob();

      // Use clipboard API to copy image
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blob,
        }),
      ]);

      setQrCodeCopied(true);
      showToast(t.tournaments.detail.qrCodeCopied, 'success');
      setTimeout(() => {
        setQrCodeCopied(false);
      }, 2000);
    } catch (err) {
      // Fallback: download the image instead
      const link = document.createElement('a');
      link.download = `tournament-${id}-qrcode.png`;
      link.href = qrCodeDataUrl;
      link.click();
      showToast(t.tournaments.detail.qrCodeDownloaded, 'success');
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

  const handleViewDecklist = (tournamentDeckId: string, playerName: string, playerAvatar?: string | null) => {
    setSelectedTournamentDeckId(tournamentDeckId);
    setSelectedPlayerName(playerName);
    setSelectedPlayerAvatar(playerAvatar || null);
    setShowDecklistModal(true);
  };

  const getTournamentImage = (tournament: any) => {
    if (!tournament.imageUrl) return '';
    // Handle local paths by prepending API URL
    if (tournament.imageUrl.startsWith('/uploads/') || tournament.imageUrl.startsWith('/tournament-assets/')) {
      return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${tournament.imageUrl}`;
    }
    return tournament.imageUrl;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen page-bg flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto py-8">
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
  const waitlistedPlayers = tournament.participants?.filter(
    p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.WAITLISTED
  ).length || 0;

  // Build rich description for social media sharing
  const formattedDate = formatTournamentDateWithTimezone(tournament.startDate, tournament.timezone, tournament.playType === TournamentPlayType.REMOTE, language);
  const playTypeText = tournament.playType === TournamentPlayType.PHYSICAL ?
    (language === 'fr' ? 'Physique' : language === 'de' ? 'Physisch' : language === 'it' ? 'Fisico' : 'Physical') :
    (language === 'fr' ? 'En ligne' : language === 'de' ? 'Online' : language === 'it' ? 'Online' : 'Remote');

  const formatText = tournament.format === TournamentFormat.CORE ? 'CORE' : tournament.format === TournamentFormat.UNRESTRICTED ? 'UNRESTRICTED' : 'INFINITY';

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
      <div className="min-h-screen page-bg flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto py-8">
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
                className="w-full h-full object-cover opacity-70"
                loading="lazy"
                referrerPolicy="no-referrer"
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
                    <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-white mb-2">{tournament.name}</h1>
                    <span className={`inline-block px-4 py-1 rounded-full text-sm font-semibold ${statusBadge.color} text-white`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap justify-end">
                    <button
                      onClick={() => setShowShareModal(true)}
                      className={`p-2 rounded-lg transition flex items-center justify-center ${
                        tournament.status === TournamentStatus.COMPLETED
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white animate-pulse shadow-lg shadow-purple-500/50'
                          : 'bg-gray-700/70 hover:bg-gray-600 text-white'
                      }`}
                      title={t.tournaments.detail.share}
                    >
                      <Share2 size={18} />
                    </button>
                    {/* Hide on mobile - shown in floating buttons */}
                    {!isMobileDevice && canAccessAdminPage && (
                      <button
                        onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/admin`)}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
                      >
                        {t.tournaments.detail.manageTournament}
                      </button>
                    )}
                    {!isMobileDevice && user && tournament.status === TournamentStatus.PUBLISHED && !isRegistered && (
                      <button
                        onClick={handleRegister}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition"
                      >
                        {t.tournaments.detail.register}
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

          {/* Ma Participation - For registered participants during PUBLISHED tournament */}
          {tournament.status === TournamentStatus.PUBLISHED &&
           user &&
           isRegistered &&
           (userParticipation?.status === ParticipantStatus.APPROVED || userParticipation?.status === ParticipantStatus.WAITLISTED || userParticipation?.status === ParticipantStatus.PENDING) && (
            <div className="p-3 mb-4 md:p-6 md:mb-6">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                {userParticipation?.role === ParticipantRole.STREAMER ? (
                  <Video size={24} className="text-purple-400" />
                ) : (
                  <User size={24} className="text-purple-400" />
                )}
                {t.tournaments.detail.myParticipation}
              </h3>

              {/* Registration confirmation, pending or waitlist status */}
              {userParticipation.status === ParticipantStatus.APPROVED ? (
                <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-3 mb-4">
                  <div className="flex items-center gap-2 text-green-300">
                    <CheckCircle size={18} />
                    <span className="font-medium">
                      {userParticipation.role === ParticipantRole.STREAMER
                        ? (t.tournaments.detail as any).registeredAsStreamer || 'Vous êtes inscrit en tant que streamer'
                        : t.tournaments.detail.registeredForTournament}
                    </span>
                  </div>
                </div>
              ) : userParticipation.status === ParticipantStatus.PENDING ? (
                <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-3 mb-4">
                  <div className="flex items-center gap-2 text-yellow-300">
                    <Clock size={18} />
                    <span className="font-medium">{(t.tournaments.detail as any).pendingApprovalMessage || 'Votre inscription est en attente d\'approbation'}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-orange-900/20 border border-orange-600/30 rounded-lg p-3 mb-4">
                  <div className="flex items-center gap-2 text-orange-300">
                    <Clock size={18} />
                    <span className="font-medium">{(t.tournaments.detail as any).waitlistedForTournament || 'Vous êtes en liste d\'attente pour ce tournoi'}</span>
                  </div>
                </div>
              )}

              {/* Deck status - only for approved players */}
              {userParticipation.role === ParticipantRole.PLAYER && userParticipation.status === ParticipantStatus.APPROVED && tournament.requireDeckRegistration && (
                <div className="mb-4">
                  {userParticipation.tournamentDeck ? (
                    <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle size={18} className="text-green-300 flex-shrink-0" />
                          <span className="font-medium text-green-300">{(t.tournaments.detail as any).deckRegistered || 'Deck registered'}</span>
                          {/* Toggle visibility button */}
                          <button
                            onClick={() => setShowDeckInfo(!showDeckInfo)}
                            className="p-1.5 text-gray-400 hover:text-white transition rounded"
                            title={showDeckInfo ? (t.tournaments.detail as any).hideDeckInfo || 'Hide deck info' : (t.tournaments.detail as any).showDeckInfo || 'Show deck info'}
                          >
                            {showDeckInfo ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                          {/* Deck name and colors - hidden by default */}
                          {showDeckInfo ? (
                            <div className="flex items-center gap-2">
                              <span
                                className="font-medium"
                                style={getTitleGradientStyle(userParticipation.tournamentDeck?.colors || [])}
                              >
                                {userParticipation.tournamentDeck?.name}
                              </span>
                              {userParticipation.tournamentDeck?.colors && (
                                <ColorIcons colors={userParticipation.tournamentDeck.colors} size="sm" />
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">{(t.tournaments.detail as any).deckHidden || 'Deck hidden'}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {/* View my deck button - always visible if tournamentDeck exists */}
                          {userParticipation.tournamentDeck?.id && (
                            <button
                              onClick={() => setShowMyDeckModal(true)}
                              className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg transition"
                            >
                              {(t.tournaments.detail as any).viewMyDeck || 'View my deck'}
                            </button>
                          )}
                          {/* Modify deck button - visible while tournament is PUBLISHED */}
                          {tournament.status === TournamentStatus.PUBLISHED && (
                            <button
                              onClick={() => {
                                setModifyDeckSelectedId(undefined);
                                setShowModifyDeckModal(true);
                              }}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition"
                            >
                              {(t.tournaments.detail as any).modifyDeck || 'Modify deck'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Circle size={18} className="text-gray-400 flex-shrink-0" />
                          <span className="font-medium text-gray-300">{t.tournaments.detail.deckRequired}</span>
                          <span className="text-gray-400">{t.tournaments.detail.deckNotSelected}</span>
                        </div>
                        {/* Select deck button - visible while tournament is PUBLISHED */}
                        {tournament.status === TournamentStatus.PUBLISHED && (
                          <button
                            onClick={() => {
                              setModifyDeckSelectedId(undefined);
                              setShowModifyDeckModal(true);
                            }}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition"
                          >
                            {(t.tournaments.detail as any).selectDeck || 'Select a deck'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Colors status - only for approved players when requireColors is enabled */}
              {userParticipation.role === ParticipantRole.PLAYER && userParticipation.status === ParticipantStatus.APPROVED && tournament.requireColors && !tournament.requireDeckRegistration && (
                <div className="mb-4">
                  {userParticipation.colors && userParticipation.colors.length > 0 ? (
                    <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle size={18} className="text-green-300 flex-shrink-0" />
                          <span className="font-medium text-green-300">{(t.tournaments.detail as any).colorsRegistered || 'Colors registered'}</span>
                          {/* Toggle visibility button */}
                          <button
                            onClick={() => setShowColorsInfo(!showColorsInfo)}
                            className="p-1.5 text-gray-400 hover:text-white transition rounded"
                            title={showColorsInfo ? (t.tournaments.detail as any).hideColors || 'Hide colors' : (t.tournaments.detail as any).showColors || 'Show colors'}
                          >
                            {showColorsInfo ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                          {/* Colors - hidden by default */}
                          {showColorsInfo ? (
                            <ColorIcons colors={userParticipation.colors} size="sm" />
                          ) : (
                            <span className="text-gray-400 italic">{(t.tournaments.detail as any).colorsHidden || 'Colors hidden'}</span>
                          )}
                        </div>
                        {/* Modify colors button - visible while tournament is PUBLISHED */}
                        {tournament.status === TournamentStatus.PUBLISHED && (
                          <button
                            onClick={() => {
                              setSelectedColors(userParticipation.colors || []);
                              setShowModifyColorsModal(true);
                            }}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition"
                          >
                            {(t.tournaments.detail as any).modifyColors || 'Modify colors'}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Circle size={18} className="text-gray-400 flex-shrink-0" />
                          <span className="font-medium text-gray-300">{(t.tournaments.detail as any).colorsRequired || 'Colors required'}</span>
                          <span className="text-gray-400">{(t.tournaments.detail as any).colorsNotSelected || 'No colors selected'}</span>
                        </div>
                        {/* Select colors button - visible while tournament is PUBLISHED */}
                        {tournament.status === TournamentStatus.PUBLISHED && (
                          <button
                            onClick={() => {
                              setSelectedColors([]);
                              setShowModifyColorsModal(true);
                            }}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition"
                          >
                            {(t.tournaments.detail as any).selectColors || 'Select colors'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Check-in status - only for approved players */}
              {userParticipation.role === ParticipantRole.PLAYER && userParticipation.status === ParticipantStatus.APPROVED && tournament.checkInEnabled && (
                <div className="mb-4">
                  {userParticipation.checkedIn ? (
                    <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-green-300">
                        <CheckCircle size={18} />
                        <span className="font-medium">{t.tournaments.detail.checkInCompleted}</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`rounded-lg p-3 ${isInCheckInPeriod(tournament) ? 'bg-yellow-900/20 border border-yellow-600/30' : 'bg-gray-700/50 border border-gray-600'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle size={18} className={isInCheckInPeriod(tournament) ? 'text-yellow-400' : 'text-gray-400'} />
                        <span className={`font-medium ${isInCheckInPeriod(tournament) ? 'text-yellow-300' : 'text-gray-300'}`}>
                          {t.tournaments.detail.checkInRequired}
                        </span>
                      </div>
                      <div className="text-sm text-gray-400 mb-3">
                        <span className="font-medium">{t.tournaments.detail.checkInWindow}: </span>
                        {(() => {
                          const startDate = new Date(tournament.startDate);
                          const checkInStartMinutes = tournament.checkInStartMinutes ?? 60;
                          const checkInEndMinutes = tournament.checkInEndMinutes ?? 0;
                          const checkInStart = new Date(startDate.getTime() - checkInStartMinutes * 60 * 1000);
                          const checkInEnd = new Date(startDate.getTime() - checkInEndMinutes * 60 * 1000);
                          const locale = language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'it' ? 'it-IT' : 'en-US';
                          const formatTime = (date: Date) => date.toLocaleTimeString(locale, {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: tournament.playType === TournamentPlayType.REMOTE ? undefined : tournament.timezone,
                          });
                          return `${formatTime(checkInStart)} - ${formatTime(checkInEnd)}`;
                        })()}
                      </div>
                      {isInCheckInPeriod(tournament) ? (
                        <button
                          onClick={() => setShowCheckInModal(true)}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                        >
                          <CheckCircle size={18} />
                          {(t.tournaments.checkIn as any)?.checkInButton || 'Check-in'}
                        </button>
                      ) : (
                        <span className="text-sm text-gray-500">
                          {new Date() < new Date(new Date(tournament.startDate).getTime() - (tournament.checkInStartMinutes ?? 60) * 60 * 1000)
                            ? t.tournaments.detail.checkInNotYetOpen
                            : t.tournaments.detail.checkInClosed}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Info about tournament start notification - only for approved players who have checked in (if required) */}
              {userParticipation.role === ParticipantRole.PLAYER &&
               userParticipation.status === ParticipantStatus.APPROVED &&
               (!tournament.checkInEnabled || userParticipation.checkedIn) && (
                <div className="mb-4 p-4 bg-indigo-900/20 border border-indigo-600/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Info size={20} className="text-indigo-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-indigo-300 font-medium mb-2">
                        {t.tournaments.detail.waitingForStartTitle || 'En attente du démarrage'}
                      </p>
                      <ul className="text-indigo-200 text-sm space-y-1.5">
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400">•</span>
                          <span>{t.tournaments.detail.waitingForStartMatch || 'Dès que le tournoi démarre, votre match s\'affichera ici automatiquement'}</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-400">•</span>
                          <span>{t.tournaments.detail.waitingForStartNoRefresh || 'Pas besoin de rafraîchir la page, les mises à jour sont en temps réel'}</span>
                        </li>
                      </ul>

                      {/* Sound notifications explanation */}
                      <div className="mt-4 p-3 bg-indigo-900/30 rounded-lg">
                        <p className="text-indigo-300 font-medium text-sm mb-2">
                          {(t.tournaments.detail as any).soundNotificationsTitle || 'Notifications sonores'}
                        </p>
                        <ul className="text-indigo-200 text-sm space-y-2">
                          <li className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                const audio = new Audio('/sounds/let-it-go-frozen.mp3');
                                audio.volume = 0.5;
                                audio.play().catch(() => {});
                              }}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded transition flex items-center gap-1"
                            >
                              <Volume2 size={12} />
                              Test
                            </button>
                            <span>{(t.tournaments.detail as any).soundNewMatch || 'Nouveau match disponible'}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                const audio = new Audio('/sounds/tictactictac.mp3');
                                audio.volume = 0.5;
                                audio.play().catch(() => {});
                              }}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded transition flex items-center gap-1"
                            >
                              <Volume2 size={12} />
                              Test
                            </button>
                            <span>{(t.tournaments.detail as any).soundTimerStarted || 'Timer de ronde lancé'}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                const audio = new Audio('/sounds/cinderellas_clock_tower_sfx.mp3');
                                audio.volume = 0.5;
                                audio.play().catch(() => {});
                              }}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded transition flex items-center gap-1"
                            >
                              <Volume2 size={12} />
                              Test
                            </button>
                            <span>{(t.tournaments.detail as any).soundTimerEnded || 'Temps écoulé'}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                const audio = new Audio('/sounds/pkmin_clock.mp3');
                                audio.volume = 0.5;
                                audio.play().catch(() => {});
                              }}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded transition flex items-center gap-1"
                            >
                              <Volume2 size={12} />
                              Test
                            </button>
                            <span>{(t.tournaments.detail as any).soundTimer10min || '10 minutes restantes'}</span>
                          </li>
                        </ul>
                      </div>

                      <div className="mt-3 flex items-center">
                        <button
                          onClick={() => {
                            showToast(
                              t.tournaments.detail.soundPermissionInstructions ||
                              'Pour activer les sons : cliquez sur l\'icône 🔒 dans la barre d\'adresse → Autorisations du site → Son → Autoriser',
                              'info',
                              8000
                            );
                          }}
                          className="text-xs text-indigo-300/70 hover:text-indigo-200 underline underline-offset-2 transition"
                        >
                          {t.tournaments.detail.soundPermissionHint || 'Comment activer les notifications sonores ?'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Withdraw button */}
              <div className="pt-4 border-t border-gray-700">
                <button
                  onClick={handleWithdraw}
                  disabled={withdrawMutation.isPending}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white border border-gray-600 rounded-lg font-medium transition disabled:opacity-50"
                >
                  {t.tournaments.detail.withdraw}
                </button>
              </div>
            </div>
          )}

          {/* Ma Participation - Only for approved players during ONGOING tournament */}
          {tournament.status === TournamentStatus.ONGOING &&
           user &&
           tournament.userParticipation?.role === ParticipantRole.PLAYER &&
           tournament.userParticipation?.status === ParticipantStatus.APPROVED && (
            (() => {
              // Use participantId for match comparisons (player1Id/player2Id are now participantIds)
              const myParticipantId = tournament.userParticipation?.id;
              const myStanding = standings.find(s => s.participantId === myParticipantId);
              const myParticipant = tournament.participants?.find(p => p.id === myParticipantId);
              const isDropped = myParticipant?.isDropped || false;

              // Find current match for this player (PENDING or IN_PROGRESS in any published round)
              const myCurrentMatch = matches.find(m => {
                if (m.player1Id !== myParticipantId && m.player2Id !== myParticipantId) return false;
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
                (m.player1Id === myParticipantId || m.player2Id === myParticipantId) &&
                m.roundId === currentRound.id &&
                m.status === 'COMPLETED' &&
                m.isBye
              ) : undefined;

              // Check if player has any future matches (in any round, published or not)
              const hasFutureMatch = matches.some(m => {
                if (m.player1Id !== myParticipantId && m.player2Id !== myParticipantId) return false;
                const matchRound = rounds.find(r => r.id === m.roundId);
                return matchRound && matchRound.roundNumber > (currentRound?.roundNumber || 0);
              });

              // Find completed match in current round that can be contested
              const myCompletedMatch = currentRound ? matches.find(m =>
                (m.player1Id === myParticipantId || m.player2Id === myParticipantId) &&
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
                <div className="p-3 mb-4 md:p-6 md:mb-6">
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

                  {/* Layout: Match (Current/Completed) + Player Stats side by side on 2xl screens */}
                  <div className={`grid grid-cols-1 ${
                    // Show 2 columns on 2xl when there's an active match OR a completed contestable match (and player stats are visible)
                    (myCurrentMatch && !isDropped && (myCurrentMatch.status === 'PENDING' || myCurrentMatch.status === 'IN_PROGRESS') && myCurrentMatch.player1 && myCurrentMatch.player2 && !isEliminated) ||
                    (canContestMatch && myCompletedMatch && !isDropped && !isEliminated)
                      ? '2xl:grid-cols-2'
                      : ''
                  } gap-6 mb-6`}>
                    {/* Current Match - Only show for active matches (PENDING/IN_PROGRESS) */}
                    {myCurrentMatch && !isDropped && (
                      <div className="space-y-4">
                        {/* Match Counter with integrated info and actions */}
                        {(myCurrentMatch.status === 'PENDING' || myCurrentMatch.status === 'IN_PROGRESS') && myCurrentMatch.player1 && myCurrentMatch.player2 && (
                          <MatchLoreCounter
                          tournamentId={tournament.id}
                          matchId={myCurrentMatch.id}
                          player1Id={myCurrentMatch.player1Id!}
                          currentUserId={myParticipantId!}
                          player1Lore={myCurrentMatch.player1Lore || 0}
                          player2Lore={myCurrentMatch.player2Lore || 0}
                          player1Name={myCurrentMatch.player1.username || myCurrentMatch.player1.discordUsername || 'Player 1'}
                          player2Name={myCurrentMatch.player2.username || myCurrentMatch.player2.discordUsername || 'Player 2'}
                          player1Avatar={myCurrentMatch.player1.avatar ?? undefined}
                          player2Avatar={myCurrentMatch.player2.avatar ?? undefined}
                          roundNumber={myCurrentMatch.round?.roundNumber ?? undefined}
                          tableNumber={myCurrentMatch.tableNumber ?? undefined}
                          matchStatus={myCurrentMatch.status}
                          isBye={myCurrentMatch.isBye}
                          roundStartedAt={myCurrentMatch.round?.startedAt}
                          roundDurationMinutes={
                            myCurrentMatch.round?.roundType === 'ELIMINATION' && tournament.topCutRoundDurationMinutes
                              ? tournament.topCutRoundDurationMinutes
                              : tournament.roundDurationMinutes
                          }
                          roundType={myCurrentMatch.round?.roundType}
                          eliminationRound={myCurrentMatch.round?.eliminationRound}
                          timeExtensionMinutes={myCurrentMatch.timeExtensionMinutes}
                          timerAdjustmentMinutes={myCurrentMatch.round?.timerAdjustmentMinutes}
                          onReportResult={() => {
                            setSelectedMatch(myCurrentMatch);
                            setShowResultModal(true);
                          }}
                          onCallJudge={() => {
                            setSelectedMatch(myCurrentMatch);
                            setShowIncidentModal(true);
                          }}
                        />
                        )}

                        {/* Chat with opponent - Show here for non-SE tournaments (keep visible after match completion) */}
                        {/* Hide chat if either player is a manual participant (they can't respond) */}
                        {tournament.structure !== TournamentStructure.SINGLE_ELIMINATION && (myCurrentMatch.status === 'PENDING' || myCurrentMatch.status === 'IN_PROGRESS' || myCurrentMatch.status === 'COMPLETED') && myCurrentMatch.player1 && myCurrentMatch.player2 && !myCurrentMatch.player1.isManual && !myCurrentMatch.player2.isManual && (
                          <MatchChat
                            tournamentId={tournament.id}
                            matchId={myCurrentMatch.id}
                            currentUserId={user.id}
                          />
                        )}
                      </div>
                    )}

                    {/* Completed Match with Contest Button - Show when match is completed and can be contested */}
                    {canContestMatch && myCompletedMatch && !isDropped && (() => {
                      const didWin = myCompletedMatch.winnerId === myParticipantId;
                      return (
                      <div className="space-y-4">
                        <div className={`relative overflow-hidden rounded-xl border shadow-2xl ${
                          didWin
                            ? 'border-green-500/30 bg-gradient-to-br from-gray-900 via-green-900/20 to-gray-900'
                            : 'border-amber-500/30 bg-gradient-to-br from-gray-900 via-amber-900/20 to-gray-900'
                        }`}>
                          {/* Animated background glow */}
                          <div className={`absolute inset-0 animate-pulse ${
                            didWin
                              ? 'bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-green-500/10'
                              : 'bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10'
                          }`} />

                          {/* Header Section */}
                          <div className={`relative p-4 border-b border-gray-700 ${
                            didWin
                              ? 'bg-gradient-to-r from-green-900/40 to-emerald-900/40'
                              : 'bg-gradient-to-r from-amber-900/40 to-orange-900/40'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${
                                didWin
                                  ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                                  : 'bg-gradient-to-br from-amber-500 to-orange-600'
                              }`}>
                                {didWin ? <Trophy className="w-5 h-5 text-white" /> : <X className="w-5 h-5 text-white" />}
                              </div>
                              <div>
                                <h3 className="text-lg font-bold text-white">
                                  {t.tournaments.detail.completedMatch}
                                </h3>
                                {myCompletedMatch.round?.roundNumber && (
                                  <p className="text-sm text-gray-400">
                                    {t.tournaments.detail.round} {myCompletedMatch.round.roundNumber}
                                    {myCompletedMatch.tableNumber && ` • ${t.tournaments.detail.table} ${myCompletedMatch.tableNumber}`}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="relative p-6">
                            {/* VS Layout - Match Result Display */}
                            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center mb-6">
                              {/* Player 1 */}
                              <div className={`relative group ${
                                myCompletedMatch.winnerId === myCompletedMatch.player1Id
                                  ? 'order-1'
                                  : 'order-1 md:order-1'
                              }`}>
                                <div className={`absolute inset-0 rounded-xl blur-xl transition-all duration-300 ${
                                  myCompletedMatch.winnerId === myCompletedMatch.player1Id
                                    ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20'
                                    : 'bg-gradient-to-r from-gray-500/10 to-gray-600/10'
                                }`} />
                                <div className={`relative rounded-xl p-4 backdrop-blur-sm transition-all duration-300 border-2 ${
                                  myCompletedMatch.winnerId === myCompletedMatch.player1Id
                                    ? 'bg-gradient-to-br from-green-900/40 to-emerald-900/40 border-green-500/50'
                                    : 'bg-gradient-to-br from-gray-900/40 to-gray-800/40 border-gray-600/50'
                                }`}>
                                  <div className="flex items-center gap-3">
                                    <Avatar
                                      src={myCompletedMatch.player1?.avatar}
                                      alt={myCompletedMatch.player1?.username || myCompletedMatch.player1?.discordUsername || ''}
                                      size="md"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-white font-medium truncate">
                                        {myCompletedMatch.player1?.username || myCompletedMatch.player1?.discordUsername}
                                      </p>
                                      {myCompletedMatch.player1Id === myParticipantId && (
                                        <p className="text-xs text-cyan-300 font-semibold uppercase tracking-wide">{t.tournaments.detail.you}</p>
                                      )}
                                      {myCompletedMatch.winnerId === myCompletedMatch.player1Id && (
                                        <div className="flex items-center gap-1 mt-1">
                                          <Trophy size={14} className="text-yellow-400" />
                                          <span className="text-xs text-green-300 font-bold uppercase">{t.tournaments.detail.winner}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Score Divider */}
                              {(() => {
                                // Format score as player1-player2
                                const getMatchScore = () => {
                                  if (!myCompletedMatch.resultType) return null;
                                  if (myCompletedMatch.resultType === MatchResultType.WIN_BY_FORFEIT) return 'FF';
                                  if (myCompletedMatch.resultType === MatchResultType.BYE) return null;

                                  const resultLabels: Record<string, string> = {
                                    [MatchResultType.WIN_1_0]: '1-0',
                                    [MatchResultType.WIN_2_0]: '2-0',
                                    [MatchResultType.WIN_2_1]: '2-1',
                                    [MatchResultType.WIN_1_0_INCOMPLETE]: '1-0',
                                    [MatchResultType.WIN_1_1_INCOMPLETE]: '1-1',
                                    [MatchResultType.WIN_1_1_DRAW]: '1-1',
                                    [MatchResultType.WIN_3_0]: '3-0',
                                    [MatchResultType.WIN_3_1]: '3-1',
                                    [MatchResultType.WIN_3_2]: '3-2',
                                    [MatchResultType.WIN_1_0_INCOMPLETE_BO5]: '1-0',
                                    [MatchResultType.WIN_2_0_INCOMPLETE]: '2-0',
                                    [MatchResultType.WIN_2_1_INCOMPLETE]: '2-1',
                                    [MatchResultType.WIN_2_2_DRAW]: '2-2',
                                    [MatchResultType.DRAW]: '0-0',
                                  };

                                  const baseScore = resultLabels[myCompletedMatch.resultType];
                                  if (!baseScore) return null;

                                  // Swap if player2 won
                                  if (myCompletedMatch.winnerId === myCompletedMatch.player2Id) {
                                    const parts = baseScore.split('-');
                                    if (parts.length >= 2) {
                                      return [parts[1], parts[0], ...parts.slice(2)].join('-');
                                    }
                                  }
                                  return baseScore;
                                };

                                const score = getMatchScore();

                                return (
                                  <>
                                    <div className="hidden md:flex items-center justify-center order-2">
                                      <div className="px-4 py-2 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center shadow-lg border border-gray-600">
                                        <span className="text-lg font-black text-white">{score || 'VS'}</span>
                                      </div>
                                    </div>

                                    {/* Mobile Score Divider */}
                                    <div className="md:hidden flex items-center justify-center py-2 order-2">
                                      <div className="px-3 py-1.5 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center shadow-lg border border-gray-600">
                                        <span className="text-sm font-black text-white">{score || 'VS'}</span>
                                      </div>
                                    </div>
                                  </>
                                );
                              })()}

                              {/* Player 2 */}
                              <div className={`relative group ${
                                myCompletedMatch.winnerId === myCompletedMatch.player2Id
                                  ? 'order-3'
                                  : 'order-3'
                              }`}>
                                <div className={`absolute inset-0 rounded-xl blur-xl transition-all duration-300 ${
                                  myCompletedMatch.winnerId === myCompletedMatch.player2Id
                                    ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20'
                                    : 'bg-gradient-to-r from-gray-500/10 to-gray-600/10'
                                }`} />
                                <div className={`relative rounded-xl p-4 backdrop-blur-sm transition-all duration-300 border-2 ${
                                  myCompletedMatch.winnerId === myCompletedMatch.player2Id
                                    ? 'bg-gradient-to-br from-green-900/40 to-emerald-900/40 border-green-500/50'
                                    : 'bg-gradient-to-br from-gray-900/40 to-gray-800/40 border-gray-600/50'
                                }`}>
                                  <div className="flex items-center gap-3">
                                    <Avatar
                                      src={myCompletedMatch.player2?.avatar}
                                      alt={myCompletedMatch.player2?.username || myCompletedMatch.player2?.discordUsername || ''}
                                      size="md"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm text-white font-medium truncate">
                                        {myCompletedMatch.player2?.username || myCompletedMatch.player2?.discordUsername}
                                      </p>
                                      {myCompletedMatch.player2Id === myParticipantId && (
                                        <p className="text-xs text-cyan-300 font-semibold uppercase tracking-wide">{t.tournaments.detail.you}</p>
                                      )}
                                      {myCompletedMatch.winnerId === myCompletedMatch.player2Id && (
                                        <div className="flex items-center gap-1 mt-1">
                                          <Trophy size={14} className="text-yellow-400" />
                                          <span className="text-xs text-green-300 font-bold uppercase">{t.tournaments.detail.winner}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Contest Button */}
                            <button
                              onClick={() => {
                                setSelectedMatch(myCompletedMatch);
                                setShowIncidentModal(true);
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-br from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white rounded-lg font-bold transition-all duration-200 shadow-lg"
                            >
                              <Flag size={18} />
                              <span>{t.tournaments.detail.contestResult}</span>
                            </button>
                          </div>
                        </div>

                        {/* Chat with opponent - Keep visible after match completion */}
                        {/* Hide chat if either player is a manual participant (they can't respond) */}
                        {tournament.structure !== TournamentStructure.SINGLE_ELIMINATION && myCompletedMatch.player1 && myCompletedMatch.player2 && !myCompletedMatch.player1.isManual && !myCompletedMatch.player2.isManual && (
                          <MatchChat
                            tournamentId={tournament.id}
                            matchId={myCompletedMatch.id}
                            currentUserId={user.id}
                          />
                        )}
                      </div>
                      );
                    })()}

                    {/* Player Stats - Hide if eliminated */}
                    {!isEliminated && (
                      <div className="space-y-4">
                      {/* Chat with opponent - Show here for SE tournaments (above stats, keep visible after match completion) */}
                      {/* Hide chat if either player is a manual participant (they can't respond) */}
                      {tournament.structure === TournamentStructure.SINGLE_ELIMINATION && !isDropped && (
                        (myCurrentMatch && (myCurrentMatch.status === 'PENDING' || myCurrentMatch.status === 'IN_PROGRESS') && myCurrentMatch.player1 && myCurrentMatch.player2 && !myCurrentMatch.player1.isManual && !myCurrentMatch.player2.isManual) ? (
                          <MatchChat
                            tournamentId={tournament.id}
                            matchId={myCurrentMatch.id}
                            currentUserId={user.id}
                          />
                        ) : (myCompletedMatch && myCompletedMatch.player1 && myCompletedMatch.player2 && !myCompletedMatch.player1.isManual && !myCompletedMatch.player2.isManual) ? (
                          <MatchChat
                            tournamentId={tournament.id}
                            matchId={myCompletedMatch.id}
                            currentUserId={user.id}
                          />
                        ) : null
                      )}
                      {/* Player Info Card */}
                      <div className="relative overflow-hidden mb-6 animate-fade-in">
                        <div className="relative">
                          {/* Player Header */}
                          <div className="flex items-center gap-4 mb-6">
                            <div className="relative">
                              <Avatar
                                src={user.avatar}
                                alt={user.username || user.discordUsername || 'Player'}
                                size="lg"
                              />
                              {/* Status indicator */}
                              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-gray-900 ${
                                isDropped ? 'bg-red-500' : 'bg-green-500'
                              }`} />
                            </div>
                            <div className="flex-1">
                              <h3 className="text-xl font-bold text-white">
                                {user.username || user.discordUsername}
                              </h3>
                              <div className="flex items-center gap-2 mt-1">
                                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                  isDropped ? 'bg-red-900/40 text-red-300' : 'bg-green-900/40 text-green-300'
                                }`}>
                                  <div className={`w-2 h-2 rounded-full ${isDropped ? 'bg-red-400' : 'bg-green-400 animate-pulse'}`} />
                                  {isDropped ? (
                                    myParticipant?.droppedAfterRound
                                      ? t.tournaments.detail.droppedAfterRound.replace('{round}', myParticipant.droppedAfterRound.toString())
                                      : t.tournaments.detail.dropped
                                  ) : (
                                    t.tournaments.detail.active
                                  )}
                                </div>
                                {/* Role Badge */}
                                {tournament.userParticipation?.role && tournament.userParticipation.role !== ParticipantRole.PLAYER && (
                                  <div className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-900/40 text-purple-300">
                                    {tournament.userParticipation.role}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Deck Info */}
                          {tournament.requireDeckRegistration && tournament.userParticipation?.tournamentDeck && (
                            <div className="p-4 rounded-lg border border-indigo-700/30 mb-6">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <Target className="w-4 h-4 text-indigo-400" />
                                  <p className="text-xs text-indigo-300 font-semibold uppercase tracking-wide">{t.tournaments.detail.registeredDeck}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {/* Toggle visibility button */}
                                  <button
                                    onClick={() => setShowDeckInfo(!showDeckInfo)}
                                    className="p-1.5 text-gray-400 hover:text-white transition rounded"
                                    title={showDeckInfo ? (t.tournaments.detail as any).hideDeckInfo || 'Hide deck info' : (t.tournaments.detail as any).showDeckInfo || 'Show deck info'}
                                  >
                                    {showDeckInfo ? <EyeOff size={16} /> : <Eye size={16} />}
                                  </button>
                                  {/* View deck button */}
                                  <button
                                    onClick={() => setShowMyDeckModal(true)}
                                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-lg transition"
                                  >
                                    {(t.tournaments.detail as any).viewMyDeck || 'View my deck'}
                                  </button>
                                </div>
                              </div>
                              {showDeckInfo ? (
                                <div className="flex items-center gap-2">
                                  <p
                                    className="font-bold text-lg"
                                    style={getTitleGradientStyle(tournament.userParticipation.tournamentDeck?.colors || [])}
                                  >
                                    {tournament.userParticipation.tournamentDeck.name}
                                  </p>
                                  {tournament.userParticipation.tournamentDeck?.colors && (
                                    <ColorIcons colors={tournament.userParticipation.tournamentDeck.colors} size="sm" />
                                  )}
                                </div>
                              ) : (
                                <p className="text-gray-400 italic">{(t.tournaments.detail as any).deckHidden || 'Deck hidden'}</p>
                              )}
                            </div>
                          )}

                          {/* Stats Grid */}
                          {(myStanding || standingsHidden) && (() => {
                            // Calculate stats
                            let wins = 0, losses = 0, draws = 0, gWins = 0, gLosses = 0;

                            if (tournament.structure === TournamentStructure.SINGLE_ELIMINATION) {
                              const myMatches = matches.filter(m =>
                                (m.player1Id === myParticipantId || m.player2Id === myParticipantId) &&
                                m.status === 'COMPLETED' &&
                                !m.isBye
                              );
                              wins = myMatches.filter(m => m.winnerId === myParticipantId).length;
                              losses = myMatches.filter(m => m.winnerId && m.winnerId !== myParticipantId).length;

                              myMatches.forEach(m => {
                                const result = m.resultType;
                                if (!result) return;
                                const isWinner = m.winnerId === myParticipantId;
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
                            } else if (myStanding) {
                              wins = myStanding.matchWins;
                              losses = myStanding.matchLosses;
                              draws = myStanding.matchDraws;
                              gWins = myStanding.gameWins;
                              gLosses = myStanding.gameLosses;
                            }

                            // Calculate tournament progression
                            const calculateTournamentProgress = () => {
                              let currentRound = 0;
                              let totalRounds = 0;

                              // Filter out THIRD_PLACE rounds as they run in parallel with finals
                              const mainRounds = rounds.filter(r => r.eliminationRound !== 'THIRD_PLACE');

                              if (tournament.structure === TournamentStructure.SWISS) {
                                // Swiss: based on number of rounds
                                totalRounds = tournament.numberOfRounds || 0;
                                const publishedRounds = mainRounds.filter(r => r.roundNumber <= (tournament.numberOfRounds || 0));
                                currentRound = publishedRounds.length;
                              } else if (tournament.structure === TournamentStructure.SINGLE_ELIMINATION) {
                                // Single Elimination: calculate based on participant count
                                const participantCount = tournament.participants?.length || 0;
                                if (participantCount > 0) {
                                  totalRounds = Math.ceil(Math.log2(participantCount));
                                  currentRound = mainRounds.filter(r => r.isPublished).length;
                                }
                              } else if (tournament.structure === TournamentStructure.HYBRID) {
                                // Hybrid: Swiss rounds + playoff rounds
                                const swissRounds = tournament.numberOfRounds || 0;
                                const topCutSize = tournament.topCutSize || 8;
                                const playoffRounds = Math.ceil(Math.log2(topCutSize));
                                totalRounds = swissRounds + playoffRounds;

                                const publishedRounds = mainRounds.filter(r => r.isPublished);
                                currentRound = publishedRounds.length;
                              }

                              const progress = totalRounds > 0 ? (currentRound / totalRounds) * 100 : 0;
                              return { currentRound, totalRounds, progress };
                            };

                            const tournamentProgress = calculateTournamentProgress();

                            return (
                              <div className="space-y-4">
                                {/* Tournament Progress */}
                                <div className="relative group">
                                  <div className="relative p-4 rounded-lg border border-gray-700 hover:border-purple-600/50 transition-colors">
                                    <div className="flex items-center justify-between mb-3">
                                      <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                                          <Hourglass className="w-4 h-4 text-white" />
                                        </div>
                                        <div>
                                          <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">{t.tournaments.detail.tournamentProgress}</p>
                                          <p className="text-xs text-gray-500">
                                            {tournament.structure === TournamentStructure.SWISS && t.tournaments.detail.swissRounds}
                                            {tournament.structure === TournamentStructure.SINGLE_ELIMINATION && t.tournaments.detail.singleElimination}
                                            {tournament.structure === TournamentStructure.HYBRID && t.tournaments.detail.hybrid}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                                          {tournamentProgress.currentRound}/{tournamentProgress.totalRounds}
                                        </div>
                                        <p className="text-xs text-gray-500">{t.tournaments.detail.roundsCount}</p>
                                      </div>
                                    </div>
                                    {/* Progress bar */}
                                    <div className="relative h-3 bg-gray-700 rounded-full overflow-hidden">
                                      <div
                                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500 shadow-lg shadow-purple-500/50"
                                        style={{ width: `${tournamentProgress.progress}%` }}
                                      />
                                      {/* Animated shine effect */}
                                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                                    </div>
                                  </div>
                                </div>
                                {/* Ranking - Don't show for SE-only */}
                                {myStanding && tournament.structure !== TournamentStructure.SINGLE_ELIMINATION && (
                                  <div className="relative group">
                                    <div className="relative p-4 rounded-lg border border-gray-700 hover:border-yellow-600/50 transition-colors">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center">
                                            <Award className="w-4 h-4 text-white" />
                                          </div>
                                          <div>
                                            <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">{t.tournaments.detail.ranking}</p>
                                            {tournament.structure === TournamentStructure.HYBRID && (
                                              <p className="text-xs text-gray-500">({t.tournaments.detail.swissOnly})</p>
                                            )}
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">
                                            #{standings.findIndex(s => s.id === myStanding.id) + 1}
                                          </div>
                                          <p className="text-xs text-gray-500">/ {standings.length}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Match Points, Match Record & Game Record - Single row */}
                                {(myStanding || tournament.structure === TournamentStructure.SINGLE_ELIMINATION) && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                  {/* Match Points */}
                                  {myStanding && tournament.structure !== TournamentStructure.SINGLE_ELIMINATION && (
                                    <div className="relative group">
                                      <div className="relative p-4 rounded-lg border border-gray-700 hover:border-indigo-600/50 transition-colors">
                                        <div className="flex flex-col items-center text-center">
                                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-2">
                                            <Gem className="w-4 h-4 text-white" />
                                          </div>
                                          <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">{t.tournaments.detail.matchPoints}</p>
                                          {tournament.structure === TournamentStructure.HYBRID && (
                                            <p className="text-xs text-gray-500 mb-2">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</p>
                                          )}
                                          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                                            {myStanding.matchPoints}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {/* Match Record */}
                                  <div className="relative group">
                                    <div className="relative p-4 rounded-lg border border-gray-700 hover:border-cyan-600/50 transition-colors">
                                      <div className="flex flex-col items-center text-center">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center mb-2">
                                          <ActivitySquare className="w-4 h-4 text-white" />
                                        </div>
                                        <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">
                                          {t.tournaments.detail.matches} ({tournament.structure === TournamentStructure.SINGLE_ELIMINATION ? t.tournaments.detail.wl : t.tournaments.detail.wld})
                                        </p>
                                        {tournament.structure === TournamentStructure.HYBRID && (
                                          <p className="text-xs text-gray-500 mb-2">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</p>
                                        )}
                                        <div className="text-2xl font-black text-white">
                                          {tournament.structure === TournamentStructure.SINGLE_ELIMINATION
                                            ? `${wins}-${losses}`
                                            : `${wins}-${losses}-${draws}`
                                          }
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Game Record */}
                                  <div className="relative group">
                                    <div className="relative p-4 rounded-lg border border-gray-700 hover:border-emerald-600/50 transition-colors">
                                      <div className="flex flex-col items-center text-center">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-2">
                                          <Activity className="w-4 h-4 text-white" />
                                        </div>
                                        <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">
                                          {t.tournaments.detail.games} ({t.tournaments.detail.wl})
                                        </p>
                                        {tournament.structure === TournamentStructure.HYBRID && (
                                          <p className="text-xs text-gray-500 mb-2">({t.tournaments.detail.swissOnly || 'Rondes suisses'})</p>
                                        )}
                                        <div className="text-2xl font-black text-white">
                                          {`${gWins}-${gLosses}`}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                )}
                              </div>
                            );
                          })()}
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
                      </div>
                    )}
                  </div>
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
                  className={`flex-1 md:flex-none px-4 md:px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${
                    activeTab === 'info'
                      ? 'text-white border-b-2 border-indigo-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Info size={18} />
                  <span className="hidden md:inline">{t.tournaments.detail.infoTab}</span>
                </button>
                <button
                  onClick={() => setActiveTab('rounds')}
                  className={`flex-1 md:flex-none px-4 md:px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${
                    activeTab === 'rounds'
                      ? 'text-white border-b-2 border-indigo-500'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Layers size={18} />
                  <span className="hidden md:inline">{t.tournaments.detail.roundsTab}</span>
                </button>
                {/* Bracket tab for SE/Hybrid tournaments */}
                {(tournament.structure === TournamentStructure.SINGLE_ELIMINATION ||
                  (tournament.structure === TournamentStructure.HYBRID && rounds.some(r => r.roundType === 'ELIMINATION'))) && (
                  <button
                    onClick={() => setActiveTab('bracket')}
                    className={`flex-1 md:flex-none px-4 md:px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${
                      activeTab === 'bracket'
                        ? 'text-white border-b-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <GitBranch size={18} />
                    <span className="hidden md:inline">{t.tournaments.detail.bracketTab || 'Bracket'}</span>
                  </button>
                )}
                {/* Hide standings tab for SE-only tournaments until completed */}
                {!(tournament.structure === TournamentStructure.SINGLE_ELIMINATION && tournament.status !== TournamentStatus.COMPLETED) && (
                  <button
                    onClick={() => setActiveTab('standings')}
                    className={`flex-1 md:flex-none px-4 md:px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${
                      activeTab === 'standings'
                        ? 'text-white border-b-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <BarChart3 size={18} />
                    <span className="hidden md:inline">{t.tournaments.detail.standingsTab}</span>
                  </button>
                )}
                {canViewStats && (
                  <button
                    onClick={() => setActiveTab('stats')}
                    className={`flex-1 md:flex-none px-4 md:px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${
                      activeTab === 'stats'
                        ? 'text-white border-b-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <PieChart size={18} />
                    <span className="hidden md:inline">{t.tournaments.detail.statsTab}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Rounds Tab Content */}
          {activeTab === 'rounds' && (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
            <div className="p-3 mb-4 md:p-6 md:mb-6">
              <RoundsView
                tournament={tournament}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                canManage={canManageTournament || false}
                canGenerateRounds={canGenerateRounds || false}
                canReportResults={canReportResults || false}
                canViewDecklists={canViewDecklists || false}
                canStartTimer={canStartTimer || false}
                canAddTimeExtension={canAddTimeExtension || false}
              />
            </div>
          )}

          {/* Bracket Tab Content */}
          {activeTab === 'bracket' && (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
            <div className="p-3 mb-4 md:p-6 md:mb-6">
              {rounds.some(r => r.roundType === 'ELIMINATION' && r.isPublished) ? (
                <BracketView
                  rounds={rounds}
                  matches={matches}
                  canManage={canManageTournament || false}
                  tournament={tournament}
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
            <div className="p-3 mb-4 md:p-6 md:mb-6 overflow-x-auto">
              <h2 className="text-2xl font-bold text-white mb-6">{t.tournaments.detail.tournamentStandings}</h2>

              {standingsNotice && (
                <p className="mb-6 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-sm text-gray-300">
                  {standingsNotice}
                </p>
              )}

              {standingsHidden ? (
                <div className="text-center py-12">
                  <EyeOff size={48} className="mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400 text-lg">{t.tournaments.detail.standingsHidden}</p>
                </div>
              ) : rounds.some(r => r.isPublished) ? (
                <StandingsView
                  standings={standings}
                  tournamentStatus={tournament.status}
                  tournamentStructure={tournament.structure}
                  onViewDecklist={handleViewDecklist}
                  showDecklistButton={(tournament.status === TournamentStatus.COMPLETED || tournament.publicDecklists) && tournament.requireDeckRegistration}
                  publicDecklists={tournament.publicDecklists}
                  publicColors={canViewColors || false}
                  teamStandings={teamStandings}
                  defaultToTeams={tournament.isInterTeam}
                  tournament={tournament}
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

          {/* Stats Tab Content */}
          {activeTab === 'stats' && canViewStats && (
            <TournamentStatsView tournament={tournament} />
          )}

          {/* Info Tab Content (or default for non-ONGOING/COMPLETED tournaments) */}
          {(activeTab === 'info' || (tournament.status !== TournamentStatus.ONGOING && tournament.status !== TournamentStatus.COMPLETED)) && (
            <>
              {/* Team Podium - Only show for inter-team tournaments when completed */}
              {tournament.status === TournamentStatus.COMPLETED && tournament.isInterTeam && teamStandings.length > 0 && (
                <TeamPodium teamStandings={teamStandings} />
              )}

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
            <div className="p-3 md:p-6">
                {/* Tournament Info - Reorganized */}
                <div className="space-y-6">

                {/* 1. INFORMATIONS ESSENTIELLES */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <BadgeInfo size={16} className="text-indigo-400" />
                    {t.tournaments.detail.essentialInfo || 'Informations essentielles'}
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {/* Format */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        {tournament.format === TournamentFormat.INFINITY ? (
                          <Infinity size={16} className="text-purple-400" />
                        ) : tournament.format === TournamentFormat.UNRESTRICTED ? (
                          <Infinity size={16} className="text-orange-400" />
                        ) : (
                          <Copyright size={16} className="text-blue-400" />
                        )}
                        <p className="text-xs text-gray-400">{t.tournaments.detail.format}</p>
                      </div>
                      <p className="font-bold text-white">{tournament.format}</p>
                    </div>

                    {/* Play Type */}
                    <div className={`${tournament.playType === TournamentPlayType.REMOTE ? 'bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20' : 'bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20'} border rounded-lg p-3`}>
                      <div className="flex items-center gap-2 mb-1">
                        {tournament.playType === TournamentPlayType.REMOTE ? (
                          <Wifi size={16} className="text-blue-400" />
                        ) : (
                          <Store size={16} className="text-green-400" />
                        )}
                        <p className="text-xs text-gray-400">{t.tournaments.detail.type}</p>
                      </div>
                      <p className="font-bold text-white">
                        {tournament.playType === TournamentPlayType.REMOTE ? t.tournaments.detail.typeRemote : t.tournaments.detail.typePhysical}
                      </p>
                    </div>

                    {/* Structure */}
                    <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border border-yellow-500/20 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Trophy size={16} className="text-yellow-400" />
                        <p className="text-xs text-gray-400">{t.tournaments.detail.structure || 'Structure'}</p>
                      </div>
                      <p className="font-bold text-white text-sm">
                        {tournament.structure === TournamentStructure.SWISS && (t.tournaments.form.structureSwiss || 'Swiss')}
                        {tournament.structure === TournamentStructure.SINGLE_ELIMINATION && (t.tournaments.form.structureSingleElimination || 'Elimination')}
                        {tournament.structure === TournamentStructure.HYBRID && (t.tournaments.form.structureHybrid || 'Hybrid')}
                      </p>
                      {tournament.structure === TournamentStructure.HYBRID && tournament.topCutSize && (
                        <p className="text-xs text-gray-400 mt-1">Top {tournament.topCutSize}</p>
                      )}
                    </div>

                    {/* Match Format */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Target size={16} className="text-purple-400" />
                        <p className="text-xs text-gray-400">{t.tournaments.detail.matchFormat}</p>
                      </div>
                      <p className="font-bold text-white">{tournament.matchFormat}</p>
                      {tournament.structure === TournamentStructure.HYBRID && tournament.topCutMatchFormat && tournament.topCutMatchFormat !== tournament.matchFormat && (
                        <p className="text-xs text-gray-400 mt-1">Top: {tournament.topCutMatchFormat}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. CALENDRIER */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Calendar size={16} className="text-green-400" />
                    {t.tournaments.detail.schedule || 'Calendrier'}
                  </h3>
                  <div className="bg-gray-900/30 rounded-lg p-4 space-y-3">
                    {/* Start Date */}
                    <div className="flex items-center gap-3">
                      <Calendar size={20} className="text-green-400" />
                      <div className="flex-1">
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
                              <p className="font-semibold text-white">{dateInfo.primary}</p>
                              {dateInfo.secondary && (
                                <p className="text-xs text-gray-400">{dateInfo.secondary}</p>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      {/* Countdown to tournament start */}
                      {tournament.status === TournamentStatus.PUBLISHED && (() => {
                        const countdown = formatCountdown(new Date(tournament.startDate));
                        if (!countdown) return null;
                        return (
                          <div className="text-right">
                            <p className="text-xs text-gray-400">{t.tournaments.detail.startsIn}</p>
                            <p className="font-mono font-semibold text-green-400">{countdown}</p>
                          </div>
                        );
                      })()}
                    </div>

                    {/* End Date */}
                    {tournament.endDate && (
                      <div className="flex items-center gap-3">
                        <Calendar size={20} className="text-green-400" />
                        <div className="flex-1">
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
                                <p className="font-semibold text-white">{dateInfo.primary}</p>
                                {dateInfo.secondary && (
                                  <p className="text-xs text-gray-400">{dateInfo.secondary}</p>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Check-in Period */}
                    {tournament.checkInEnabled && (() => {
                      const startDate = new Date(tournament.startDate);
                      const checkInStartMinutes = tournament.checkInStartMinutes ?? 60;
                      const checkInEndMinutes = tournament.checkInEndMinutes ?? 0;
                      const checkInStart = new Date(startDate.getTime() - checkInStartMinutes * 60 * 1000);
                      const checkInEnd = new Date(startDate.getTime() - checkInEndMinutes * 60 * 1000);
                      const checkInCountdown = tournament.status === TournamentStatus.PUBLISHED ? formatCountdown(checkInStart) : null;

                      const formatTime = (date: Date) => {
                        return date.toLocaleTimeString(language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'it' ? 'it-IT' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: tournament.playType === TournamentPlayType.REMOTE ? undefined : tournament.timezone,
                        });
                      };
                      const formatDate = (date: Date) => {
                        return date.toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'it' ? 'it-IT' : 'en-US', {
                          day: 'numeric',
                          month: 'short',
                          timeZone: tournament.playType === TournamentPlayType.REMOTE ? undefined : tournament.timezone,
                        });
                      };
                      const startDay = formatDate(checkInStart);
                      const endDay = formatDate(checkInEnd);

                      return (
                        <div className="flex items-center gap-3 bg-green-500/5 border border-green-500/20 rounded p-2 -m-2">
                          <Clock size={20} className="text-green-400" />
                          <div className="flex-1">
                            <p className="text-sm text-gray-400">{t.tournaments.detail.checkInPeriod}</p>
                            {startDay === endDay ? (
                              <p className="font-semibold text-white">
                                {formatTime(checkInStart)} - {formatTime(checkInEnd)}
                              </p>
                            ) : (
                              <p className="font-semibold text-white">
                                {startDay} {formatTime(checkInStart)} - {endDay} {formatTime(checkInEnd)}
                              </p>
                            )}
                          </div>
                          {/* Countdown to check-in start */}
                          {checkInCountdown && (
                            <div className="text-right">
                              <p className="text-xs text-gray-400">{t.tournaments.detail.checkInOpensIn}</p>
                              <p className="font-mono font-semibold text-yellow-400">{checkInCountdown}</p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* 3. CONFIGURATION */}
                {((tournament.structure === TournamentStructure.SWISS || tournament.structure === TournamentStructure.HYBRID || tournament.structure === TournamentStructure.SINGLE_ELIMINATION) || tournament.roundDurationMinutes) && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <Wrench size={16} className="text-purple-400" />
                      {t.tournaments.detail.configuration || 'Configuration'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Number of Rounds - Single Elimination */}
                      {tournament.structure === TournamentStructure.SINGLE_ELIMINATION && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                          <Trophy size={20} className="text-yellow-400" />
                          <div>
                            <p className="text-sm text-gray-400">{t.tournaments.detail.eliminationRoundsCount || 'Tours'}</p>
                            <p className="font-semibold text-white">
                              {Math.ceil(Math.log2(tournament.maxPlayers))}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Number of Rounds - Swiss */}
                      {(tournament.structure === TournamentStructure.SWISS || tournament.structure === TournamentStructure.HYBRID) && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                          <Hash size={20} className="text-pink-400" />
                          <div>
                            <p className="text-sm text-gray-400">
                              {tournament.structure === TournamentStructure.HYBRID
                                ? (t.tournaments.detail.swissRoundsCount || 'Rondes suisse')
                                : t.tournaments.detail.rounds}
                            </p>
                            <p className="font-semibold text-white">
                              {(() => {
                                if (tournament.numberOfRounds) return tournament.numberOfRounds;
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
                              <p className="text-xs text-gray-500 italic">{t.tournaments.detail.roundsFlexible}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Number of Rounds - Elimination (Hybrid only) */}
                      {tournament.structure === TournamentStructure.HYBRID && tournament.topCutSize && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                          <Trophy size={20} className="text-yellow-400" />
                          <div>
                            <p className="text-sm text-gray-400">{t.tournaments.detail.eliminationRoundsCount || 'Rondes élimination'}</p>
                            <p className="font-semibold text-white">
                              {Math.log2(tournament.topCutSize)}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Round Duration */}
                      {tournament.roundDurationMinutes && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                          <Clock size={20} className="text-amber-400" />
                          <div>
                            <p className="text-sm text-gray-400">{t.tournaments.detail.roundDuration}</p>
                            <p className="font-semibold text-white">
                              {tournament.roundDurationMinutes} {t.tournaments.detail.minutes}
                              {tournament.topCutRoundDurationMinutes && tournament.topCutRoundDurationMinutes !== tournament.roundDurationMinutes && (
                                <span className="text-gray-400 font-normal">
                                  {' '}({t.tournaments.detail.topCutDuration}: {tournament.topCutRoundDurationMinutes})
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. PARTICIPANTS */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Users size={16} className="text-cyan-400" />
                    {t.tournaments.detail.participants}
                  </h3>
                  <div className="bg-gray-900/30 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl font-bold text-white">{approvedPlayers} / {tournament.maxPlayers}</span>
                      <span className="text-sm text-gray-400">{Math.round((approvedPlayers / tournament.maxPlayers) * 100)}%</span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-700 rounded-full h-3 mb-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.min((approvedPlayers / tournament.maxPlayers) * 100, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400">
                      {(() => {
                        const waitlistCapacity = Math.ceil(tournament.maxPlayers * 0.25);
                        const remainingWaitlist = waitlistCapacity - waitlistedPlayers;
                        const capacityText = `${waitlistCapacity} ${waitlistCapacity > 1 ? t.tournaments.detail.spots : t.tournaments.detail.spot} ${t.tournaments.detail.waitlist}`;
                        if (waitlistedPlayers > 0 && remainingWaitlist !== waitlistCapacity) {
                          return `${capacityText} (${remainingWaitlist} ${remainingWaitlist > 1 ? (t.tournaments.detail.remaining || 'restantes') : (t.tournaments.detail.remainingSingular || 'restante')})`;
                        }
                        return capacityText;
                      })()}
                    </p>
                  </div>
                </div>

                {/* 5. LIEU & ACCÈS */}
                {(tournament.location || tournament.streamUrl) && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <MapPin size={16} className="text-red-400" />
                      {t.tournaments.detail.locationAccess || 'Lieu & Accès'}
                    </h3>
                    <div className="space-y-3">
                      {/* Location */}
                      {tournament.location && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-start gap-3">
                          <MapPin size={20} className="text-red-400 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-sm text-gray-400 mb-1">{t.tournaments.detail.location}</p>
                            {tournament.location.startsWith('http://') || tournament.location.startsWith('https://') ? (
                              <a
                                href={tournament.location}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-red-400 hover:text-red-300 hover:underline inline-flex items-center gap-1 break-all"
                              >
                                {tournament.location}
                                <ExternalLink size={16} className="flex-shrink-0" />
                              </a>
                            ) : (
                              <p className="font-semibold text-white">{tournament.location}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Stream URL */}
                      {tournament.streamUrl && (
                        <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                          <Video size={20} className="text-pink-400" />
                          <div className="flex-1">
                            <p className="text-sm text-gray-400 mb-1">{t.tournaments.detail.streamUrl}</p>
                            <a
                              href={tournament.streamUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-pink-400 hover:text-pink-300 hover:underline inline-flex items-center gap-1.5"
                            >
                              <span className="break-all">{tournament.streamUrl}</span>
                              <ExternalLink size={14} className="flex-shrink-0" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 6. RÈGLES & FRAIS */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Book size={16} className="text-indigo-400" />
                    {t.tournaments.detail.rulesAndFees || 'Règles & Frais'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Proxies */}
                    <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                      <Printer size={20} className="text-indigo-400" />
                      <div>
                        <p className="text-sm text-gray-400">{t.tournaments.detail.proxies}</p>
                        {tournament.proxiesAllowed ? (
                          tournament.allowedProxySets && tournament.allowedProxySets.length > 0 ? (
                            <div>
                              <p className="font-semibold text-green-400">
                                {t.tournaments.detail.allowedForChapters || 'Autorisés pour'}
                              </p>
                              <p className="text-sm text-gray-300">
                                {[...tournament.allowedProxySets]
                                  .sort((a, b) => parseInt(a) - parseInt(b))
                                  .map(setCode => `Ch. ${setCode}`)
                                  .join(', ')}
                              </p>
                            </div>
                          ) : (
                            <p className="font-semibold text-green-400">
                              {t.tournaments.detail.allowed} ({t.tournaments.detail.allChapters || 'tous les chapitres'})
                            </p>
                          )
                        ) : (
                          <p className="font-semibold text-red-400">
                            {t.tournaments.detail.forbidden}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Deck Registration */}
                    <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                      <FileCheck size={20} className={tournament.requireDeckRegistration || tournament.requireColors || tournament.requireDecklistExternal ? "text-orange-400" : "text-gray-400"} />
                      <div>
                        <p className="text-sm text-gray-400">{t.tournaments.detail.deckRegistration || 'Enregistrement deck'}</p>
                        <p className={`font-semibold ${tournament.requireDeckRegistration || tournament.requireColors || tournament.requireDecklistExternal ? 'text-orange-400' : 'text-gray-400'}`}>
                          {tournament.requireDeckRegistration
                            ? (t.tournaments.detail.required || 'Requis')
                            : tournament.requireColors
                              ? (t.tournaments.detail.colorsRequired || 'Couleurs requises')
                              : tournament.requireDecklistExternal
                                ? ((t.tournaments.detail as any).decklistExternal || 'Decklist obligatoire (externe)')
                                : (t.tournaments.detail.notRequired || 'Non requis')}
                        </p>
                      </div>
                    </div>

                    {/* Entry Fee */}
                    <div className="bg-gray-900/30 rounded-lg p-4 flex items-center gap-3">
                      <Euro size={20} className={tournament.entryFee && tournament.entryFee > 0 ? "text-yellow-400" : "text-green-400"} />
                      <div>
                        <p className="text-sm text-gray-400">{t.tournaments.detail.entryFee}</p>
                        <p className={`font-semibold ${tournament.entryFee && tournament.entryFee > 0 ? "text-yellow-400" : "text-green-400"}`}>
                          {tournament.entryFee && tournament.entryFee > 0 ? `${tournament.entryFee}€` : (t.tournaments.detail.free || 'Gratuit')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Column: Google Map + Staff (Large screens only) */}
            {tournament.playType === TournamentPlayType.PHYSICAL &&
              tournament.location &&
              !tournament.location.startsWith('http://') &&
              !tournament.location.startsWith('https://') && (
                <div className="hidden xl:block space-y-6">
                  {/* Google Map */}
                  <div className="p-3 md:p-6 flex flex-col">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <MapPin size={24} className="text-red-400" />
                      {t.tournaments.detail.locationTitle}
                    </h2>
                    <div className="flex-1">
                      <GoogleMap address={tournament.location} className="h-80" />
                    </div>
                  </div>

                  {/* Tournament Staff Info - Desktop (Compact) */}
                  <div className="p-3 md:p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <Shield size={24} className="text-purple-400" />
                      {t.tournaments.staffManager?.title || 'Tournament Staff'}
                    </h2>

                    {/* Association organizer info */}
                    {tournament.organizedBy && (
                      <div className="mb-4 p-3 bg-purple-900/20 border border-purple-700/50 rounded-lg">
                        <p className="text-sm text-purple-300">
                          {t.tournaments.list.organizedBy || 'Organized by'}{' '}
                          <span className="font-semibold text-white">{tournament.organizedBy}</span>
                        </p>
                      </div>
                    )}

                    <div className="space-y-2">
                      {/* Creator (always shown first as Admin) */}
                      {(() => {
                        const creatorStaffEntry = tournament.staff?.find(s => s.userId === tournament.creatorId);
                        const creatorRoles = creatorStaffEntry?.roles || [];
                        // Show Admin badge if not already in roles
                        const hasAdminRole = creatorRoles.includes(TournamentRole.ADMIN);
                        return (
                          <div className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={tournament.creator.avatar}
                                username={tournament.creator.username || tournament.creator.discordUsername}
                                size="sm"
                              />
                              <span className="text-white font-medium">
                                {tournament.creator.username || tournament.creator.discordUsername || 'Unknown'}
                              </span>
                            </div>
                            <div className="flex gap-1">
                              {!hasAdminRole && (
                                <span className="px-2 py-1 text-xs font-medium rounded bg-blue-600 text-white">
                                  {t.tournaments.roles?.admin || 'Admin'}
                                </span>
                              )}
                              {creatorRoles.map(role => (
                                <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                                  role === TournamentRole.ADMIN ? 'bg-blue-600' :
                                  role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                                } text-white`}>
                                  {role === TournamentRole.ADMIN ? (t.tournaments.roles?.admin || 'Admin') :
                                   role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                                   (t.tournaments.roles?.judge || 'Judge')}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Staff Admins (excluding creator) */}
                      {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.ADMIN) && s.userId !== tournament.creatorId).map(staffMember => (
                        <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={staffMember.user.avatar}
                              username={staffMember.user.username || staffMember.user.discordUsername}
                              size="sm"
                            />
                            <span className="text-white font-medium">
                              {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {staffMember.roles?.map(role => (
                              <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                                role === TournamentRole.ADMIN ? 'bg-blue-600' :
                                role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                              } text-white`}>
                                {role === TournamentRole.ADMIN ? (t.tournaments.roles?.admin || 'Admin') :
                                 role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                                 (t.tournaments.roles?.judge || 'Judge')}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}

                      {/* Staff Head Judges (not also admin, excluding creator) */}
                      {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.HEAD_JUDGE) && !s.roles?.includes(TournamentRole.ADMIN) && s.userId !== tournament.creatorId).map(staffMember => (
                        <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={staffMember.user.avatar}
                              username={staffMember.user.username || staffMember.user.discordUsername}
                              size="sm"
                            />
                            <span className="text-white font-medium">
                              {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {staffMember.roles?.map(role => (
                              <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                                role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                              } text-white`}>
                                {role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                                 (t.tournaments.roles?.judge || 'Judge')}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}

                      {/* Staff Judges (not also admin or head judge, excluding creator) */}
                      {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.JUDGE) && !s.roles?.includes(TournamentRole.ADMIN) && !s.roles?.includes(TournamentRole.HEAD_JUDGE) && s.userId !== tournament.creatorId).map(staffMember => (
                        <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={staffMember.user.avatar}
                              username={staffMember.user.username || staffMember.user.discordUsername}
                              size="sm"
                            />
                            <span className="text-white font-medium">
                              {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                            </span>
                          </div>
                          <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-600 text-white">
                            {t.tournaments.roles?.judge || 'Judge'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Description - Full width */}
          {tournament.description && tournament.description.replace(/<[^>]*>/g, '').trim() && (
            <div className="p-3 mb-4 md:p-6 md:mb-6 overflow-hidden">
              <div
                className="text-gray-300 prose prose-invert max-w-none break-words [&_a]:break-all [&_p]:min-h-[1.5em] [&_p]:mb-2 [&_p:last-child]:mb-0"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(tournament.description) }}
              />
            </div>
          )}

          {/* Report button - shown when not creator */}
          {user && tournament.creatorId !== user.id && (
            <div className="mb-4 md:mb-6 px-3 md:px-0">
              <ReportButton
                resourceType="TOURNAMENT"
                resourceId={tournament.id}
                resourceName={tournament.name}
              />
            </div>
          )}

          {/* Google Map for Mobile - Only for physical tournaments with address */}
          {tournament.playType === TournamentPlayType.PHYSICAL &&
            tournament.location &&
            !tournament.location.startsWith('http://') &&
            !tournament.location.startsWith('https://') && (
              <div className="p-3 mb-4 md:p-6 md:mb-6 xl:hidden">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <MapPin size={24} className="text-red-400" />
                  {t.tournaments.detail.locationTitle}
                </h2>
                <GoogleMap address={tournament.location} className="h-80" />
              </div>
            )}

          {/* Tournament Staff Info - Mobile/Tablet (or Desktop if no map) */}
          <div className={`mb-6 ${
            // Hide on xl only if there's a map (staff is in right column)
            tournament.playType === TournamentPlayType.PHYSICAL &&
            tournament.location &&
            !tournament.location.startsWith('http://') &&
            !tournament.location.startsWith('https://')
              ? 'xl:hidden'
              : ''
          }`}>
            <div className="p-3 md:p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Shield size={24} className="text-purple-400" />
                {t.tournaments.staffManager?.title || 'Tournament Staff'}
              </h2>

              {/* Association organizer info */}
              {tournament.organizedBy && (
                <div className="mb-4 p-3 bg-purple-900/20 border border-purple-700/50 rounded-lg">
                  <p className="text-sm text-purple-300">
                    {t.tournaments.list.organizedBy || 'Organized by'}{' '}
                    <span className="font-semibold text-white">{tournament.organizedBy}</span>
                  </p>
                </div>
              )}

              <div className="space-y-2">
                {/* Creator (always shown first as Admin) */}
                {(() => {
                  const creatorStaffEntry = tournament.staff?.find(s => s.userId === tournament.creatorId);
                  const creatorRoles = creatorStaffEntry?.roles || [];
                  // Show Admin badge if not already in roles
                  const hasAdminRole = creatorRoles.includes(TournamentRole.ADMIN);
                  return (
                    <div className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={tournament.creator.avatar}
                          username={tournament.creator.username || tournament.creator.discordUsername}
                          size="sm"
                        />
                        <span className="text-white font-medium">
                          {tournament.creator.username || tournament.creator.discordUsername || 'Unknown'}
                        </span>
                      </div>
                      <div className="flex gap-1 flex-wrap justify-end">
                        {!hasAdminRole && (
                          <span className="px-2 py-1 text-xs font-medium rounded bg-blue-600 text-white">
                            {t.tournaments.roles?.admin || 'Admin'}
                          </span>
                        )}
                        {creatorRoles.map(role => (
                          <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                            role === TournamentRole.ADMIN ? 'bg-blue-600' :
                            role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                          } text-white`}>
                            {role === TournamentRole.ADMIN ? (t.tournaments.roles?.admin || 'Admin') :
                             role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                             (t.tournaments.roles?.judge || 'Judge')}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Staff Admins (excluding creator) */}
                {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.ADMIN) && s.userId !== tournament.creatorId).map(staffMember => (
                  <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={staffMember.user.avatar}
                        username={staffMember.user.username || staffMember.user.discordUsername}
                        size="sm"
                      />
                      <span className="text-white font-medium">
                        {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {staffMember.roles?.map(role => (
                        <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                          role === TournamentRole.ADMIN ? 'bg-blue-600' :
                          role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                        } text-white`}>
                          {role === TournamentRole.ADMIN ? (t.tournaments.roles?.admin || 'Admin') :
                           role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                           (t.tournaments.roles?.judge || 'Judge')}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Staff Head Judges (not also admin, excluding creator) */}
                {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.HEAD_JUDGE) && !s.roles?.includes(TournamentRole.ADMIN) && s.userId !== tournament.creatorId).map(staffMember => (
                  <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={staffMember.user.avatar}
                        username={staffMember.user.username || staffMember.user.discordUsername}
                        size="sm"
                      />
                      <span className="text-white font-medium">
                        {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {staffMember.roles?.map(role => (
                        <span key={role} className={`px-2 py-1 text-xs font-medium rounded ${
                          role === TournamentRole.HEAD_JUDGE ? 'bg-amber-600' : 'bg-yellow-600'
                        } text-white`}>
                          {role === TournamentRole.HEAD_JUDGE ? t.tournaments.detail.headJudge :
                           (t.tournaments.roles?.judge || 'Judge')}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Staff Judges (not also admin or head judge, excluding creator) */}
                {tournament.staff?.filter(s => s.roles?.includes(TournamentRole.JUDGE) && !s.roles?.includes(TournamentRole.ADMIN) && !s.roles?.includes(TournamentRole.HEAD_JUDGE) && s.userId !== tournament.creatorId).map(staffMember => (
                  <div key={staffMember.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={staffMember.user.avatar}
                        username={staffMember.user.username || staffMember.user.discordUsername}
                        size="sm"
                      />
                      <span className="text-white font-medium">
                        {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
                      </span>
                    </div>
                    <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-600 text-white">
                      {t.tournaments.roles?.judge || 'Judge'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Participants List */}
          {tournament.participants && tournament.participants.length > 0 && (() => {
            // Group participants by status, sorted by registration date (newest first)
            const sortByNewest = (a: typeof tournament.participants[0], b: typeof tournament.participants[0]) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

            const allParticipants = tournament.participants.filter(p => {
              if (!participantSearchQuery.trim()) return true;
              const query = participantSearchQuery.toLowerCase();
              // For manual participants, search by pseudo
              if (p.isManual) {
                const pseudo = (p.pseudo || '').toLowerCase();
                return pseudo.includes(query);
              }
              const username = (p.user?.username || '').toLowerCase();
              const discordUsername = (p.user?.discordUsername || '').toLowerCase();
              return username.includes(query) || discordUsername.includes(query);
            });

            const approvedParticipants = allParticipants.filter(p => {
              if (p.status !== ParticipantStatus.APPROVED) return false;
              return !p.isDropped;
            }).sort(sortByNewest);

            const pendingParticipants = allParticipants.filter(p => p.status === ParticipantStatus.PENDING).sort(sortByNewest);
            const waitlistedParticipants = allParticipants.filter(p => p.status === ParticipantStatus.WAITLISTED).sort(sortByNewest);
            const droppedParticipants = allParticipants.filter(p => {
              if (p.status !== ParticipantStatus.APPROVED || p.role !== ParticipantRole.PLAYER) return false;
              return p.isDropped;
            }).sort(sortByNewest);

            const toggleSection = (section: string) => {
              setExpandedParticipantSections(prev => {
                const newSet = new Set(prev);
                if (newSet.has(section)) {
                  newSet.delete(section);
                } else {
                  newSet.add(section);
                }
                return newSet;
              });
            };

            const renderParticipantBadge = (participant: typeof tournament.participants[0]) => {
              const isCurrentUser = user?.id === participant.userId;
              const isDropped = participant.isDropped || false;

              // Determine border color based on role
              const getBorderClass = () => {
                if (isDropped) return 'border-red-800/50';
                if (participant.role === ParticipantRole.STREAMER) return 'border-purple-500';
                return 'border-gray-600 hover:border-gray-500';
              };

              // For manual participants, display as a non-clickable badge (no profile)
              const displayName = participant.isManual
                ? (participant.pseudo || 'Unknown')
                : (participant.user?.username || participant.user?.discordUsername || 'Unknown');

              const avatarSrc = participant.isManual ? null : participant.user?.avatar;

              return (
                <button
                  key={participant.id}
                  onClick={() => !participant.isManual && participant.userId && navigate(`/profile/${participant.userId}`)}
                  disabled={participant.isManual}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all group ${
                    isDropped
                      ? 'bg-red-900/20 opacity-70 hover:opacity-100'
                      : 'bg-gray-700/50 hover:bg-gray-600/50'
                  } ${getBorderClass()} ${participant.isManual ? 'cursor-default' : ''}`}
                >
                  <Avatar
                    src={avatarSrc}
                    username={displayName}
                    size="sm"
                  />
                  <span className={`text-sm text-white ${!participant.isManual ? 'group-hover:text-indigo-300' : ''} transition-colors ${
                    isCurrentUser ? 'font-bold' : 'font-medium'
                  }`}>
                    {displayName}
                  </span>
                  {/* Role icons */}
                  {participant.role === ParticipantRole.STREAMER && (
                    <Video size={16} className="text-purple-400" />
                  )}
                  {/* Deck colors for completed tournaments or when publicDecklists is enabled */}
                  {(tournament?.status === TournamentStatus.COMPLETED || tournament?.publicDecklists) &&
                    tournament?.requireDeckRegistration &&
                    participant.role === ParticipantRole.PLAYER &&
                    participant.status === ParticipantStatus.APPROVED &&
                    participant.tournamentDeck?.colors && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        if (participant.tournamentDeckId) {
                          handleViewDecklist(
                            participant.tournamentDeckId,
                            displayName,
                            avatarSrc
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ColorIcons colors={participant.tournamentDeck.colors} size="sm" />
                    </span>
                  )}
                  {/* Colors without deck (requireColors, or deck colors when only colors are public) */}
                  {canViewColors &&
                    (tournament?.requireColors || tournament?.requireDeckRegistration) &&
                    !participant.tournamentDeck?.colors &&
                    participant.role === ParticipantRole.PLAYER &&
                    participant.status === ParticipantStatus.APPROVED &&
                    participant.colors &&
                    participant.colors.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <ColorIcons colors={participant.colors} size="sm" />
                    </span>
                  )}
                  {/* Dropped indicator */}
                  {isDropped && (
                    <span className="text-xs text-red-400">
                      (R{participant.droppedAfterRound})
                    </span>
                  )}
                </button>
              );
            };

            const renderSection = (
              sectionKey: string,
              title: string,
              participants: typeof tournament.participants,
              colorClass: string = 'text-gray-400'
            ) => {
              if (participants.length === 0) return null;
              const isExpanded = expandedParticipantSections.has(sectionKey);

              // Count by role
              const playerCount = participants.filter(p => p.role === ParticipantRole.PLAYER).length;
              const streamerCount = participants.filter(p => p.role === ParticipantRole.STREAMER).length;

              return (
                <div className="border-t border-gray-700 first:border-t-0">
                  <button
                    onClick={() => toggleSection(sectionKey)}
                    className="w-full flex items-center justify-between py-3 text-left hover:bg-gray-700/30 transition-colors rounded"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      {isExpanded ? (
                        <ChevronDown size={18} className="text-gray-400" />
                      ) : (
                        <ChevronRight size={18} className="text-gray-400" />
                      )}
                      <span className={`font-medium ${colorClass}`}>{title}</span>
                      <div className="flex items-center gap-1.5">
                        {playerCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs bg-gray-600 text-gray-300 px-2 py-0.5 rounded-full">
                            <Users size={12} className="text-cyan-400" />
                            {playerCount}
                          </span>
                        )}
                        {streamerCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs bg-gray-600 text-gray-300 px-2 py-0.5 rounded-full">
                            <Video size={12} className="text-purple-400" />
                            {streamerCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="flex flex-wrap gap-2 pb-4 pl-6">
                      {participants.map(p => renderParticipantBadge(p))}
                    </div>
                  )}
                </div>
              );
            };

            return (
              <div className="p-3 md:p-6">
                <h2 className="text-xl font-bold text-white mb-4">
                  {t.tournaments.detail.participantsList}
                  <span className="ml-2 text-sm font-normal text-gray-400">
                    ({tournament.participants.filter(p => p.status === ParticipantStatus.APPROVED).length})
                  </span>
                </h2>

                {/* Search Input */}
                <div className="relative mb-4">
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

                {/* Participant sections */}
                <div className="space-y-1">
                  {renderSection(
                    'approved',
                    tournament.requireApproval
                      ? t.tournaments.participantStatuses.approved
                      : t.tournaments.participantStatuses.registered,
                    approvedParticipants,
                    'text-green-400'
                  )}
                  {renderSection('pending', t.tournaments.participantStatuses.pending, pendingParticipants, 'text-yellow-400')}
                  {renderSection('waitlisted', t.tournaments.participantStatuses.waitlisted, waitlistedParticipants, 'text-orange-400')}
                  {renderSection('dropped', t.tournaments.detail.dropped, droppedParticipants, 'text-red-400')}
                </div>
              </div>
            );
          })()}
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

      {/* Check-in Modal */}
      {showCheckInModal && tournament && userParticipation && (
        <TournamentCheckInModal
          tournament={tournament}
          participant={userParticipation}
          onClose={() => setShowCheckInModal(false)}
        />
      )}

      {/* Modify Deck Modal */}
      {showModifyDeckModal && tournament && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowModifyDeckModal(false)}
        >
          <div
            className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setShowModifyDeckModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-bold text-white mb-4 pr-8">
              {(t.tournaments.checkIn as any)?.modifyDeck || 'Modify deck'}
            </h3>

            <DeckSelector
              tournamentFormat={tournament.format}
              selectedDeckId={modifyDeckSelectedId}
              onDeckSelect={setModifyDeckSelectedId}
              optional={
                // Allow removing deck only if: check-in enabled AND not checked in AND not in check-in period
                tournament.checkInEnabled &&
                !userParticipation?.checkedIn &&
                !isInCheckInPeriod(tournament)
              }
            />

            {/* Info about reselecting the same deck */}
            <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-3 mt-4">
              <p className="text-xs text-amber-300">
                <strong>{t.tournaments.deckSelector.deckCopyNotice}</strong>{' '}
                {(t.tournaments.deckSelector as any).deckReselectNotice || 'If you select the same deck, the current version will replace the one registered for the tournament.'}
              </p>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModifyDeckModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              >
                {t.tournaments.common.cancel}
              </button>
              <button
                onClick={() => {
                  // Allow null/undefined to remove deck
                  updateCheckInDeckMutation.mutate(modifyDeckSelectedId || null);
                }}
                disabled={updateCheckInDeckMutation.isPending}
                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50"
              >
                {updateCheckInDeckMutation.isPending ? '...' : t.tournaments.common.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modify Colors Modal */}
      {showModifyColorsModal && tournament && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowModifyColorsModal(false)}
        >
          <div
            className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setShowModifyColorsModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-bold text-white mb-4 pr-8">
              {(t.tournaments.detail as any).modifyColors || 'Modify colors'}
            </h3>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 justify-center">
                {['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColors(prev =>
                        prev.includes(color)
                          ? prev.filter(c => c !== color)
                          : [...prev, color]
                      );
                    }}
                    className={`relative p-2 rounded-lg transition-all ${
                      selectedColors.includes(color)
                        ? 'ring-2 ring-purple-500 bg-gray-700'
                        : 'bg-gray-800 hover:bg-gray-700'
                    }`}
                  >
                    <ColorIcons colors={[color]} size="md" />
                    {selectedColors.includes(color) && (
                      <div className="absolute -top-1 -right-1 bg-purple-500 rounded-full p-0.5">
                        <CheckCircle size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModifyColorsModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              >
                {t.tournaments.common.cancel}
              </button>
              <button
                onClick={() => {
                  updateColorsMutation.mutate(sortColors(selectedColors));
                }}
                disabled={updateColorsMutation.isPending || selectedColors.length === 0}
                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50"
              >
                {updateColorsMutation.isPending ? '...' : t.tournaments.common.save}
              </button>
            </div>
          </div>
        </div>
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
          currentParticipantId={tournament.userParticipation?.id}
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
          playerAvatar={selectedPlayerAvatar}
          onClose={() => {
            setShowDecklistModal(false);
            setSelectedTournamentDeckId(null);
            setSelectedPlayerName('');
            setSelectedPlayerAvatar(null);
          }}
        />
      )}

      {/* My Deck Modal */}
      {showMyDeckModal && userParticipation?.tournamentDeck?.id && (
        <DecklistViewModal
          tournamentDeckId={userParticipation.tournamentDeck.id}
          playerName={user?.username || user?.discordUsername || ''}
          playerAvatar={user?.avatar}
          onClose={() => setShowMyDeckModal(false)}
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

      {/* Mobile Floating Action Buttons */}
      {isMobileDevice && tournament && (canAccessAdminPage || (user && tournament.status === TournamentStatus.PUBLISHED && !isRegistered) || (!user && tournament.status === TournamentStatus.PUBLISHED)) && (
        <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2">
          {canAccessAdminPage && (
            <button
              onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/admin`)}
              className="px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full font-semibold shadow-lg transition flex items-center gap-2"
            >
              <Settings size={18} />
              {t.tournaments.detail.manageTournament}
            </button>
          )}
          {user && tournament.status === TournamentStatus.PUBLISHED && !isRegistered && (
            <button
              onClick={handleRegister}
              className="px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-full font-semibold shadow-lg transition flex items-center gap-2"
            >
              <Users size={18} />
              {t.tournaments.detail.register}
            </button>
          )}
          {!user && tournament.status === TournamentStatus.PUBLISHED && (
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-semibold shadow-lg transition flex items-center gap-2"
            >
              <LogIn size={18} />
              {t.nav.login}
            </button>
          )}
        </div>
      )}

      {/* Share Modal - Large with Preview */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => { setShowShareModal(false); setPreviewImageUrl(null); setPreviewBlob(null); }}>
          <div className="bg-gray-800 rounded-xl p-6 max-w-5xl w-full max-h-[90vh] overflow-y-auto border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">{t.tournaments.detail.shareTitle}</h3>
              <button
                onClick={() => { setShowShareModal(false); setPreviewImageUrl(null); setPreviewBlob(null); }}
                className="text-gray-400 hover:text-white transition"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Image Preview */}
              <div className="space-y-4">
                <label className="block text-sm font-medium text-gray-400">{t.tournaments.detail.imageLabel}</label>
                <div className="bg-gray-900 rounded-xl p-4 flex items-center justify-center min-h-[400px]">
                  {previewImageUrl ? (
                    <img
                      src={previewImageUrl}
                      alt="Tournament Preview"
                      className="max-w-full max-h-[500px] rounded-lg shadow-2xl"
                    />
                  ) : (
                    <div className="text-gray-500">
                      <LoadingSpinner text={t.tournaments.detail.generatingImage} />
                    </div>
                  )}
                </div>
                {/* Image Action Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      if (previewBlob && tournament) {
                        downloadTournamentImage(previewBlob, tournament.name);
                      }
                    }}
                    disabled={!previewBlob}
                    className="flex-1 px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                  >
                    <Download size={20} />
                    {t.tournaments.detail.downloadImage}
                  </button>
                  <button
                    onClick={async () => {
                      if (previewBlob) {
                        const success = await copyTournamentImageToClipboard(previewBlob);
                        if (success) {
                          setImageCopied(true);
                          setTimeout(() => setImageCopied(false), 2000);
                        }
                      }
                    }}
                    disabled={!previewBlob}
                    className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                  >
                    {imageCopied ? <Check size={20} /> : <Image size={20} />}
                    {imageCopied ? t.tournaments.detail.imageCopied : t.tournaments.detail.copyImage}
                  </button>
                </div>
                {/* Team share info message */}
                <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <Info size={20} className="text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-200">
                    {tournament?.status === TournamentStatus.COMPLETED
                      ? t.tournaments.detail.teamShareInfoCompleted
                      : t.tournaments.detail.teamShareInfoPending}
                  </p>
                </div>
              </div>

              {/* Right Column - Sharing Options */}
              <div className="space-y-6">
                {/* Copy Link Section */}
                <div>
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

                {/* QR Code Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.tournaments.detail.qrCodeLabel}</label>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setShowQrCodeFullscreen(true)}
                      className="bg-gray-700 p-2 rounded-lg hover:bg-gray-600 transition cursor-pointer shrink-0"
                      title={t.tournaments.detail.qrCodeEnlarge}
                    >
                      {qrCodeDataUrl ? (
                        <img src={qrCodeDataUrl} alt="QR Code" className="w-24 h-24" />
                      ) : (
                        <div className="w-24 h-24 flex items-center justify-center">
                          <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full" />
                        </div>
                      )}
                    </button>
                    <div className="flex-1 space-y-2">
                      <p className="text-sm text-gray-400">{t.tournaments.detail.qrCodeDescription}</p>
                      <button
                        onClick={handleCopyQrCode}
                        disabled={!qrCodeDataUrl}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition flex items-center gap-2"
                      >
                        {qrCodeCopied ? <Check size={18} /> : <Copy size={18} />}
                        {qrCodeCopied ? t.tournaments.detail.copied : t.tournaments.detail.copyQrCode}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Native share button (mobile only) */}
                {canShare && (
                  <div>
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
                      className="flex items-center justify-center gap-2 px-4 py-3 bg-black hover:bg-gray-900 text-white rounded-lg font-medium transition"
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
                  onClick={() => { setShowShareModal(false); setPreviewImageUrl(null); setPreviewBlob(null); }}
                  className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition"
                >
                  {t.tournaments.detail.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Fullscreen Modal */}
      {showQrCodeFullscreen && qrCodeDataUrl && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4"
          onClick={() => setShowQrCodeFullscreen(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-sm w-full border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">{t.tournaments.detail.qrCodeLabel}</h3>
              <button
                onClick={() => setShowQrCodeFullscreen(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex justify-center bg-gray-700 p-4 rounded-lg">
              <img src={qrCodeDataUrl} alt="QR Code" className="w-64 h-64" />
            </div>
            <p className="text-center text-sm text-gray-400 mt-4">{t.tournaments.detail.qrCodeDescription}</p>
            <button
              onClick={() => {
                handleCopyQrCode();
                setShowQrCodeFullscreen(false);
              }}
              className="mt-4 w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
            >
              <Copy size={18} />
              {t.tournaments.detail.copyQrCode}
            </button>
          </div>
        </div>
      )}

      {/* Tournament Image Exporter (hidden, used for image generation) */}
      {showShareModal && tournament && (
        <TournamentImageExporter
          tournament={tournament}
          standings={standings}
          language={language}
          currentUserId={user?.id}
          onPreviewGenerated={(url, blob) => {
            setPreviewImageUrl(url);
            setPreviewBlob(blob);
          }}
        />
      )}
    </>
  );
}
