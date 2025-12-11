import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { RichTextEditor } from '../components/common/RichTextEditor';
import { AddressAutocomplete } from '../components/common/AddressAutocomplete';
import { UserAutocomplete } from '../components/common/UserAutocomplete';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTranslation } from '../i18n/LanguageContext';
import { TournamentFormat, TournamentPlayType, TournamentStatus, MatchFormat, TournamentStructure } from '../types/tournament.types';
import { Calendar, MapPin, Users, Trophy, DollarSign, Settings, Image as ImageIcon, Clock, Info, ExternalLink, Ban } from 'lucide-react';
import { convertLocalDateToTimezoneUTC, convertUTCToTimezoneLocal } from '../utils/dateUtils';
import { slugify } from '../utils/slugUtils';
import { useApiError } from '../utils/apiErrors';

export function TournamentEditPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();
  const { translateError } = useApiError();

  // Get current date in YYYY-MM-DD format
  const getMinDate = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().split('T')[0];
  };

  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    startTime: '10:00',
    endDate: '',
    endTime: '18:00',
    playType: TournamentPlayType.PHYSICAL,
    location: '',
    description: '',
    maxPlayers: 16,
    entryFee: 0,
    format: TournamentFormat.CORE,
    proxiesAllowed: false,
    streamUrl: '',
    isPublic: true,
    status: TournamentStatus.DRAFT,
    organizedBy: '',
    timezone: 'Europe/Paris',
    imageUrl: '',
    tournamentOrganizerId: '',
    headJudgeId: '',
    structure: TournamentStructure.SWISS,
    topCutSize: null as number | null,
    topCutMatchFormat: null as MatchFormat | null,
    topCutRoundDurationMinutes: null as number | null,
    thirdPlaceMatch: true,
    numberOfRounds: null as number | null,
    matchFormat: MatchFormat.BO3,
    roundDurationMinutes: null as number | null,
    requireDeckRegistration: true,
    requireApproval: false,
    checkInEnabled: true,
    checkInStartMinutes: 60,
    checkInEndMinutes: 0,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  // Fetch tournament data
  const { data: tournament, isLoading } = useQuery({
    queryKey: ['tournament', id],
    queryFn: () => tournamentService.getTournamentById(id!),
    enabled: !!id,
  });

  // Check permissions
  const canManage = tournament && user && (
    tournament.creatorId === user.id ||
    tournament.tournamentOrganizerId === user.id ||
    user.role === 'ADMIN'
  );

  // Admin can bypass all restrictions
  const isAdmin = user?.role === 'ADMIN';

  // Tournament is started (ongoing or completed) - most fields cannot be changed
  const isStarted = tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED;

  // Redirect if no permission
  useEffect(() => {
    if (tournament && !canManage) {
      showToast(t.tournaments.form.noPermission, 'error');
      navigate(`/tournaments/${id}/${slugify(tournament.name)}`);
    }
  }, [tournament, canManage, navigate, id, showToast, t]);

  // Initialize form data when tournament is loaded
  useEffect(() => {
    if (tournament) {
      const tournamentTimezone = tournament.timezone || 'Europe/Paris';

      // Convert start date and split into date and time
      // Dates come as strings from the API after JSON serialization
      let startDateStr: string;
      if (tournament.startDate instanceof Date) {
        startDateStr = tournament.startDate.toISOString();
      } else if (typeof tournament.startDate === 'string') {
        startDateStr = tournament.startDate;
      } else {
        // Fallback if the date is in an unexpected format
        startDateStr = String(tournament.startDate);
      }
      const startDateTime = convertUTCToTimezoneLocal(startDateStr, tournamentTimezone);
      const [startDate, startTime] = startDateTime.split('T');

      // Convert end date and split into date and time if exists
      let endDate = '';
      let endTime = '18:00';
      if (tournament.endDate) {
        let endDateStr: string;
        if (tournament.endDate instanceof Date) {
          endDateStr = tournament.endDate.toISOString();
        } else if (typeof tournament.endDate === 'string') {
          endDateStr = tournament.endDate;
        } else {
          // Fallback if the date is in an unexpected format
          endDateStr = String(tournament.endDate);
        }
        const endDateTime = convertUTCToTimezoneLocal(endDateStr, tournamentTimezone);
        [endDate, endTime] = endDateTime.split('T');
      }

      setFormData({
        name: tournament.name,
        startDate: startDate,
        startTime: startTime || '10:00',
        endDate: endDate,
        endTime: endTime || '18:00',
        playType: tournament.playType,
        location: tournament.location || '',
        description: tournament.description || '',
        maxPlayers: tournament.maxPlayers,
        entryFee: tournament.entryFee || 0,
        format: tournament.format,
        proxiesAllowed: tournament.proxiesAllowed,
        streamUrl: tournament.streamUrl || '',
        isPublic: tournament.isPublic,
        status: tournament.status,
        organizedBy: tournament.organizedBy || '',
        timezone: tournamentTimezone,
        imageUrl: tournament.imageUrl || '',
        tournamentOrganizerId: tournament.tournamentOrganizerId || '',
        headJudgeId: tournament.headJudgeId || '',
        structure: tournament.structure || TournamentStructure.SWISS,
        topCutSize: tournament.topCutSize || null,
        topCutMatchFormat: tournament.topCutMatchFormat || null,
        topCutRoundDurationMinutes: tournament.topCutRoundDurationMinutes || null,
        thirdPlaceMatch: tournament.thirdPlaceMatch ?? true,
        numberOfRounds: tournament.numberOfRounds || null,
        matchFormat: tournament.matchFormat || MatchFormat.BO3,
        roundDurationMinutes: tournament.roundDurationMinutes || null,
        requireDeckRegistration: tournament.requireDeckRegistration ?? true,
        requireApproval: tournament.requireApproval ?? false,
        checkInEnabled: tournament.checkInEnabled ?? true,
        checkInStartMinutes: tournament.checkInStartMinutes ?? 60,
        checkInEndMinutes: tournament.checkInEndMinutes ?? 0,
      });
    }
  }, [tournament]);

  const updateMutation = useMutation({
    mutationFn: () => {
      // Combine date and time fields
      const startDateTime = `${formData.startDate}T${formData.startTime}`;
      const endDateTime = formData.endDate ? `${formData.endDate}T${formData.endTime}` : null;

      const { requireDeckRegistration, requireApproval, startTime, endTime, ...restFormData } = formData;
      return tournamentService.updateTournament(id!, {
        ...restFormData,
        startDate: convertLocalDateToTimezoneUTC(startDateTime, formData.timezone),
        endDate: endDateTime ? convertLocalDateToTimezoneUTC(endDateTime, formData.timezone) : null,
        entryFee: formData.entryFee > 0 ? formData.entryFee : undefined,
        streamUrl: formData.streamUrl || null,
        location: formData.location || null,
        description: formData.description || null,
        organizedBy: formData.organizedBy || null,
        timezone: formData.timezone,
        imageUrl: formData.imageUrl || null,
        tournamentOrganizerId: formData.tournamentOrganizerId || undefined,
        headJudgeId: formData.headJudgeId || undefined,
        structure: formData.structure,
        topCutSize: formData.topCutSize || null,
        topCutMatchFormat: formData.topCutMatchFormat || null,
        topCutRoundDurationMinutes: formData.topCutRoundDurationMinutes || null,
        thirdPlaceMatch: formData.thirdPlaceMatch,
        numberOfRounds: formData.numberOfRounds || null,
        matchFormat: formData.matchFormat,
        roundDurationMinutes: formData.roundDurationMinutes || null,
        // Only send requireDeckRegistration and requireApproval if tournament is still in DRAFT status or user is admin
        ...((tournament?.status === 'DRAFT' || isAdmin) && { requireDeckRegistration, requireApproval }),
        checkInEnabled: formData.checkInEnabled,
        checkInStartMinutes: formData.checkInStartMinutes,
        checkInEndMinutes: formData.checkInEndMinutes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.form.updateSuccess, 'success');
      navigate(`/tournaments/${id}/${slugify(formData.name)}/admin`);
    },
    onError: (error: any) => {
      // Extract Zod validation error message if available
      const errorData = error.response?.data;
      let errorMessage = t.tournaments.form.updateError;

      if (errorData?.error === 'INVALID_DATA' && errorData?.details) {
        // Build field errors map
        const errors: Record<string, string> = {};
        errorData.details.forEach((detail: any) => {
          const fieldPath = detail.path?.join('.') || detail.path?.[0];
          if (fieldPath) {
            errors[fieldPath] = detail.message;
          }
        });
        setFieldErrors(errors);

        // Show first error in toast
        const firstError = errorData.details[0];
        if (firstError?.message) {
          errorMessage = firstError.message;
        }
      } else if (errorData?.error) {
        errorMessage = translateError(errorData.error, t.tournaments.form.updateError);
        setFieldErrors({});
      }

      showToast(errorMessage, 'error');
    },
  });

  // Cancel tournament mutation
  const cancelMutation = useMutation({
    mutationFn: () => tournamentService.cancelTournament(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.admin.tournamentCancelled, 'success');
      navigate(`/tournaments/${id}/${slugify(formData.name)}`);
    },
    onError: (error: any) => {
      showToast(translateError(error.response?.data?.error, t.tournaments.admin.cancelError), 'error');
    },
  });

  const handleConfirmCancel = () => {
    setShowCancelDialog(false);
    cancelMutation.mutate();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      showToast(t.tournaments.form.nameValidation, 'error');
      return;
    }

    if (!formData.startDate) {
      showToast(t.tournaments.form.startDateValidation, 'error');
      return;
    }

    // Check if start date is in the past (only for tournaments that haven't started yet, and non-admin users)
    const now = new Date();
    const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
    const isNotStarted = tournament?.status === TournamentStatus.DRAFT || tournament?.status === TournamentStatus.PUBLISHED;
    if (isNotStarted && startDateTime < now && !isAdmin) {
      showToast(t.tournaments.form.startDatePastValidation, 'error');
      return;
    }

    // Check if end date is before start date
    if (formData.endDate) {
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);
      if (endDateTime < startDateTime) {
        showToast(t.tournaments.form.endDateValidation, 'error');
        return;
      }
    }

    if (formData.maxPlayers < 2) {
      showToast(t.tournaments.form.maxPlayersValidation, 'error');
      return;
    }

    updateMutation.mutate();
  };

  // Calculate number of elimination rounds needed
  const getEliminationRounds = (playerCount: number, _hasThirdPlace: boolean): number => {
    if (!playerCount || playerCount < 2) return 0;
    const rounds = Math.ceil(Math.log2(playerCount));
    // Third place match runs in parallel with the final, so it doesn't add duration
    return rounds;
  };

  // Get match format multiplier
  const getMatchFormatMultiplier = (format: string): number => {
    switch (format) {
      case 'BO3': return 1.5;
      case 'BO5': return 2.0;
      case 'BO1':
      default: return 1.0;
    }
  };

  // Calculate estimated duration in minutes
  const calculateEstimatedDuration = (): number | null => {
    const roundDurationValue = formData.roundDurationMinutes || 50; // default 50 min

    if (formData.structure === TournamentStructure.SWISS) {
      const rounds = formData.numberOfRounds || 4; // default 4 rounds
      const multiplier = getMatchFormatMultiplier(formData.matchFormat);
      return rounds * roundDurationValue * multiplier;
    }

    if (formData.structure === TournamentStructure.SINGLE_ELIMINATION) {
      const players = formData.maxPlayers || 8; // default 8 players
      const rounds = getEliminationRounds(players, formData.thirdPlaceMatch || false);
      const multiplier = getMatchFormatMultiplier(formData.matchFormat);
      return rounds * roundDurationValue * multiplier;
    }

    if (formData.structure === TournamentStructure.HYBRID) {
      const swissRounds = formData.numberOfRounds || 4;
      const swissMultiplier = getMatchFormatMultiplier(formData.matchFormat);
      const swissDuration = swissRounds * roundDurationValue * swissMultiplier;

      const topCutPlayers = formData.topCutSize || 8;
      const topCutMultiplier = formData.topCutMatchFormat
        ? getMatchFormatMultiplier(formData.topCutMatchFormat)
        : swissMultiplier;
      const topCutRounds = getEliminationRounds(topCutPlayers, formData.thirdPlaceMatch || false);
      const topCutDuration = topCutRounds * roundDurationValue * topCutMultiplier;

      return swissDuration + topCutDuration;
    }

    return null;
  };

  // Format duration for display
  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);

    if (hours === 0) {
      return `${mins}min`;
    }
    if (mins === 0) {
      return `${hours}h`;
    }
    return `${hours}h ${mins}min`;
  };

  // Calculate estimated duration using useMemo
  const estimatedDuration = useMemo(() => {
    return calculateEstimatedDuration();
  }, [
    formData.structure,
    formData.numberOfRounds,
    formData.roundDurationMinutes,
    formData.matchFormat,
    formData.topCutSize,
    formData.topCutMatchFormat,
    formData.thirdPlaceMatch,
    formData.maxPlayers,
  ]);

  if (!user) {
    navigate('/login');
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
            <p className="text-red-400 text-lg">{t.tournaments.form.notFound}</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <SEO
        title={`Modifier - ${tournament.name}`}
        description="Modifier le tournoi"
        path={`/tournaments/${id}/edit`}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Back Button */}
          <button
            onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/admin`)}
            className="text-gray-400 hover:text-white mb-4 flex items-center gap-2"
          >
            {t.tournaments.form.backToAdmin}
          </button>

          {/* Form */}
          <div>
            <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
              <Trophy className="text-amber-400" size={32} />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600">
                {t.tournaments.form.editTitle}
              </span>
            </h1>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Section 1: Tournament Information (Full Width) */}
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
                  <Trophy size={20} className="text-purple-400" />
                  {t.tournaments.form.generalInfo || 'Tournament Information'}
                </h2>

                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.nameRequired}
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder={t.tournaments.form.namePlaceholder}
                      required
                    />
                  </div>

                  {/* Format & Tournament Structure */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.formatRequired}
                      </label>
                      <div className="flex bg-gray-700 rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, format: TournamentFormat.CORE })}
                          disabled={tournament.status !== TournamentStatus.DRAFT && !isAdmin}
                          className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                            formData.format === TournamentFormat.CORE
                              ? 'bg-purple-600 text-white shadow-lg'
                              : 'text-gray-300 hover:text-white'
                          }`}
                        >
                          CORE
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, format: TournamentFormat.INFINITY })}
                          disabled={tournament.status !== TournamentStatus.DRAFT && !isAdmin}
                          className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                            formData.format === TournamentFormat.INFINITY
                              ? 'bg-purple-600 text-white shadow-lg'
                              : 'text-gray-300 hover:text-white'
                          }`}
                        >
                          INFINITY
                        </button>
                      </div>
                      {tournament.status !== TournamentStatus.DRAFT && !isAdmin && (
                        <p className="text-xs text-amber-400 mt-1">
                          {t.tournaments.form.formatCannotChange}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.structureRequired || 'Tournament Structure *'}
                      </label>
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              structure: TournamentStructure.SWISS,
                              topCutSize: null,
                              topCutMatchFormat: null,
                            });
                          }}
                          disabled={isStarted && !isAdmin}
                          className={`px-4 py-3 rounded-lg font-semibold transition-all border-2 text-left disabled:opacity-50 disabled:cursor-not-allowed ${
                            formData.structure === TournamentStructure.SWISS
                              ? 'bg-purple-600 border-purple-400 text-white shadow-lg'
                              : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              formData.structure === TournamentStructure.SWISS
                                ? 'border-white'
                                : 'border-gray-400'
                            }`}>
                              {formData.structure === TournamentStructure.SWISS && (
                                <div className="w-2 h-2 rounded-full bg-white"></div>
                              )}
                            </div>
                            <span className="text-sm">{t.tournaments.form.structureSwiss || 'Swiss Rounds'}</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              structure: TournamentStructure.SINGLE_ELIMINATION,
                              topCutSize: null,
                              topCutMatchFormat: null,
                            });
                          }}
                          disabled={isStarted && !isAdmin}
                          className={`px-4 py-3 rounded-lg font-semibold transition-all border-2 text-left disabled:opacity-50 disabled:cursor-not-allowed ${
                            formData.structure === TournamentStructure.SINGLE_ELIMINATION
                              ? 'bg-purple-600 border-purple-400 text-white shadow-lg'
                              : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              formData.structure === TournamentStructure.SINGLE_ELIMINATION
                                ? 'border-white'
                                : 'border-gray-400'
                            }`}>
                              {formData.structure === TournamentStructure.SINGLE_ELIMINATION && (
                                <div className="w-2 h-2 rounded-full bg-white"></div>
                              )}
                            </div>
                            <span className="text-sm">{t.tournaments.form.structureSingleElimination || 'Single Elimination'}</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              structure: TournamentStructure.HYBRID,
                              topCutSize: formData.topCutSize,
                              topCutMatchFormat: formData.topCutMatchFormat,
                            });
                          }}
                          disabled={isStarted && !isAdmin}
                          className={`px-4 py-3 rounded-lg font-semibold transition-all border-2 text-left disabled:opacity-50 disabled:cursor-not-allowed ${
                            formData.structure === TournamentStructure.HYBRID
                              ? 'bg-purple-600 border-purple-400 text-white shadow-lg'
                              : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              formData.structure === TournamentStructure.HYBRID
                                ? 'border-white'
                                : 'border-gray-400'
                            }`}>
                              {formData.structure === TournamentStructure.HYBRID && (
                                <div className="w-2 h-2 rounded-full bg-white"></div>
                              )}
                            </div>
                            <span className="text-sm">{t.tournaments.form.structureHybrid || 'Hybrid (Swiss + Top Cut)'}</span>
                          </div>
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        {formData.structure === TournamentStructure.SWISS && (t.tournaments.form.structureSwissHelp || 'Traditional Swiss pairing system')}
                        {formData.structure === TournamentStructure.SINGLE_ELIMINATION && (t.tournaments.form.structureSingleEliminationHelp || 'Direct elimination bracket tournament')}
                        {formData.structure === TournamentStructure.HYBRID && (t.tournaments.form.structureHybridHelp || 'Swiss rounds followed by elimination bracket for top players')}
                      </p>
                      {isStarted && !isAdmin && (
                        <p className="text-xs text-yellow-400 mt-1">{t.tournaments.form.structureCannotChange}</p>
                      )}
                    </div>
                  </div>

                  {/* Conditional Hybrid Fields */}
                  {formData.structure === TournamentStructure.HYBRID && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            {t.tournaments.form.topCutSizeRequired || 'Top Cut Size *'}
                          </label>
                          <select
                            value={formData.topCutSize || ''}
                            onChange={(e) => setFormData({ ...formData, topCutSize: e.target.value ? parseInt(e.target.value) : null })}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            required
                            disabled={isStarted && !isAdmin}
                          >
                            <option value="">{t.tournaments.form.topCutSizePlaceholder || 'Select Top Cut size'}</option>
                            <option value="4">Top 4</option>
                            <option value="8">Top 8</option>
                            <option value="16">Top 16</option>
                            <option value="32">Top 32</option>
                            <option value="64">Top 64</option>
                          </select>
                          <p className="text-xs text-gray-400 mt-1">
                            {t.tournaments.form.topCutSizeHelp || 'Number of top players advancing to elimination bracket (max 50% of max players)'}
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            {t.tournaments.form.topCutMatchFormat} <span className="text-gray-500">({t.common.optional})</span>
                          </label>
                          <select
                            value={formData.topCutMatchFormat || ''}
                            onChange={(e) => setFormData({ ...formData, topCutMatchFormat: e.target.value as MatchFormat | null })}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isStarted && !isAdmin}
                          >
                            <option value="">{t.tournaments.form.topCutMatchFormatPlaceholder || 'Same as Swiss rounds'}</option>
                            <option value={MatchFormat.BO1}>{t.tournaments.form.bestOf1}</option>
                            <option value={MatchFormat.BO3}>{t.tournaments.form.bestOf3}</option>
                            <option value={MatchFormat.BO5}>{t.tournaments.form.bestOf5}</option>
                          </select>
                          <p className="text-xs text-gray-400 mt-1">
                            {t.tournaments.form.topCutMatchFormatHelp || 'Match format for Top Cut elimination rounds (defaults to Swiss format if not set)'}
                          </p>
                        </div>
                      </div>

                      {/* Top Cut Round Duration */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          {t.tournaments.form.topCutRoundDuration || 'Durée des rondes Playoff'} <span className="text-gray-500">({t.common.optional})</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="600"
                          value={formData.topCutRoundDurationMinutes || ''}
                          onChange={(e) => setFormData({ ...formData, topCutRoundDurationMinutes: e.target.value ? parseInt(e.target.value) : null })}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder={formData.roundDurationMinutes?.toString() || '50'}
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.topCutRoundDurationHelp || 'Durée des rondes en minutes pour le Top Cut (par défaut : même que les rondes suisses)'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Third Place Match (for SE and Hybrid) */}
                  {(formData.structure === TournamentStructure.SINGLE_ELIMINATION || formData.structure === TournamentStructure.HYBRID) && (
                    <div className="flex items-start gap-3 animate-in fade-in duration-300">
                      <input
                        type="checkbox"
                        id="thirdPlaceMatch"
                        checked={formData.thirdPlaceMatch}
                        onChange={(e) => setFormData({ ...formData, thirdPlaceMatch: e.target.checked })}
                        className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={(tournament?.status === TournamentStatus.ONGOING || tournament?.status === TournamentStatus.COMPLETED) && !isAdmin}
                      />
                      <div>
                        <label htmlFor="thirdPlaceMatch" className="block text-sm font-medium text-gray-300 cursor-pointer">
                          {t.tournaments.form.thirdPlaceMatch || 'Include Third Place Match'}
                        </label>
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.thirdPlaceMatchHelp || 'Add a match between semifinal losers to determine 3rd place'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        <Calendar className="inline mr-1" size={16} />
                        {t.tournaments.form.startDateRequired}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={formData.startDate}
                          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                          min={isAdmin ? undefined : getMinDate()}
                          className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          required
                          disabled={(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin}
                        />
                        <input
                          type="time"
                          value={formData.startTime}
                          onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                          className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          required
                          disabled={(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin}
                        />
                      </div>
                      {(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin && (
                        <p className="text-xs text-amber-400 mt-1">
                          {t.tournaments.form.startDateCannotChange}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        <Calendar className="inline mr-1" size={16} />
                        {t.tournaments.form.endDate} <span className="text-gray-500">({t.common.optional})</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                          min={isAdmin ? undefined : (formData.startDate || getMinDate())}
                          className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <input
                          type="time"
                          value={formData.endTime}
                          onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                          className="px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Timezone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.timezoneRequired}
                    </label>
                    <select
                      value={formData.timezone}
                      onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    >
                      <option value="Europe/Paris">Europe/Paris (France, Belgique, Espagne)</option>
                      <option value="Europe/London">Europe/London (Royaume-Uni, Portugal)</option>
                      <option value="Europe/Berlin">Europe/Berlin (Allemagne, Italie, Pologne)</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                      <option value="America/Chicago">America/Chicago (CST)</option>
                      <option value="America/Denver">America/Denver (MST)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                      <option value="America/Toronto">America/Toronto (Canada EST)</option>
                      <option value="America/Sao_Paulo">America/Sao_Paulo (Brésil)</option>
                      <option value="Asia/Tokyo">Asia/Tokyo (Japon)</option>
                      <option value="Asia/Shanghai">Asia/Shanghai (Chine)</option>
                      <option value="Australia/Sydney">Australia/Sydney (Australie EST)</option>
                      <option value="Pacific/Auckland">Pacific/Auckland (Nouvelle-Zélande)</option>
                    </select>
                    <p className="text-xs text-gray-400 mt-1">
                      {t.tournaments.form.timezoneWarning}
                    </p>
                  </div>
                </div>
              </div>

              {/* Two-column layout for Sections 2 & 3 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Section 2: Tournament Configuration */}
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                    <Settings size={18} className="text-indigo-400" />
                    {t.tournaments.form.tournamentConfiguration}
                  </h3>

                  <div className="space-y-4">
                    {/* Match Settings */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.matchSettings}</h4>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          {t.tournaments.form.matchFormatRequired}
                        </label>
                        <div className="flex bg-gray-700 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, matchFormat: MatchFormat.BO1 })}
                            disabled={(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin}
                            className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                              formData.matchFormat === MatchFormat.BO1
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'text-gray-300 hover:text-white'
                            }`}
                          >
                            {t.tournaments.form.bestOf1}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, matchFormat: MatchFormat.BO3 })}
                            disabled={(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin}
                            className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                              formData.matchFormat === MatchFormat.BO3
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'text-gray-300 hover:text-white'
                            }`}
                          >
                            {t.tournaments.form.bestOf3}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, matchFormat: MatchFormat.BO5 })}
                            disabled={(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin}
                            className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                              formData.matchFormat === MatchFormat.BO5
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'text-gray-300 hover:text-white'
                            }`}
                          >
                            {t.tournaments.form.bestOf5}
                          </button>
                        </div>
                        {(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && !isAdmin && (
                          <p className="text-xs text-amber-400 mt-1">
                            {t.tournaments.form.matchFormatCannotChange}
                          </p>
                        )}
                      </div>

                      {/* Number of Rounds (only for Swiss and Hybrid) */}
                      {(formData.structure === TournamentStructure.SWISS || formData.structure === TournamentStructure.HYBRID) && (
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            {t.tournaments.form.numberOfRounds} <span className="text-gray-500">({t.common.optional})</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="15"
                            value={formData.numberOfRounds || ''}
                            onChange={(e) => setFormData({ ...formData, numberOfRounds: e.target.value ? parseInt(e.target.value) : null })}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder={t.tournaments.form.numberOfRoundsPlaceholder}
                          />
                          <p className="text-xs text-gray-400 mt-1">
                            {t.tournaments.form.numberOfRoundsHelp}
                          </p>

                          {/* Swiss System Recommendations Table - Collapsible */}
                          <details className="mt-3">
                            <summary className="text-xs text-indigo-400 cursor-pointer hover:text-indigo-300">
                              {t.tournaments.form.swissRecommendations}
                            </summary>
                            <div className="mt-2 bg-gray-900/50 rounded-lg p-3 border border-gray-700">
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="text-gray-400">2-8 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">3 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">9-16 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">4 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">17-32 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">5 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">33-64 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">6 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">65-128 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">7 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">129-226 {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">8 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                                <div className="text-gray-400">227+ {t.tournaments.form.swissTable.players.toLowerCase()}</div>
                                <div className="text-gray-300 font-medium">9 {t.tournaments.form.swissTable.rounds.toLowerCase()}</div>
                              </div>
                            </div>
                          </details>
                        </div>
                      )}

                      {/* Round Duration */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          {t.tournaments.form.roundDuration} <span className="text-gray-500">({t.common.optional})</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="600"
                          value={formData.roundDurationMinutes || ''}
                          onChange={(e) => setFormData({ ...formData, roundDurationMinutes: e.target.value ? parseInt(e.target.value) : null })}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="50"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.roundDurationHelp}
                        </p>
                      </div>

                      {/* Tournament Duration Estimate */}
                      {estimatedDuration && (
                        <div className="bg-indigo-900/20 border border-indigo-700/50 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <Clock className="text-indigo-400 mt-0.5" size={18} />
                            <div className="flex-1">
                              <h5 className="text-sm font-medium text-indigo-300 mb-1">
                                {t.tournaments.form.estimatedDuration}
                              </h5>
                              <p className="text-2xl font-bold text-white mb-2">
                                {formatDuration(estimatedDuration)}
                              </p>
                              <p className="text-xs text-gray-400">
                                {t.tournaments.form.estimatedDurationHelp}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Game Rules */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.gameRules}</h4>

                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.proxiesAllowed}
                          onChange={(e) => setFormData({ ...formData, proxiesAllowed: e.target.checked })}
                          className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                        />
                        <span className="text-gray-300">{t.tournaments.form.proxiesAllowed}</span>
                      </label>

                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id="requireDeckRegistration"
                          checked={formData.requireDeckRegistration}
                          onChange={(e) => setFormData({ ...formData, requireDeckRegistration: e.target.checked })}
                          disabled={tournament?.status !== 'DRAFT' && !isAdmin}
                          className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <div>
                          <label htmlFor="requireDeckRegistration" className="block text-sm font-medium text-gray-300 cursor-pointer">
                            {t.tournaments.form.requireDeck}
                          </label>
                          <p className="text-xs text-gray-400 mt-1">
                            {t.tournaments.form.requireDeckHelp}
                            {tournament?.status !== 'DRAFT' && !isAdmin && (
                              <span className="text-amber-400"> {t.tournaments.form.requireDeckCannotChange}</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Check-in Settings */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.checkInSettings}</h4>

                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id="checkInEnabled"
                          checked={formData.checkInEnabled}
                          onChange={(e) => setFormData({ ...formData, checkInEnabled: e.target.checked })}
                          className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                        />
                        <div>
                          <label htmlFor="checkInEnabled" className="block text-sm font-medium text-gray-300 cursor-pointer">
                            {t.tournaments.form.checkInEnabled}
                          </label>
                          <p className="text-xs text-gray-400 mt-1">
                            {t.tournaments.form.checkInEnabledHelp}
                          </p>
                        </div>
                      </div>

                      {formData.checkInEnabled && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              {t.tournaments.form.checkInStartMinutes} <span className="text-gray-500">({t.common.optional})</span>
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="1440"
                              value={formData.checkInStartMinutes}
                              onChange={(e) => setFormData({ ...formData, checkInStartMinutes: parseInt(e.target.value) || 0 })}
                              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                              {t.tournaments.form.checkInStartMinutesHelp}
                            </p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              {t.tournaments.form.checkInEndMinutes} <span className="text-gray-500">({t.common.optional})</span>
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="1440"
                              value={formData.checkInEndMinutes}
                              onChange={(e) => setFormData({ ...formData, checkInEndMinutes: parseInt(e.target.value) || 0 })}
                              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                              {t.tournaments.form.checkInEndMinutesHelp}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 3: Location & Organization */}
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                    <MapPin size={18} className="text-green-400" />
                    {t.tournaments.form.locationOrganization}
                  </h3>

                  <div className="space-y-4">
                    {/* Location & Type */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.locationTitle}</h4>

                      {/* Play Type */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          {t.tournaments.form.typeRequired}
                        </label>
                        <div className="flex bg-gray-700 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, playType: TournamentPlayType.PHYSICAL })}
                            className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                              formData.playType === TournamentPlayType.PHYSICAL
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'text-gray-300 hover:text-white'
                            }`}
                          >
                            {t.tournaments.form.physical}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, playType: TournamentPlayType.REMOTE })}
                            className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                              formData.playType === TournamentPlayType.REMOTE
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'text-gray-300 hover:text-white'
                            }`}
                          >
                            {t.tournaments.form.remote}
                          </button>
                        </div>
                      </div>

                      {/* Location */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          <MapPin className="inline mr-1" size={16} />
                          {formData.playType === TournamentPlayType.PHYSICAL ? t.tournaments.form.location : t.tournaments.form.discordLink}
                        </label>
                        {formData.playType === TournamentPlayType.PHYSICAL ? (
                          <AddressAutocomplete
                            value={formData.location}
                            onChange={(value) => setFormData({ ...formData, location: value })}
                            placeholder={t.tournaments.form.locationPlaceholder}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            maxLength={500}
                          />
                        ) : (
                          <input
                            type="text"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="https://discord.gg/..."
                          />
                        )}
                      </div>
                    </div>

                    {/* Organization Team */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.organizationTitle}</h4>

                      {/* Organized By */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          {t.tournaments.form.organizedBy} <span className="text-gray-500">({t.common.optional})</span>
                        </label>
                        <input
                          type="text"
                          value={formData.organizedBy}
                          onChange={(e) => setFormData({ ...formData, organizedBy: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder={t.tournaments.form.organizedByPlaceholder}
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.organizedByHelp}
                        </p>
                      </div>

                      {/* Tournament Organizer */}
                      <div>
                        <UserAutocomplete
                          label={<>{t.tournaments.form.organizer} <span className="text-gray-500">({t.common.optional})</span></>}
                          value={formData.tournamentOrganizerId}
                          onChange={(userId) => setFormData({ ...formData, tournamentOrganizerId: userId })}
                          placeholder={t.tournaments.form.organizerPlaceholder}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.organizerHelp}
                        </p>
                      </div>

                      {/* Head Judge */}
                      <div>
                        <UserAutocomplete
                          label={<>{t.tournaments.form.headJudge} <span className="text-gray-500">({t.common.optional})</span></>}
                          value={formData.headJudgeId}
                          onChange={(userId) => setFormData({ ...formData, headJudgeId: userId })}
                          placeholder={t.tournaments.form.organizerPlaceholder}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.headJudgeHelp}
                        </p>
                      </div>

                      {/* Permissions Info */}
                      <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-3 flex items-start gap-3">
                        <Info size={18} className="text-blue-400 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-blue-200">
                          {t.tournaments.form.permissionsInfo || 'Un tableau détaillé des permissions est disponible dans le'}{' '}
                          <Link
                            to="/tournaments/guide#permissions"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-1"
                          >
                            {t.tournaments.form.permissionsGuideLink || 'guide des tournois'}
                            <ExternalLink size={14} />
                          </Link>
                        </p>
                      </div>
                    </div>

                    {/* Player Capacity */}
                    <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700 space-y-4">
                      <h4 className="text-sm font-medium text-gray-300">{t.tournaments.form.playerCapacity}</h4>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          <Users className="inline mr-1" size={16} />
                          {t.tournaments.form.maxPlayersRequired}
                        </label>
                        <input
                          type="number"
                          min="2"
                          max="1000"
                          value={formData.maxPlayers}
                          onChange={(e) => setFormData({ ...formData, maxPlayers: parseInt(e.target.value) })}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          <DollarSign className="inline mr-1" size={16} />
                          {t.tournaments.form.entryFee}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={formData.entryFee}
                          onChange={(e) => setFormData({ ...formData, entryFee: parseFloat(e.target.value) })}
                          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          {t.tournaments.form.entryFeeHelp}
                        </p>
                      </div>
                    </div>

                    {/* Require Approval Checkbox */}
                    <div className="flex items-start gap-3 mt-4">
                      <input
                        type="checkbox"
                        id="requireApproval"
                        checked={formData.requireApproval}
                        onChange={(e) => setFormData({ ...formData, requireApproval: e.target.checked })}
                        disabled={tournament?.status !== 'DRAFT' && !isAdmin}
                        className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <label htmlFor="requireApproval" className="text-sm text-gray-300">
                        <span className="font-medium">{(t.tournaments.form as any).requireApproval || 'Approbation requise'}</span>
                        <p className="text-xs text-gray-400 mt-1">
                          {(t.tournaments.form as any).requireApprovalHelp || 'Si activé, les inscriptions des joueurs devront être approuvées manuellement'}
                          {tournament?.status !== 'DRAFT' && !isAdmin && (
                            <span className="text-amber-400"> {(t.tournaments.form as any).requireApprovalCannotChange || 'Ce paramètre ne peut plus être modifié une fois le tournoi publié.'}</span>
                          )}
                        </p>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Presentation & Visibility (Full Width - Collapsible) */}
              <details open className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <summary className="text-lg font-semibold text-white flex items-center gap-2 cursor-pointer mb-4">
                  <ImageIcon size={18} className="text-pink-400" />
                  Présentation (Optionnel)
                </summary>

                <div className="space-y-4">
                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.description}
                    </label>
                    <RichTextEditor
                      content={formData.description}
                      onChange={(html) => setFormData({ ...formData, description: html })}
                      maxLength={5000}
                    />
                  </div>

                  {/* Image URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.imageUrl} <span className="text-gray-500">({t.common.optional})</span>
                    </label>
                    <input
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => {
                        setFormData({ ...formData, imageUrl: e.target.value });
                        if (fieldErrors.imageUrl) {
                          setFieldErrors({ ...fieldErrors, imageUrl: '' });
                        }
                      }}
                      className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border focus:outline-none focus:ring-2 ${
                        fieldErrors.imageUrl
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-gray-600 focus:ring-purple-500'
                      }`}
                      placeholder="https://i.imgur.com/example.jpg"
                    />
                    {fieldErrors.imageUrl && (
                      <p className="text-xs text-red-400 mt-1">
                        {fieldErrors.imageUrl}
                      </p>
                    )}

                    {/* Allowed services - Nested details */}
                    <details className="mt-2">
                      <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-300">
                        {t.tournaments.form.allowedServices}
                      </summary>
                      <div className="mt-1 text-xs text-gray-400 pl-4">
                        <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Imgur</a>,{' '}
                        <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Discord</a>,{' '}
                        <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Unsplash</a>,{' '}
                        <a href="https://cloudinary.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Cloudinary</a>,{' '}
                        <a href="https://imagekit.io" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">ImageKit</a>,{' '}
                        <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">GitHub</a>
                      </div>
                    </details>

                    <p className="text-xs text-gray-500 mt-1">
                      {t.tournaments.form.imageHelp}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {t.tournaments.form.imageSizeInfo}
                    </p>
                  </div>

                  {/* Stream URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.streamUrl} <span className="text-gray-500">({t.common.optional})</span>
                    </label>
                    <input
                      type="url"
                      value={formData.streamUrl}
                      onChange={(e) => setFormData({ ...formData, streamUrl: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="https://twitch.tv/..."
                    />
                  </div>

                  {/* Public Tournament */}
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isPublic}
                      onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                      className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <span className="text-gray-300">{t.tournaments.form.isPublic}</span>
                  </label>
                </div>
              </details>

              {/* Submit Buttons */}
              <div className="flex gap-4 justify-end">
                <button
                  type="button"
                  onClick={() => navigate(`/tournaments/${id}/${slugify(tournament.name)}/admin`)}
                  className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
                >
                  {t.tournaments.form.cancel}
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateMutation.isPending ? t.tournaments.form.saving : t.tournaments.form.save}
                </button>
              </div>

              {/* Cancel Tournament - Danger Zone */}
              {tournament.status !== TournamentStatus.COMPLETED &&
               tournament.status !== TournamentStatus.CANCELLED &&
               (tournament.status !== TournamentStatus.ONGOING || isAdmin) && (
                <div className="mt-12 pt-8 border-t border-red-900/30">
                  <h3 className="text-lg font-semibold text-red-400 mb-4">{t.tournaments.form.dangerZone}</h3>
                  <div className="bg-red-900/20 border border-red-800 rounded-lg p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <p className="text-white font-medium">{t.tournaments.admin.cancelDialog.title}</p>
                        <p className="text-sm text-gray-400">{t.tournaments.form.cancelTournamentWarning}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCancelDialog(true)}
                        disabled={cancelMutation.isPending}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
                      >
                        <Ban size={18} />
                        {t.tournaments.admin.cancel}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </main>

        <Footer />
      </div>

      {/* Cancel Tournament Dialog */}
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
    </>
  );
}
