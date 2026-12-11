import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Crown, Star, Shield, ClipboardList, EyeOff, Share2, Copy, Check, X, Download } from 'lucide-react';
import * as Flags from 'country-flag-icons/react/3x2';
import QRCode from 'qrcode';
import { format } from 'date-fns';
import { fr, enUS, de, it } from 'date-fns/locale';
import DatePicker, { registerLocale } from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

// Register locales for react-datepicker
registerLocale('fr', fr);
registerLocale('de', de);
registerLocale('it', it);
registerLocale('en', enUS);
import { teamService } from '../services/teamService';
import { DeckKindToggle } from '../components/decks/DeckKindToggle';
import { toApiKind, type DeckKindFilter } from '../utils/deckKind';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EditTeamModal } from '../components/teams/EditTeamModal';
import { DeleteTeamModal } from '../components/teams/DeleteTeamModal';
import { ReportButton } from '../components/reports/ReportButton';
import { ColorIcon } from '../components/cards/ColorIcon';
import { DeckCard } from '../components/decks/DeckCard';
import { DeckCompareProvider, useDeckCompare } from '../contexts/DeckCompareContext';
import { FloatingCompareButton } from '../components/decks/FloatingCompareButton';
import { mapTeamError } from '../utils/teamErrorMapper';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { RoleManagementModal } from '../components/teams/RoleManagementModal';
import { ApplicationQuestionsManager } from '../components/teams/ApplicationQuestionsManager';
import { DeckFolderBar } from '../components/decks/folders/DeckFolderBar';
import { TeamImageExporter, downloadTeamImage, copyTeamImageToClipboard } from '../components/teams/TeamImageExporter';
import type { Team, TeamMember } from '../types/team.types';
import { TeamMemberRole, hasMinimumRole, canManageMember } from '../types/team.types';

// Touch device detection
const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

function TeamDetailPageContent() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();

  // Touch device detection state
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(isTouchDevice());
  }, []);

  const getDateFnsLocale = () => {
    switch (language) {
      case 'fr': return fr;
      case 'de': return de;
      case 'it': return it;
      default: return enUS;
    }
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  // Deck comparison context
  const { isSelected, toggleDeckSelection, canSelectMore } = useDeckCompare();

  const [applicationMessage, setApplicationMessage] = useState('');
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [currentInvite, setCurrentInvite] = useState<any>(null);
  const [isLoadingInvite, setIsLoadingInvite] = useState(false);
  const [inviteExpiresAt, setInviteExpiresAt] = useState<string>('');
  const [isUpdatingInvite, setIsUpdatingInvite] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [applicationToReject, setApplicationToReject] = useState<string | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [memberToManageRole, setMemberToManageRole] = useState<TeamMember | null>(null);
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [applicationAnswers, setApplicationAnswers] = useState<Record<string, string>>({});

  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [qrCodeCopied, setQrCodeCopied] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [showQrCodeFullscreen, setShowQrCodeFullscreen] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'warning' | 'danger' | 'info';
    confirmLabel?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Team decks filter state
  const [deckSearchQuery, setDeckSearchQuery] = useState('');
  const [debouncedDeckSearch, setDebouncedDeckSearch] = useState('');
  const [deckColorFilter, setDeckColorFilter] = useState<string[]>([]);
  const [deckPage, setDeckPage] = useState(1);
  const [deckFolderId, setDeckFolderId] = useState<string | undefined>(undefined);
  const [deckKindFilter, setDeckKindFilter] = useState<DeckKindFilter>('ALL');
  const allColors = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDeckSearch(deckSearchQuery);
      setDeckPage(1); // Reset to first page on search change
    }, 300);
    return () => clearTimeout(timer);
  }, [deckSearchQuery]);

  // Reset page when color or folder filter changes
  useEffect(() => {
    setDeckPage(1);
  }, [deckColorFilter, deckFolderId, deckKindFilter]);

  // Check Web Share API availability
  useEffect(() => {
    setCanShare(!!navigator.share);
  }, []);

  // Generate QR code when share modal opens
  useEffect(() => {
    if (showShareModal && id) {
      const teamUrl = `${window.location.origin}/teams/${id}`;
      QRCode.toDataURL(teamUrl, {
        width: 200,
        margin: 2,
        color: {
          dark: '#FFFFFF',
          light: '#1F2937',
        },
      })
        .then(setQrCodeDataUrl)
        .catch(console.error);
      setLinkCopied(false);
      setQrCodeCopied(false);
      setImageCopied(false);
      setPreviewImageUrl(null);
      setPreviewBlob(null);
    }
  }, [showShareModal, id]);

  // Fetch team details
  const {
    data: team,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['team', id],
    queryFn: () => teamService.getTeamById(id!),
    enabled: !!id,
  });

  // Fetch applications if user can manage applications (RECRUITER+)
  const { data: applications } = useQuery({
    queryKey: ['teamApplications', id],
    queryFn: () => teamService.getTeamApplications(id!),
    enabled: !!id && !!user && hasMinimumRole(team?.members?.find(m => m.userId === user.id)?.role, TeamMemberRole.RECRUITER),
  });

  const isCreator = user && team?.creatorId === user.id;
  const currentUserMembership = user && team?.members?.find((m) => m.userId === user.id);
  const isMember = !!currentUserMembership;
  const currentUserRole = currentUserMembership?.role;

  // Role-based permissions
  const canEditTeamInfo = hasMinimumRole(currentUserRole, TeamMemberRole.MODERATOR);
  const canManageInvites = hasMinimumRole(currentUserRole, TeamMemberRole.RECRUITER);
  const canManageApplications = hasMinimumRole(currentUserRole, TeamMemberRole.RECRUITER);
  const canRemoveMembers = hasMinimumRole(currentUserRole, TeamMemberRole.MODERATOR);
  const canAssignRoles = hasMinimumRole(currentUserRole, TeamMemberRole.ADMINISTRATOR);

  // Fetch team decks if user is a member (paginated with server-side filters)
  const { data: teamDecksResponse, isLoading: isLoadingDecks, isFetching: isFetchingDecks } = useQuery({
    queryKey: ['teamDecks', id, deckPage, debouncedDeckSearch, deckColorFilter, deckFolderId, deckKindFilter],
    queryFn: () => deckService.getTeamDecks(id!, {
      page: deckPage,
      limit: 12,
      search: debouncedDeckSearch || undefined,
      colors: deckColorFilter.length > 0 ? deckColorFilter : undefined,
      folderId: deckFolderId,
      kind: toApiKind(deckKindFilter),
    }),
    enabled: !!id && !!user && !!isMember,
    placeholderData: keepPreviousData, // Keep previous data while loading new page
  });
  const teamDecks = teamDecksResponse?.decks;
  const totalDecks = teamDecksResponse?.total ?? 0;
  const totalPages = Math.ceil(totalDecks / 12);

  // Fetch user's teams to check if they already have a team
  const { data: userTeams } = useQuery({
    queryKey: ['userTeams'],
    queryFn: () => teamService.getUserTeams(),
    enabled: !!user,
  });
  const hasAnyTeam = !!(userTeams?.createdTeam || (userTeams?.memberTeams && userTeams.memberTeams.length > 0));

  // Fetch team questions for application form
  const { data: teamQuestions = [] } = useQuery({
    queryKey: ['teamQuestions', id],
    queryFn: () => teamService.getTeamQuestions(id!),
    enabled: !!id && !!user && !isMember && team?.isRecruiting,
  });

  const userApplication = user && team?.applications && team.applications.length > 0 ? team.applications[0] : null;
  const hasApplied = !!userApplication;

  // Mutations
  const applyMutation = useMutation({
    mutationFn: () => {
      // Build answers array from the answers state
      const answers = Object.entries(applicationAnswers)
        .filter(([, answer]) => answer.trim() !== '')
        .map(([questionId, answer]) => ({ questionId, answer: answer.trim() }));

      return teamService.applyToTeam(id!, {
        message: applicationMessage || undefined,
        answers: answers.length > 0 ? answers : undefined,
      });
    },
    onSuccess: () => {
      showToast(t.teams.applicationSentSuccess, 'success');
      setShowApplicationModal(false);
      setApplicationMessage('');
      setApplicationAnswers({});
      queryClient.invalidateQueries({ queryKey: ['team', id] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const leaveMutation = useMutation({
    mutationFn: () => teamService.leaveTeam(id!),
    onSuccess: () => {
      showToast(t.teams.leftTeam, 'success');
      navigate('/teams');
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const acceptApplicationMutation = useMutation({
    mutationFn: (applicationId: string) => teamService.acceptApplication(id!, applicationId),
    onSuccess: () => {
      showToast(t.teams.applicationAccepted, 'success');
      queryClient.invalidateQueries({ queryKey: ['team', id] });
      queryClient.invalidateQueries({ queryKey: ['teamApplications', id] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const rejectApplicationMutation = useMutation({
    mutationFn: (applicationId: string) => teamService.rejectApplication(id!, applicationId),
    onSuccess: () => {
      showToast(t.teams.applicationRejected, 'success');
      queryClient.invalidateQueries({ queryKey: ['teamApplications', id] });
      setShowRejectModal(false);
      setApplicationToReject(null);
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const unshareDeckMutation = useMutation({
    mutationFn: (deckId: string) => teamService.unshareDeck(id!, deckId),
    onSuccess: () => {
      showToast(t.teams.deckUnshared || 'Deck unshared from team', 'success');
      queryClient.invalidateQueries({ queryKey: ['teamDecks', id] });
      // Unsharing takes the deck out of the team folders
      queryClient.invalidateQueries({ queryKey: ['deckFolders'] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const handleRejectApplication = (applicationId: string) => {
    setApplicationToReject(applicationId);
    setShowRejectModal(true);
  };

  const confirmRejectApplication = () => {
    if (applicationToReject) {
      rejectApplicationMutation.mutate(applicationToReject);
    }
  };

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: string) => teamService.removeMember(id!, memberId),
    onSuccess: () => {
      showToast(t.teams.memberRemoved, 'success');
      queryClient.invalidateQueries({ queryKey: ['team', id] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => teamService.deleteTeam(id!),
    onSuccess: () => {
      showToast(t.teams.teamDeleted, 'success');
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['userTeams'] });
      navigate('/teams');
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const handleLeaveTeam = () => {
    setConfirmDialog({
      isOpen: true,
      title: t.teams.confirmLeave,
      message: t.teams.confirmLeaveWarning,
      variant: 'danger',
      confirmLabel: t.teams.leave || 'Quitter',
      onConfirm: () => {
        leaveMutation.mutate();
        setConfirmDialog({ ...confirmDialog, isOpen: false });
      },
    });
  };

  const handleDeleteTeam = () => {
    setShowDeleteModal(true);
  };

  const confirmDeleteTeam = () => {
    deleteMutation.mutate();
    setShowDeleteModal(false);
  };

  // Share functions
  const teamUrl = `${window.location.origin}/teams/${id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(teamUrl);
      setLinkCopied(true);
      showToast(t.teams.share?.linkCopied || 'Link copied!', 'success');
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (error) {
      showToast(t.common.error || 'Error copying link', 'error');
    }
  };

  const handleCopyQrCode = async () => {
    if (!qrCodeDataUrl) return;
    try {
      const response = await fetch(qrCodeDataUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setQrCodeCopied(true);
      showToast(t.teams.share?.qrCodeCopied || 'QR code copied!', 'success');
      setTimeout(() => setQrCodeCopied(false), 2000);
    } catch (error) {
      // Fallback: download instead
      const link = document.createElement('a');
      link.href = qrCodeDataUrl;
      link.download = 'team_qrcode.png';
      link.click();
      showToast(t.teams.share?.qrCodeCopied || 'QR code downloaded!', 'success');
    }
  };

  const handleShareSocial = (platform: 'twitter' | 'facebook' | 'reddit' | 'discord') => {
    const shareText = (t.teams.share?.shareMessage || 'Check out {name} on LorcaHub!').replace('{name}', team?.name || '');
    let shareUrl = '';

    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(teamUrl)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(teamUrl)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        break;
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${encodeURIComponent(teamUrl)}&title=${encodeURIComponent(shareText)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        break;
      case 'discord':
        handleCopyLink();
        showToast(t.teams.share?.discordCopyMessage || 'Link copied! Paste it in Discord.', 'success');
        return;
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: team?.name || 'LorcaHub Team',
        text: (t.teams.share?.shareMessage || 'Check out {name} on LorcaHub!').replace('{name}', team?.name || ''),
        url: teamUrl,
      });
    } catch (error) {
      // User cancelled or error
    }
  };

  const handlePreviewGenerated = (url: string, blob: Blob) => {
    setPreviewImageUrl(url);
    setPreviewBlob(blob);
  };

  const handleDownloadImage = () => {
    if (previewBlob && team) {
      downloadTeamImage(previewBlob, team.name);
    }
  };

  const handleCopyImage = async () => {
    if (previewBlob) {
      const success = await copyTeamImageToClipboard(previewBlob);
      if (success) {
        setImageCopied(true);
        showToast(t.teams.share?.imageCopied || 'Image copied!', 'success');
        setTimeout(() => setImageCopied(false), 2000);
      } else {
        showToast(t.common.error || 'Error copying image', 'error');
      }
    }
  };

  const handleRemoveMember = (member: TeamMember) => {
    const username = member.user.username || member.user.discordUsername || 'Unknown';
    setConfirmDialog({
      isOpen: true,
      title: t.teams.confirmRemoveMember.replace('{username}', username),
      message: '',
      variant: 'danger',
      confirmLabel: t.teams.remove || 'Retirer',
      onConfirm: () => {
        removeMemberMutation.mutate(member.id);
        setConfirmDialog({ ...confirmDialog, isOpen: false });
      },
    });
  };

  const copyInviteToClipboard = () => {
    navigator.clipboard.writeText(inviteCode);
    showToast(t.teams.inviteCopied, 'success');
    setShowInviteModal(false);
  };

  const handleOpenInviteModal = async () => {
    setIsLoadingInvite(true);
    try {
      // Try to get existing invite
      const existingInvite = await teamService.getTeamInvite(id!);

      if (existingInvite) {
        // Use existing invite
        const inviteUrl = `${window.location.origin}/teams/invite/${existingInvite.code}`;
        setInviteCode(inviteUrl);
        setCurrentInvite(existingInvite);
        // Set expiration date for input (YYYY-MM-DD format)
        setInviteExpiresAt(existingInvite.expiresAt ? new Date(existingInvite.expiresAt).toISOString().split('T')[0] : '');
      } else {
        // Create new invite (with null = no expiration by default now)
        const newInvite = await teamService.createInvite(id!, null);
        const inviteUrl = `${window.location.origin}/teams/invite/${newInvite.code}`;
        setInviteCode(inviteUrl);
        setCurrentInvite(newInvite);
        setInviteExpiresAt('');
      }

      setShowInviteModal(true);
    } catch (error: any) {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    } finally {
      setIsLoadingInvite(false);
    }
  };

  const handleRegenerateInvite = async () => {
    try {
      // Regenerate with no expiration by default
      const newInvite = await teamService.createInvite(id!, null);
      const inviteUrl = `${window.location.origin}/teams/invite/${newInvite.code}`;
      setInviteCode(inviteUrl);
      setCurrentInvite(newInvite);
      setInviteExpiresAt('');
      showToast(t.teams.inviteRegenerated, 'success');
    } catch (error: any) {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    }
  };

  const handleUpdateInviteExpiration = async () => {
    setIsUpdatingInvite(true);
    try {
      const expiresAt = inviteExpiresAt ? new Date(inviteExpiresAt + 'T23:59:59') : null;
      const updatedInvite = await teamService.updateInvite(id!, expiresAt);
      setCurrentInvite(updatedInvite);
      showToast(t.teams?.inviteUpdated || 'Expiration date updated', 'success');
    } catch (error: any) {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    } finally {
      setIsUpdatingInvite(false);
    }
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

  const getDisplayUsername = (user: Team['creator']) => {
    return user.username || user.discordUsername || 'Unknown';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col page-bg">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="min-h-screen flex flex-col page-bg">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center max-w-md">
            <p className="text-xl text-red-400 mb-4">{t.teams.teamNotFound}</p>
            <button
              onClick={() => navigate('/teams')}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
            >
              {t.teams.viewAll}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <SEO title={`${team.name} - ${t.teams.title}`} description={team.description || ''} path={`/teams/${id}`} />
      <div className="min-h-screen flex flex-col page-bg">
        <Header />

        <main className="flex-1 container mx-auto py-8">
          {/* Back to teams link */}
          <Link
            to="/teams"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition mb-6"
          >
            <ArrowLeft size={20} />
            <span>{t.teams.backToTeams}</span>
          </Link>

          {/* Team Header */}
          <div className="p-2 md:p-6 mb-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
              <div className="flex items-start gap-4">
                {/* Team Logo with badge below on mobile */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-gray-600">
                    {team.logoUrl ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.logoUrl}`}
                        alt={`${team.name} logo`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl font-bold text-gray-400">
                        {team.tag}
                      </span>
                    )}
                  </div>
                  {/* Recruiting badge - mobile only */}
                  {team.isRecruiting && (
                    <span className="md:hidden px-3 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-full shadow-lg">
                      {t.teams.recruiting}
                    </span>
                  )}
                </div>

                {/* Team Info */}
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold golden-spotlight-text">
                      {getTeamTag(team)} {team.name}
                    </h1>
                  </div>
                  {/* Recruiting badge - desktop only */}
                  {team.isRecruiting && (
                    <span className="hidden md:inline-block px-3 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-full shadow-lg">
                      {t.teams.recruiting}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 flex-wrap">
                {/* Edit button - MODERATOR+ */}
                {canEditTeamInfo && (
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams.editTeam}
                  </button>
                )}
                {/* Questions button - RECRUITER+ */}
                {canManageApplications && (
                  <button
                    onClick={() => setShowQuestionsModal(true)}
                    className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams?.manageQuestions || 'Questions'}
                  </button>
                )}
                {/* Invite button - RECRUITER+ */}
                {canManageInvites && (
                  <button
                    onClick={handleOpenInviteModal}
                    disabled={isLoadingInvite}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50"
                  >
                    {isLoadingInvite ? t.auth.loading : t.teams.generateInvite}
                  </button>
                )}
                {/* Delete button - CREATOR only */}
                {isCreator && (
                  <button
                    onClick={handleDeleteTeam}
                    className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams.deleteTeam}
                  </button>
                )}
                {/* Share button - visible by all */}
                <button
                  onClick={() => setShowShareModal(true)}
                  className="p-2 bg-gray-700/70 hover:bg-gray-600 text-white rounded-lg transition flex items-center justify-center"
                  title={t.teams.share?.title || 'Share'}
                >
                  <Share2 size={18} />
                </button>
                {/* Apply button - for non-members when team is recruiting and user has no team */}
                {user && !isMember && !hasAnyTeam && team.isRecruiting && !hasApplied ? (
                  <button
                    onClick={() => setShowApplicationModal(true)}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams.applyToTeam}
                  </button>
                ) : !isMember && !hasAnyTeam && hasApplied ? (
                  <button
                    onClick={() => {
                      setApplicationMessage(userApplication?.message || '');
                      // Pre-fill answers from existing application
                      if (userApplication?.answers) {
                        const answersMap: Record<string, string> = {};
                        userApplication.answers.forEach((answer) => {
                          answersMap[answer.questionId] = answer.answer;
                        });
                        setApplicationAnswers(answersMap);
                      }
                      setShowApplicationModal(true);
                    }}
                    className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-sm font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.teams.editMyApplication}
                  </button>
                ) : null}
              </div>
            </div>

            {/* Description */}
            {team.description && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-2">{t.teams.description}</h3>
                <div
                  className="text-white prose prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(team.description) }}
                />
              </div>
            )}

            {/* Report button - shown when not creator */}
            {!isCreator && (
              <div className="mb-4">
                <ReportButton
                  resourceType="TEAM"
                  resourceId={team.id}
                  resourceName={team.name}
                />
              </div>
            )}

            {/* Location and Leave button */}
            <div className="flex items-center justify-between">
              {team.location ? (
                <div className="flex items-center gap-2 text-gray-300">
                  {team.countryCode ? (
                    getCountryFlag(team.countryCode)
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              ) : <div />}

              {/* Leave team button - bottom right, discreet */}
              {isMember && !isCreator && (
                <button
                  onClick={handleLeaveTeam}
                  className="text-sm text-gray-500 hover:text-red-400 transition-colors"
                >
                  {t.teams.leaveTeam}
                </button>
              )}
            </div>
          </div>

          {/* Pending Applications (RECRUITER+) */}
          {canManageApplications && applications && applications.length > 0 && (
            <div className="p-2 md:p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold" style={{ color: '#FBBF24' }}>
                  {t.teams.pendingApplications} ({applications.length})
                </h2>
                <span className="px-3 py-1 bg-green-900/30 text-green-300 text-xs font-medium rounded-full border border-green-500/30 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {t.teams.recruiter}+
                </span>
              </div>
              <div className="space-y-3">
                {applications.map((app) => (
                  <div key={app.id} className="p-4 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        {app.user.avatar ? (
                          <img
                            src={app.user.avatar}
                            alt={getDisplayUsername(app.user)}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                            <span className="text-white font-bold text-lg">
                              {getDisplayUsername(app.user).charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <Link
                          to={`/profile/${app.user.id}`}
                          className="text-white font-semibold hover:text-purple-400 transition-colors"
                        >
                          {getDisplayUsername(app.user)}
                        </Link>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => acceptApplicationMutation.mutate(app.id)}
                          className="px-3 py-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white text-sm rounded transition-all transform hover:scale-105 shadow-md"
                        >
                          {t.teams.acceptApplication}
                        </button>
                        <button
                          onClick={() => handleRejectApplication(app.id)}
                          className="px-3 py-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white text-sm rounded transition-all transform hover:scale-105 shadow-md"
                        >
                          {t.teams.rejectApplication}
                        </button>
                      </div>
                    </div>
                    {app.message && <p className="text-gray-300 text-sm mt-2">{app.message}</p>}

                    {/* Show answers if any */}
                    {app.answers && app.answers.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-600 space-y-2">
                        {app.answers.map((answer) => (
                          <div key={answer.id} className="text-sm">
                            <p className="text-gray-400 font-medium">
                              {answer.question?.text}
                              {answer.question?.isRequired && (
                                <span className="text-red-400 ml-1">*</span>
                              )}
                            </p>
                            <p className="text-gray-200">{answer.answer}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Members List */}
          <div className="p-2 md:p-6 mb-6">
            <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-4">
              {t.teams.membersList} ({team.members?.length || 0})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {team.members?.map((member) => {
                const memberCanBeRemoved = canRemoveMembers && currentUserRole && canManageMember(currentUserRole, member.role);
                const memberRoleCanBeManaged = canAssignRoles && currentUserRole && canManageMember(currentUserRole, member.role);

                return (
                <div
                  key={member.id}
                  className="group relative rounded-xl p-4 transition-all hover:scale-105 border border-gray-600 hover:border-purple-500"
                >
                  {/* Role badge */}
                  {member.role === 'CREATOR' && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <span className="p-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-white rounded-full shadow-lg flex items-center justify-center">
                        <Crown size={12} />
                      </span>
                    </div>
                  )}
                  {member.role === 'ADMINISTRATOR' && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <span className="p-1.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-full shadow-lg flex items-center justify-center" title={t.teams.administrator}>
                        <Star size={12} />
                      </span>
                    </div>
                  )}
                  {member.role === 'MODERATOR' && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <span className="p-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full shadow-lg flex items-center justify-center" title={t.teams.moderator}>
                        <Shield size={12} />
                      </span>
                    </div>
                  )}
                  {member.role === 'RECRUITER' && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <span className="p-1.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-full shadow-lg flex items-center justify-center" title={t.teams.recruiter}>
                        <ClipboardList size={12} />
                      </span>
                    </div>
                  )}

                  {/* Action buttons for manageable members */}
                  {(memberCanBeRemoved || memberRoleCanBeManaged) && (
                    <div className={`absolute -top-2 -left-2 z-10 flex gap-1 transition-opacity ${isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                      {/* Role management button */}
                      {memberRoleCanBeManaged && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setMemberToManageRole(member);
                            setShowRoleModal(true);
                          }}
                          className="w-6 h-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg"
                          title={t.teams.manageRoles}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </button>
                      )}
                      {/* Remove button */}
                      {memberCanBeRemoved && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveMember(member);
                          }}
                          className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-lg"
                          title={t.teams.removeMember}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  )}

                  <Link
                    to={`/profile/${member.user.id}`}
                    className="flex flex-col items-center text-center"
                  >
                    {/* Avatar */}
                    {member.user.avatar ? (
                      <img
                        src={member.user.avatar}
                        alt={getDisplayUsername(member.user)}
                        className="w-16 h-16 rounded-full mb-3 ring-2 ring-gray-600 group-hover:ring-purple-500 transition-all"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center mb-3 ring-2 ring-gray-600 group-hover:ring-purple-500 transition-all">
                        <span className="text-white font-bold text-2xl">
                          {getDisplayUsername(member.user).charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}

                    {/* Username */}
                    <span className="text-white font-semibold text-sm truncate w-full group-hover:text-purple-400 transition-colors">
                      {getDisplayUsername(member.user)}
                    </span>
                  </Link>

                  {/* Collection buttons - only if current user is team member and member has public lists */}
                  {isMember && (member.user.isPublicCollection || member.user.isPublicWishlist || member.user.isPublicForTrade) && (
                    <div className="flex gap-1.5 mt-2 justify-center">
                      {member.user.isPublicCollection && (
                        <Link
                          to={`/collection/public/${member.user.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                          title={t.userProfile?.viewPublicCollection || 'Collection'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                        </Link>
                      )}
                      {member.user.isPublicWishlist && (
                        <Link
                          to={`/collection/public/${member.user.id}/wishlist`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 bg-pink-600 hover:bg-pink-700 rounded-lg transition-colors"
                          title={t.userProfile?.viewPublicWishlist || 'Wishlist'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </Link>
                      )}
                      {member.user.isPublicForTrade && (
                        <Link
                          to={`/collection/public/${member.user.id}/trade`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                          title={t.userProfile?.viewPublicForTrade || 'Trade'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                          </svg>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>

          {/* Team Decks (Members Only) */}
          {isMember && (
            <div className="p-2 md:p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold" style={{ color: '#FBBF24' }}>
                  {t.decks.teamDecks}
                </h2>
                <span className="px-3 py-1 bg-blue-900/30 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  {t.teams.membersOnly || 'Membres uniquement'}
                </span>
              </div>

              {/* Team deck folders (managed by MODERATOR+) */}
              {id && (
                <DeckFolderBar
                  scope={{ type: 'team', teamId: id }}
                  selectedFolderId={deckFolderId}
                  onSelect={setDeckFolderId}
                  canManage={canEditTeamInfo}
                />
              )}

              {/* Deck filters - always visible */}
              <div className="flex flex-wrap items-center gap-4 mb-4">
                {/* Search input */}
                <div className="relative flex-1 min-w-[200px]">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder={t.teams?.deckSearchPlaceholder || 'Name, creator...'}
                    value={deckSearchQuery}
                    onChange={(e) => setDeckSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-8 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 text-sm"
                  />
                  {deckSearchQuery && (
                    <button
                      onClick={() => setDeckSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Color filter */}
                <div className="flex items-center gap-1">
                  {allColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        setDeckColorFilter(prev =>
                          prev.includes(color)
                            ? prev.filter(c => c !== color)
                            : [...prev, color]
                        );
                      }}
                      className={`p-1 rounded-lg transition-all ${
                        deckColorFilter.includes(color)
                          ? 'bg-gray-600 ring-2 ring-purple-500'
                          : 'hover:bg-gray-700 opacity-50 hover:opacity-100'
                      }`}
                    >
                      <ColorIcon color={color} size="sm" />
                    </button>
                  ))}
                  {deckColorFilter.length > 0 && (
                    <button
                      onClick={() => setDeckColorFilter([])}
                      className="ml-2 text-xs text-gray-400 hover:text-white transition-colors"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Decks / lists */}
                <DeckKindToggle value={deckKindFilter} onChange={setDeckKindFilter} />

                {/* Total count */}
                {totalDecks > 0 && (
                  <span className="text-sm text-gray-400">
                    {totalDecks} deck{totalDecks > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {isLoadingDecks ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : teamDecks && teamDecks.length > 0 ? (
                <>
                  <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity duration-200 ${isFetchingDecks ? 'opacity-50' : ''}`}>
                    {teamDecks.map((deck) => (
                      <div key={deck.id} className="relative group/deck">
                        <DeckCard
                          deck={deck}
                          showCreator
                          isSelected={isSelected(deck.id)}
                          onToggleSelect={toggleDeckSelection}
                          canSelectMore={canSelectMore()}
                          folderScope={canEditTeamInfo && id ? { type: 'team', teamId: id } : undefined}
                        />
                        {/* Unshare button for MODERATOR+ */}
                        {canEditTeamInfo && (
                          <button
                            onClick={() => unshareDeckMutation.mutate(deck.id)}
                            disabled={unshareDeckMutation.isPending}
                            className="absolute top-2 right-2 p-1.5 bg-gray-800/90 hover:bg-red-600 text-gray-400 hover:text-white rounded-lg opacity-0 group-hover/deck:opacity-100 transition-all z-10"
                            title={t.teams.unshareDeck || 'Unshare from team'}
                          >
                            <EyeOff size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-1 mt-6">
                      {/* First page */}
                      <button
                        onClick={() => setDeckPage(1)}
                        disabled={deckPage === 1}
                        className="p-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title="First page"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                        </svg>
                      </button>
                      {/* Previous */}
                      <button
                        onClick={() => setDeckPage(p => Math.max(1, p - 1))}
                        disabled={deckPage === 1}
                        className="p-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {/* Page numbers */}
                      <div className="flex items-center gap-1 mx-2">
                        {(() => {
                          const pages: (number | 'ellipsis')[] = [];
                          const showPages = 5; // Max pages to show

                          if (totalPages <= showPages + 2) {
                            // Show all pages
                            for (let i = 1; i <= totalPages; i++) pages.push(i);
                          } else {
                            // Always show first page
                            pages.push(1);

                            // Calculate range around current page
                            let start = Math.max(2, deckPage - 1);
                            let end = Math.min(totalPages - 1, deckPage + 1);

                            // Adjust if at edges
                            if (deckPage <= 3) {
                              end = 4;
                            } else if (deckPage >= totalPages - 2) {
                              start = totalPages - 3;
                            }

                            // Add ellipsis before if needed
                            if (start > 2) pages.push('ellipsis');

                            // Add middle pages
                            for (let i = start; i <= end; i++) pages.push(i);

                            // Add ellipsis after if needed
                            if (end < totalPages - 1) pages.push('ellipsis');

                            // Always show last page
                            pages.push(totalPages);
                          }

                          return pages.map((page, idx) =>
                            page === 'ellipsis' ? (
                              <span key={`ellipsis-${idx}`} className="px-2 text-gray-500">...</span>
                            ) : (
                              <button
                                key={page}
                                onClick={() => setDeckPage(page)}
                                className={`min-w-[36px] h-9 rounded-lg font-medium transition-colors ${
                                  page === deckPage
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                              >
                                {page}
                              </button>
                            )
                          );
                        })()}
                      </div>

                      {/* Next */}
                      <button
                        onClick={() => setDeckPage(p => Math.min(totalPages, p + 1))}
                        disabled={deckPage === totalPages}
                        className="p-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      {/* Last page */}
                      <button
                        onClick={() => setDeckPage(totalPages)}
                        disabled={deckPage === totalPages}
                        className="p-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title="Last page"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <p className="text-gray-400">{deckFolderId ? t.decks.folders.emptyFolder : t.decks.noTeamDecks}</p>
                </div>
              )}
            </div>
          )}

        </main>

        <Footer />
      </div>

      {/* Application Modal */}
      {showApplicationModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-gray-800 rounded-xl p-6 max-w-lg w-full border border-gray-700 shadow-2xl my-8">
            <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-4">
              {hasApplied
                ? t.teams.editApplicationTitle.replace('{teamName}', team.name)
                : t.teams.applicationTitle.replace('{teamName}', team.name)
              }
            </h2>

            {/* Custom questions */}
            {teamQuestions.length > 0 && (
              <div className="space-y-4 mb-4">
                {teamQuestions.map((question) => (
                  <div key={question.id}>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      {question.text}
                      {!question.isRequired && (
                        <span className="text-gray-500 ml-1">({t.common.optional})</span>
                      )}
                    </label>
                    <textarea
                      value={applicationAnswers[question.id] || ''}
                      onChange={(e) => setApplicationAnswers(prev => ({
                        ...prev,
                        [question.id]: e.target.value
                      }))}
                      placeholder={t.teams?.answerPlaceholder || 'Your answer...'}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      rows={2}
                      maxLength={1000}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Free message - only shown when no custom questions */}
            {teamQuestions.length === 0 && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  {t.teams?.applicationMessage || 'Message'} <span className="text-gray-500">({t.common.optional})</span>
                </label>
                <textarea
                  value={applicationMessage}
                  onChange={(e) => setApplicationMessage(e.target.value)}
                  placeholder={t.teams.applicationMessagePlaceholder}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows={3}
                />
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowApplicationModal(false);
                  setApplicationMessage('');
                  setApplicationAnswers({});
                }}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                {t.teams.cancel}
              </button>
              <button
                onClick={() => applyMutation.mutate()}
                disabled={applyMutation.isPending || teamQuestions.some(q => q.isRequired && !applicationAnswers[q.id]?.trim())}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg disabled:opacity-50 transition-all transform hover:scale-105 shadow-lg"
              >
                {t.teams.sendApplication}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && currentInvite && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => setShowInviteModal(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-xl w-full border border-gray-700 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-4">
              {t.teams.inviteTitle}
            </h2>

            {/* Description */}
            <div className="mb-4 p-3 bg-blue-900/20 border border-blue-700/30 rounded-lg">
              <p className="text-blue-300 text-sm">
                <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t.teams.inviteDescription}
              </p>
            </div>

            {/* Expiration Date */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.teams?.inviteExpiration || 'Expiration date'}
              </label>
              <div className="flex items-center gap-2">
                <DatePicker
                  selected={inviteExpiresAt ? new Date(inviteExpiresAt) : null}
                  onChange={(date: Date | null) => setInviteExpiresAt(date ? date.toISOString().split('T')[0] : '')}
                  dateFormat={language === 'en' ? 'MM/dd/yyyy' : 'dd/MM/yyyy'}
                  locale={language}
                  minDate={new Date()}
                  isClearable
                  placeholderText={t.teams?.noExpiration || 'No expiration (valid forever)'}
                  className="flex-1 w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  calendarClassName="dark-datepicker"
                  wrapperClassName="flex-1"
                />
                <button
                  onClick={handleUpdateInviteExpiration}
                  disabled={isUpdatingInvite}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isUpdatingInvite ? '...' : t.teams?.save || 'Save'}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {inviteExpiresAt ? (
                  (() => {
                    const expirationDate = new Date(inviteExpiresAt + 'T23:59:59');
                    const isExpired = expirationDate < new Date();
                    return isExpired ? (
                      <span className="text-red-400">{t.teams?.expired || 'Expired'}</span>
                    ) : (
                      <span>
                        {t.teams?.inviteExpiresAt?.replace('{date}', format(expirationDate, 'PP', { locale: getDateFnsLocale() })) ||
                         `Valid until ${format(expirationDate, 'PP', { locale: getDateFnsLocale() })}`}
                      </span>
                    );
                  })()
                ) : (
                  t.teams?.noExpiration || 'No expiration (valid forever)'
                )}
              </p>
            </div>

            {/* Invite Link */}
            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={inviteCode}
                readOnly
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 font-mono text-sm"
              />
              <button
                onClick={copyInviteToClipboard}
                className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-1"
                title={t.teams.copyInvite}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>

            {/* Regenerate Warning */}
            <div className="mb-4 p-3 bg-yellow-900/20 border border-yellow-700/30 rounded-lg">
              <p className="text-yellow-300 text-sm">
                {t.teams.inviteRegenerateWarning}
              </p>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                {t.teams.close}
              </button>
              <button
                onClick={handleRegenerateInvite}
                className="px-4 py-2 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
              >
                {t.teams.regenerateInvite}
              </button>
              <button
                onClick={copyInviteToClipboard}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
              >
                {t.teams.copyInvite}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {showEditModal && team && (
        <EditTeamModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          team={team}
        />
      )}

      {/* Delete Team Modal */}
      {showDeleteModal && team && (
        <DeleteTeamModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={confirmDeleteTeam}
          team={team}
        />
      )}

      {/* Reject Application Modal */}
      {showRejectModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => setShowRejectModal(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-orange-600 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setShowRejectModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-orange-500 mb-4 pr-8">
              {t.teams.confirmRejectApplication}
            </h2>

            <div className="mb-6">
              <p className="text-gray-300 mb-3">
                {t.teams.rejectApplicationWarning}
              </p>
              <div className="p-3 bg-orange-900/20 border border-orange-700/30 rounded-lg">
                <p className="text-orange-300 text-sm">
                  ⏰ {t.teams.rejectApplicationCooldown}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
              >
                {t.teams.cancel}
              </button>
              <button
                onClick={confirmRejectApplication}
                disabled={rejectApplicationMutation.isPending}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {rejectApplicationMutation.isPending ? '...' : t.teams.confirmReject}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Management Modal */}
      {showRoleModal && memberToManageRole && team && currentUserRole && (
        <RoleManagementModal
          isOpen={showRoleModal}
          onClose={() => {
            setShowRoleModal(false);
            setMemberToManageRole(null);
          }}
          teamId={team.id}
          member={memberToManageRole}
          currentUserRole={currentUserRole}
          isCreator={!!isCreator}
        />
      )}

      {/* Application Questions Manager Modal */}
      {showQuestionsModal && team && (
        <ApplicationQuestionsManager
          isOpen={showQuestionsModal}
          onClose={() => setShowQuestionsModal(false)}
          teamId={team.id}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
        variant={confirmDialog.variant}
        confirmLabel={confirmDialog.confirmLabel}
        cancelLabel={t.common.cancel}
      />

      {/* Share Modal */}
      {showShareModal && team && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setShowShareModal(false)}
        >
          <div
            className="bg-gray-800 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">
                {t.teams.share?.title || 'Share Team'}
              </h2>
              <button
                onClick={() => setShowShareModal(false)}
                className="p-2 hover:bg-gray-700 rounded-lg transition"
              >
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 lg:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left column - Image preview */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 mb-3">
                    {t.teams.share?.imageLabel || 'Team Image'}
                  </h3>
                  <div className="bg-gray-900 rounded-lg p-4 min-h-[400px] flex items-center justify-center">
                    {previewImageUrl ? (
                      <img
                        src={previewImageUrl}
                        alt="Team preview"
                        className="max-w-full h-auto rounded-lg"
                      />
                    ) : (
                      <div className="text-gray-500 flex flex-col items-center gap-2">
                        <LoadingSpinner />
                        <span>{t.teams.share?.generatingImage || 'Generating...'}</span>
                      </div>
                    )}
                  </div>
                  {previewImageUrl && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={handleDownloadImage}
                        className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        <Download size={18} />
                        {t.teams.share?.downloadImage || 'Download'}
                      </button>
                      <button
                        onClick={handleCopyImage}
                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        {imageCopied ? <Check size={18} /> : <Copy size={18} />}
                        {imageCopied ? (t.teams.share?.copied || 'Copied') : (t.teams.share?.copyImage || 'Copy')}
                      </button>
                    </div>
                  )}
                </div>

                {/* Right column - Sharing options */}
                <div className="space-y-6">
                  {/* Link */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-400 mb-2">
                      {t.teams.share?.linkLabel || 'Team Link'}
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={teamUrl}
                        className="flex-1 px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-300 text-sm"
                      />
                      <button
                        onClick={handleCopyLink}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                      >
                        {linkCopied ? <Check size={18} /> : <Copy size={18} />}
                        {linkCopied ? (t.teams.share?.copied || 'Copied') : (t.teams.share?.copyButton || 'Copy')}
                      </button>
                    </div>
                  </div>

                  {/* QR Code */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-400 mb-2">
                      {t.teams.share?.qrCodeLabel || 'QR Code'}
                    </h3>
                    <div className="flex items-start gap-4">
                      {qrCodeDataUrl && (
                        <button
                          onClick={() => setShowQrCodeFullscreen(true)}
                          className="bg-gray-900 p-2 rounded-lg hover:bg-gray-700 transition cursor-pointer"
                          title={t.teams.share?.qrCodeEnlarge || 'Click to enlarge'}
                        >
                          <img
                            src={qrCodeDataUrl}
                            alt="QR Code"
                            className="w-24 h-24"
                          />
                        </button>
                      )}
                      <div className="flex-1">
                        <p className="text-gray-400 text-sm mb-3">
                          {t.teams.share?.qrCodeDescription || 'Scan this QR code to access the team page'}
                        </p>
                        <button
                          onClick={handleCopyQrCode}
                          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                        >
                          {qrCodeCopied ? <Check size={18} /> : <Copy size={18} />}
                          {qrCodeCopied ? (t.teams.share?.copied || 'Copied') : (t.teams.share?.copyQrCode || 'Copy QR Code')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Native Share (mobile) */}
                  {canShare && (
                    <button
                      onClick={handleNativeShare}
                      className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                    >
                      <Share2 size={18} />
                      {t.teams.share?.nativeShare || 'Share'}
                    </button>
                  )}

                  {/* Social Media */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-400 mb-3">
                      {t.teams.share?.shareOnSocial || 'Share on Social Media'}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {/* Twitter/X */}
                      <button
                        onClick={() => handleShareSocial('twitter')}
                        className="px-4 py-3 bg-black hover:bg-gray-900 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                        X
                      </button>
                      {/* Facebook */}
                      <button
                        onClick={() => handleShareSocial('facebook')}
                        className="px-4 py-3 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                        style={{ backgroundColor: '#1877F2' }}
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                        Facebook
                      </button>
                      {/* Reddit */}
                      <button
                        onClick={() => handleShareSocial('reddit')}
                        className="px-4 py-3 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                        style={{ backgroundColor: '#FF4500' }}
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
                        </svg>
                        Reddit
                      </button>
                      {/* Discord */}
                      <button
                        onClick={() => handleShareSocial('discord')}
                        className="px-4 py-3 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                        style={{ backgroundColor: '#5865F2' }}
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
                        </svg>
                        Discord
                      </button>
                    </div>
                  </div>

                  {/* Close button */}
                  <button
                    onClick={() => setShowShareModal(false)}
                    className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
                  >
                    {t.teams.share?.close || t.teams.close || 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Team Image Exporter (hidden) */}
          <TeamImageExporter
            team={team}
            language={language}
            onPreviewGenerated={handlePreviewGenerated}
          />
        </div>
      )}

      {/* QR Code Fullscreen Modal */}
      {showQrCodeFullscreen && qrCodeDataUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90"
          onClick={() => setShowQrCodeFullscreen(false)}
        >
          <div className="bg-gray-800 p-6 rounded-xl">
            <img
              src={qrCodeDataUrl}
              alt="QR Code"
              className="w-64 h-64"
            />
          </div>
        </div>
      )}

      {/* Floating compare button */}
      <FloatingCompareButton />
    </>
  );
}

// Wrapper component with DeckCompareProvider
export function TeamDetailPage() {
  return (
    <DeckCompareProvider>
      <TeamDetailPageContent />
    </DeckCompareProvider>
  );
}
