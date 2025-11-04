import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { RichTextEditor } from '../components/common/RichTextEditor';
import { AddressAutocomplete } from '../components/common/AddressAutocomplete';
import { UserAutocomplete } from '../components/common/UserAutocomplete';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTranslation } from '../i18n/LanguageContext';
import { TournamentFormat, TournamentPlayType, TournamentStatus, MatchFormat, TournamentStructure } from '../types/tournament.types';
import { Calendar, MapPin, Users, Trophy, DollarSign } from 'lucide-react';
import { convertLocalDateToTimezoneUTC, convertUTCToTimezoneLocal } from '../utils/dateUtils';

export function TournamentEditPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();

  // Get current date/time in datetime-local format (YYYY-MM-DDTHH:MM)
  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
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
    thirdPlaceMatch: true,
    numberOfRounds: null as number | null,
    matchFormat: MatchFormat.BO3,
    roundDurationMinutes: null as number | null,
    requireDeckRegistration: true,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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

  // Redirect if no permission
  useEffect(() => {
    if (tournament && !canManage) {
      showToast(t.tournaments.form.noPermission, 'error');
      navigate(`/tournaments/${id}`);
    }
  }, [tournament, canManage, navigate, id, showToast, t]);

  // Initialize form data when tournament is loaded
  useEffect(() => {
    if (tournament) {
      const tournamentTimezone = tournament.timezone || 'Europe/Paris';

      setFormData({
        name: tournament.name,
        startDate: convertUTCToTimezoneLocal(
          typeof tournament.startDate === 'string' ? tournament.startDate : tournament.startDate.toISOString(),
          tournamentTimezone
        ),
        endDate: tournament.endDate
          ? convertUTCToTimezoneLocal(
              typeof tournament.endDate === 'string' ? tournament.endDate : tournament.endDate.toISOString(),
              tournamentTimezone
            )
          : '',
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
        thirdPlaceMatch: tournament.thirdPlaceMatch ?? true,
        numberOfRounds: tournament.numberOfRounds || null,
        matchFormat: tournament.matchFormat || MatchFormat.BO3,
        roundDurationMinutes: tournament.roundDurationMinutes || null,
        requireDeckRegistration: tournament.requireDeckRegistration ?? true,
      });
    }
  }, [tournament]);

  const updateMutation = useMutation({
    mutationFn: () => {
      const { requireDeckRegistration, ...restFormData } = formData;
      return tournamentService.updateTournament(id!, {
        ...restFormData,
        startDate: convertLocalDateToTimezoneUTC(formData.startDate, formData.timezone),
        endDate: formData.endDate ? convertLocalDateToTimezoneUTC(formData.endDate, formData.timezone) : null,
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
        thirdPlaceMatch: formData.thirdPlaceMatch,
        numberOfRounds: formData.numberOfRounds || null,
        matchFormat: formData.matchFormat,
        roundDurationMinutes: formData.roundDurationMinutes || null,
        // Only send requireDeckRegistration if tournament is still in DRAFT status
        ...(tournament?.status === 'DRAFT' && { requireDeckRegistration }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      showToast(t.tournaments.form.updateSuccess, 'success');
      navigate(`/tournaments/${id}/admin`);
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
        errorMessage = errorData.error;
        setFieldErrors({});
      }

      showToast(errorMessage, 'error');
    },
  });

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

    // Check if start date is in the past
    const now = new Date();
    const startDate = new Date(formData.startDate);
    if (startDate < now) {
      showToast(t.tournaments.form.startDatePastValidation, 'error');
      return;
    }

    // Check if end date is before start date
    if (formData.endDate) {
      const endDate = new Date(formData.endDate);
      if (endDate < startDate) {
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
            onClick={() => navigate(`/tournaments/${id}/admin`)}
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

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Two-column layout on large screens */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Basic Info Card */}
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.form.generalInfo}</h2>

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

                  {/* Format, Play Type & Match Format */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.formatRequired}
                      </label>
                      <select
                        value={formData.format}
                        onChange={(e) => setFormData({ ...formData, format: e.target.value as TournamentFormat })}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={tournament.status !== TournamentStatus.DRAFT}
                      >
                        <option value={TournamentFormat.CORE}>CORE</option>
                        <option value={TournamentFormat.INFINITY}>INFINITY</option>
                      </select>
                      {tournament.status !== TournamentStatus.DRAFT && (
                        <p className="text-xs text-amber-400 mt-1">
                          {t.tournaments.form.formatCannotChange}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.typeRequired}
                      </label>
                      <select
                        value={formData.playType}
                        onChange={(e) => setFormData({ ...formData, playType: e.target.value as TournamentPlayType })}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value={TournamentPlayType.PHYSICAL}>{t.tournaments.form.physical}</option>
                        <option value={TournamentPlayType.REMOTE}>{t.tournaments.form.remote}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.matchFormatRequired}
                      </label>
                      <select
                        value={formData.matchFormat}
                        onChange={(e) => setFormData({ ...formData, matchFormat: e.target.value as MatchFormat })}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED}
                      >
                        <option value={MatchFormat.BO1}>{t.tournaments.form.bestOf1}</option>
                        <option value={MatchFormat.BO3}>{t.tournaments.form.bestOf3}</option>
                        <option value={MatchFormat.BO5}>{t.tournaments.form.bestOf5}</option>
                      </select>
                      {(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
                        <p className="text-xs text-amber-400 mt-1">
                          {t.tournaments.form.matchFormatCannotChange}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        <Calendar className="inline mr-1" size={16} />
                        {t.tournaments.form.startDateRequired}
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        min={getMinDateTime()}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                        disabled={tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED}
                      />
                      {(tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) && (
                        <p className="text-xs text-amber-400 mt-1">
                          {t.tournaments.form.startDateCannotChange}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        <Calendar className="inline mr-1" size={16} />
                        {t.tournaments.form.endDateOptional}
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        min={formData.startDate || getMinDateTime()}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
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

                  {/* Organized By */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.organizedByOptional}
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
                      label={t.tournaments.form.organizerOptional}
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
                      label={t.tournaments.form.headJudgeOptional}
                      value={formData.headJudgeId}
                      onChange={(userId) => setFormData({ ...formData, headJudgeId: userId })}
                      placeholder={t.tournaments.form.organizerPlaceholder}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      {t.tournaments.form.headJudgeHelp}
                    </p>
                  </div>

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
                </div>
              </div>

              {/* Tournament Settings Card */}
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4">{t.tournaments.form.settings}</h2>

                <div className="space-y-4">
                  {/* Max Players & Entry Fee */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                  {/* Tournament Structure */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.structureRequired || 'Tournament Structure *'}
                    </label>
                    <select
                      value={formData.structure}
                      onChange={(e) => {
                        const newStructure = e.target.value as TournamentStructure;
                        setFormData({
                          ...formData,
                          structure: newStructure,
                          // Reset top cut fields if switching away from Hybrid
                          topCutSize: newStructure === TournamentStructure.HYBRID ? formData.topCutSize : null,
                          topCutMatchFormat: newStructure === TournamentStructure.HYBRID ? formData.topCutMatchFormat : null,
                        });
                      }}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                      disabled={tournament?.status !== 'DRAFT'}
                    >
                      <option value={TournamentStructure.SWISS}>{t.tournaments.form.structureSwiss || 'Swiss Rounds'}</option>
                      <option value={TournamentStructure.SINGLE_ELIMINATION}>{t.tournaments.form.structureSingleElimination || 'Single Elimination'}</option>
                      <option value={TournamentStructure.HYBRID}>{t.tournaments.form.structureHybrid || 'Hybrid (Swiss + Top Cut)'}</option>
                    </select>
                    <p className="text-xs text-gray-400 mt-1">
                      {formData.structure === TournamentStructure.SWISS && (t.tournaments.form.structureSwissHelp || 'Traditional Swiss pairing system')}
                      {formData.structure === TournamentStructure.SINGLE_ELIMINATION && (t.tournaments.form.structureSingleEliminationHelp || 'Direct elimination bracket tournament')}
                      {formData.structure === TournamentStructure.HYBRID && (t.tournaments.form.structureHybridHelp || 'Swiss rounds followed by elimination bracket for top players')}
                    </p>
                    {tournament?.status !== 'DRAFT' && (
                      <p className="text-xs text-yellow-400 mt-1">Cannot change structure after tournament is published</p>
                    )}
                  </div>

                  {/* Top Cut Size (only for Hybrid) */}
                  {formData.structure === TournamentStructure.HYBRID && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.topCutSizeRequired || 'Top Cut Size *'}
                      </label>
                      <select
                        value={formData.topCutSize || ''}
                        onChange={(e) => setFormData({ ...formData, topCutSize: e.target.value ? parseInt(e.target.value) : null })}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                        disabled={tournament?.status !== 'DRAFT'}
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
                  )}

                  {/* Top Cut Match Format (only for Hybrid) */}
                  {formData.structure === TournamentStructure.HYBRID && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.tournaments.form.topCutMatchFormatOptional || 'Top Cut Match Format'}
                      </label>
                      <select
                        value={formData.topCutMatchFormat || ''}
                        onChange={(e) => setFormData({ ...formData, topCutMatchFormat: e.target.value as MatchFormat | null })}
                        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        disabled={tournament?.status !== 'DRAFT'}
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
                  )}

                  {/* Third Place Match (for Single Elimination and Hybrid) */}
                  {(formData.structure === TournamentStructure.SINGLE_ELIMINATION || formData.structure === TournamentStructure.HYBRID) && (
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id="thirdPlaceMatch"
                        checked={formData.thirdPlaceMatch}
                        onChange={(e) => setFormData({ ...formData, thirdPlaceMatch: e.target.checked })}
                        className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                        disabled={tournament?.status !== 'DRAFT'}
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

                  {/* Number of Rounds (only for Swiss and Hybrid) */}
                  {(formData.structure === TournamentStructure.SWISS || formData.structure === TournamentStructure.HYBRID) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.numberOfRoundsOptional}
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

                    {/* Swiss System Recommendations Table */}
                    <div className="mt-3 bg-gray-900/50 rounded-lg p-3 border border-gray-700">
                      <p className="text-xs font-semibold text-gray-300 mb-2">{t.tournaments.form.swissRecommendations}</p>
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
                  </div>
                  )}

                  {/* Round Duration */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.roundDurationOptional}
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

                  {/* Require Deck Registration */}
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="requireDeckRegistration"
                      checked={formData.requireDeckRegistration}
                      onChange={(e) => setFormData({ ...formData, requireDeckRegistration: e.target.checked })}
                      disabled={tournament?.status !== 'DRAFT'}
                      className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <div>
                      <label htmlFor="requireDeckRegistration" className="block text-sm font-medium text-gray-300 cursor-pointer">
                        {t.tournaments.form.requireDeck}
                      </label>
                      <p className="text-xs text-gray-400 mt-1">
                        {t.tournaments.form.requireDeckHelp}
                        {tournament?.status !== 'DRAFT' && (
                          <span className="text-amber-400"> {t.tournaments.form.requireDeckCannotChange}</span>
                        )}
                      </p>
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

                  {/* Image URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.imageUrlOptional}
                    </label>
                    <input
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => {
                        setFormData({ ...formData, imageUrl: e.target.value });
                        // Clear error when user types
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
                        ❌ {fieldErrors.imageUrl}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {t.tournaments.form.allowedServices}{' '}
                      <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Imgur</a>,{' '}
                      <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Discord</a>,{' '}
                      <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Unsplash</a>,{' '}
                      <a href="https://cloudinary.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">Cloudinary</a>,{' '}
                      <a href="https://imagekit.io" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">ImageKit</a>,{' '}
                      <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 hover:underline">GitHub</a>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {t.tournaments.form.imageHelp}
                    </p>
                  </div>

                  {/* Stream URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.tournaments.form.streamUrlOptional}
                    </label>
                    <input
                      type="url"
                      value={formData.streamUrl}
                      onChange={(e) => setFormData({ ...formData, streamUrl: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="https://twitch.tv/..."
                    />
                  </div>

                  {/* Checkboxes */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.proxiesAllowed}
                        onChange={(e) => setFormData({ ...formData, proxiesAllowed: e.target.checked })}
                        className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-gray-300">{t.tournaments.form.proxiesAllowed}</span>
                    </label>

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
                </div>
              </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 justify-end">
                <button
                  type="button"
                  onClick={() => navigate(`/tournaments/${id}/admin`)}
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
            </form>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
