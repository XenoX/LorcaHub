import { useState, useMemo } from 'react';
import { Search, X, Users, Layers, GitBranch, Crown } from 'lucide-react';
import { StandingsTable } from './StandingsTable';
import { TeamStandingsTable } from './TeamStandingsTable';
import type { TournamentStanding, TournamentStatus, TournamentStructure, TeamStanding, Tournament } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface StandingsViewProps {
  standings: TournamentStanding[];
  tournamentStatus: TournamentStatus;
  tournamentStructure: TournamentStructure;
  onViewDecklist?: (tournamentDeckId: string, playerName: string, playerAvatar?: string | null) => void;
  showDecklistButton?: boolean;
  publicDecklists?: boolean;
  publicColors?: boolean; // If true, show participant colors (without deck)
  teamStandings?: TeamStanding[];
  defaultToTeams?: boolean;
  tournament?: Tournament;
}

// Search input component to avoid repetition
function StandingsSearchInput({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative mb-4">
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full pl-10 ${value ? 'pr-10' : 'pr-4'} py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500`}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}

// Helper to filter standings by search query
function filterStandings(standings: TournamentStanding[], query: string): TournamentStanding[] {
  if (!query.trim()) return standings;
  const lowerQuery = query.toLowerCase();
  return standings.filter(s => {
    const username = (s.participant?.user?.username || '').toLowerCase();
    const discordUsername = (s.participant?.user?.discordUsername || '').toLowerCase();
    return username.includes(lowerQuery) || discordUsername.includes(lowerQuery);
  });
}

// Helper to compute original ranks map from sorted standings
function computeOriginalRanks(sortedStandings: TournamentStanding[]): Map<string, number> {
  const ranksMap = new Map<string, number>();
  sortedStandings.forEach((standing, index) => {
    ranksMap.set(standing.id, index + 1);
  });
  return ranksMap;
}

export function StandingsView({ standings, tournamentStatus, tournamentStructure, onViewDecklist, showDecklistButton, publicDecklists, publicColors, teamStandings = [], defaultToTeams = false, tournament }: StandingsViewProps) {
  const t = useTranslation();
  const isHybrid = tournamentStructure === 'HYBRID';
  const hasTopCutStarted = standings.some(s => s.finalPlacement !== null);

  // Default to 'teams' tab if defaultToTeams is true and there are team standings
  // Otherwise, default to 'final' tab if tournament is HYBRID and COMPLETED, otherwise 'rounds'
  const getDefaultTab = (): 'rounds' | 'playoff' | 'final' | 'teams' => {
    if (defaultToTeams && teamStandings.length > 0) return 'teams';
    if (isHybrid && tournamentStatus === 'COMPLETED' && hasTopCutStarted) return 'final';
    return 'rounds';
  };
  const [activeTab, setActiveTab] = useState<'rounds' | 'playoff' | 'final' | 'teams'>(getDefaultTab());

  // Separate search queries for each tab
  const [roundsSearchQuery, setRoundsSearchQuery] = useState('');
  const [playoffSearchQuery, setPlayoffSearchQuery] = useState('');
  const [finalSearchQuery, setFinalSearchQuery] = useState('');
  const [simpleSearchQuery, setSimpleSearchQuery] = useState(''); // For non-hybrid tournaments

  // Sort standings the same way StandingsTable does to compute original ranks
  // (used by the single-table views below; declared before any early return: hooks must run on every render)
  const sortedStandings = useMemo(() => {
    const isSingleElimination = tournamentStructure === 'SINGLE_ELIMINATION';
    return [...standings].sort((a, b) => {
      if (isSingleElimination) {
        const aHasTopPlacement = a.finalPlacement !== null && a.finalPlacement <= 4;
        const bHasTopPlacement = b.finalPlacement !== null && b.finalPlacement <= 4;
        if (aHasTopPlacement && bHasTopPlacement) {
          return a.finalPlacement! - b.finalPlacement!;
        }
        if (aHasTopPlacement) return -1;
        if (bHasTopPlacement) return 1;
        if (b.eliminationWins !== a.eliminationWins) {
          return b.eliminationWins - a.eliminationWins;
        }
        return a.eliminationLosses - b.eliminationLosses;
      }
      // Swiss sorting
      if (a.finalPlacement !== null && b.finalPlacement !== null) {
        return a.finalPlacement - b.finalPlacement;
      }
      if (a.finalPlacement !== null) return -1;
      if (b.finalPlacement !== null) return 1;
      if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
      if (b.omwPercent !== a.omwPercent) return b.omwPercent - a.omwPercent;
      if (b.gwPercent !== a.gwPercent) return b.gwPercent - a.gwPercent;
      return b.ogwPercent - a.ogwPercent;
    });
  }, [standings, tournamentStructure]);

  // For Hybrid tournaments with Top Cut started, show tabs
  if (isHybrid && hasTopCutStarted) {
    // Swiss standings: all players, sorted by Swiss metrics (ignore finalPlacement)
    const swissStandings = [...standings].sort((a, b) => {
      // First by match points
      if (b.matchPoints !== a.matchPoints) {
        return b.matchPoints - a.matchPoints;
      }
      // Then by OMW%
      if (b.omwPercent !== a.omwPercent) {
        return b.omwPercent - a.omwPercent;
      }
      // Then by GW%
      if (b.gwPercent !== a.gwPercent) {
        return b.gwPercent - a.gwPercent;
      }
      // Finally by OGW%
      return b.ogwPercent - a.ogwPercent;
    });

    // Playoff standings: players who participated in elimination rounds
    // A player participated in elimination if they have finalPlacement OR have elimination matches (wins or losses > 0)
    const eliminationParticipants = standings.filter(s =>
      s.finalPlacement !== null || s.eliminationWins > 0 || s.eliminationLosses > 0
    );

    const playoffStandings = [...eliminationParticipants].sort((a, b) => {
      // Players with finalPlacement come first, sorted by placement
      if (a.finalPlacement !== null && b.finalPlacement !== null) {
        return a.finalPlacement - b.finalPlacement;
      }
      if (a.finalPlacement !== null) return -1;
      if (b.finalPlacement !== null) return 1;
      // For players still in bracket (no finalPlacement), sort by elimination wins then Swiss performance
      if (b.eliminationWins !== a.eliminationWins) return b.eliminationWins - a.eliminationWins;
      if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
      if (b.omwPercent !== a.omwPercent) return b.omwPercent - a.omwPercent;
      if (b.gwPercent !== a.gwPercent) return b.gwPercent - a.gwPercent;
      return b.ogwPercent - a.ogwPercent;
    });

    // Final standings: merged view
    const finalPlayoffStandings = playoffStandings;

    // Playoff participant IDs for filtering Swiss standings
    const playoffParticipantIds = new Set(eliminationParticipants.map(s => s.participantId));

    // Rest of players (not in playoff) sorted by Swiss standings
    const finalSwissStandings = standings
      .filter(s => !playoffParticipantIds.has(s.participantId))
      .sort((a, b) => {
        if (b.matchPoints !== a.matchPoints) return b.matchPoints - a.matchPoints;
        if (b.omwPercent !== a.omwPercent) return b.omwPercent - a.omwPercent;
        if (b.gwPercent !== a.gwPercent) return b.gwPercent - a.gwPercent;
        return b.ogwPercent - a.ogwPercent;
      });

    return (
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('rounds')}
            className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
              activeTab === 'rounds'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Layers size={16} />
            <span className="hidden md:inline lg:hidden">{t.tournaments.standings.roundsStandingsTabShort || 'Rondes'}</span>
            <span className="hidden lg:inline">{t.tournaments.standings.roundsStandingsTab}</span>
          </button>
          <button
            onClick={() => setActiveTab('playoff')}
            className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
              activeTab === 'playoff'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <GitBranch size={16} />
            <span className="hidden md:inline lg:hidden">{t.tournaments.standings.playoffStandingsTabShort || 'Playoff'}</span>
            <span className="hidden lg:inline">{t.tournaments.standings.playoffStandingsTab || 'Classement Playoff'}</span>
          </button>
          {/* Only show final standings tab when tournament is completed */}
          {tournamentStatus === 'COMPLETED' && (
            <button
              onClick={() => setActiveTab('final')}
              className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
                activeTab === 'final'
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <Crown size={16} />
              <span className="hidden md:inline lg:hidden">{t.tournaments.standings.finalStandingsTabShort || 'Final'}</span>
              <span className="hidden lg:inline">{t.tournaments.standings.finalStandingsTab}</span>
            </button>
          )}
          {/* Team standings tab - show when there are team standings */}
          {teamStandings.length > 0 && (
            <button
              onClick={() => setActiveTab('teams')}
              className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
                activeTab === 'teams'
                  ? 'text-green-400 border-b-2 border-green-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <Users size={16} />
              <span className="hidden md:inline lg:hidden">{t.tournaments.teamStandings?.tabShort || 'Équipes'}</span>
              <span className="hidden lg:inline">{t.tournaments.teamStandings?.tab || 'Team Rankings'}</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === 'rounds' ? (
          <div>
            <StandingsSearchInput
              value={roundsSearchQuery}
              onChange={setRoundsSearchQuery}
              placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
            />
            <StandingsTable
              standings={filterStandings(swissStandings, roundsSearchQuery)}
              tournamentStatus={tournamentStatus}
              tournamentStructure={tournamentStructure}
              disableSort={true}
              onViewDecklist={onViewDecklist}
              showDecklistButton={showDecklistButton}
              originalRanks={roundsSearchQuery.trim() ? computeOriginalRanks(swissStandings) : undefined}
              publicDecklists={publicDecklists}
              publicColors={publicColors}
            />
          </div>
        ) : activeTab === 'playoff' ? (
          <div>
            <StandingsSearchInput
              value={playoffSearchQuery}
              onChange={setPlayoffSearchQuery}
              placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
            />
            <StandingsTable
              standings={filterStandings(playoffStandings, playoffSearchQuery)}
              tournamentStatus={tournamentStatus}
              tournamentStructure={'SINGLE_ELIMINATION' as TournamentStructure} // Display as SE tournament for playoff standings
              disableSort={true}
              onViewDecklist={onViewDecklist}
              showDecklistButton={showDecklistButton}
              originalRanks={playoffSearchQuery.trim() ? computeOriginalRanks(playoffStandings) : undefined}
              publicDecklists={publicDecklists}
              publicColors={publicColors}
            />
          </div>
        ) : activeTab === 'teams' ? (
          <TeamStandingsTable teamStandings={teamStandings} tournament={tournament} />
        ) : (
          <div className="space-y-8">
            <StandingsSearchInput
              value={finalSearchQuery}
              onChange={setFinalSearchQuery}
              placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
            />
            {/* Playoff standings section */}
            <div>
              <h3 className="text-lg font-bold text-purple-400 mb-4">
                TOP {finalPlayoffStandings.length}
              </h3>
              <StandingsTable
                standings={filterStandings(finalPlayoffStandings, finalSearchQuery)}
                tournamentStatus={tournamentStatus}
                tournamentStructure={'SINGLE_ELIMINATION' as TournamentStructure}
                disableSort={true}
                onViewDecklist={onViewDecklist}
                showDecklistButton={showDecklistButton}
                originalRanks={finalSearchQuery.trim() ? computeOriginalRanks(finalPlayoffStandings) : undefined}
                publicDecklists={publicDecklists}
                publicColors={publicColors}
              />
            </div>

            {/* Swiss standings section (for players who didn't make top cut) */}
            {filterStandings(finalSwissStandings, finalSearchQuery).length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-indigo-400 mb-4">
                  {t.tournaments.standings.remainingStandings || 'Suite du classement'}
                </h3>
                <StandingsTable
                  standings={filterStandings(finalSwissStandings, finalSearchQuery)}
                  tournamentStatus={tournamentStatus}
                  tournamentStructure={tournamentStructure}
                  disableSort={true}
                  onViewDecklist={onViewDecklist}
                  showDecklistButton={showDecklistButton}
                  startRankOffset={finalPlayoffStandings.length}
                  originalRanks={finalSearchQuery.trim() ? computeOriginalRanks(finalSwissStandings) : undefined}
                  publicDecklists={publicDecklists}
                  publicColors={publicColors}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // For other tournament types or Hybrid before Top Cut, show single table

  // For tournaments with team standings, show tabs (players + teams)
  if (teamStandings.length > 0) {
    return (
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('rounds')}
            className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
              activeTab === 'rounds'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Layers size={16} />
            <span className="hidden md:inline lg:hidden">{t.tournaments.standings.individualStandingsTabShort || 'Joueurs'}</span>
            <span className="hidden lg:inline">{t.tournaments.standings.individualStandingsTab || 'Individual Rankings'}</span>
          </button>
          <button
            onClick={() => setActiveTab('teams')}
            className={`flex-1 px-3 md:px-6 py-3 font-medium transition-colors relative flex items-center justify-center gap-2 ${
              activeTab === 'teams'
                ? 'text-green-400 border-b-2 border-green-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Users size={16} />
            <span className="hidden md:inline lg:hidden">{t.tournaments.teamStandings?.tabShort || 'Équipes'}</span>
            <span className="hidden lg:inline">{t.tournaments.teamStandings?.tab || 'Team Rankings'}</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'rounds' ? (
          <div>
            <StandingsSearchInput
              value={simpleSearchQuery}
              onChange={setSimpleSearchQuery}
              placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
            />
            <StandingsTable
              standings={filterStandings(sortedStandings, simpleSearchQuery)}
              tournamentStatus={tournamentStatus}
              tournamentStructure={tournamentStructure}
              disableSort={true}
              onViewDecklist={onViewDecklist}
              showDecklistButton={showDecklistButton}
              originalRanks={simpleSearchQuery.trim() ? computeOriginalRanks(sortedStandings) : undefined}
              publicDecklists={publicDecklists}
              publicColors={publicColors}
            />
          </div>
        ) : activeTab === 'teams' ? (
          <TeamStandingsTable teamStandings={teamStandings} tournament={tournament} />
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <StandingsSearchInput
        value={simpleSearchQuery}
        onChange={setSimpleSearchQuery}
        placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
      />
      <StandingsTable
        standings={filterStandings(sortedStandings, simpleSearchQuery)}
        tournamentStatus={tournamentStatus}
        tournamentStructure={tournamentStructure}
        disableSort={true}
        onViewDecklist={onViewDecklist}
        showDecklistButton={showDecklistButton}
        originalRanks={simpleSearchQuery.trim() ? computeOriginalRanks(sortedStandings) : undefined}
        publicDecklists={publicDecklists}
        publicColors={publicColors}
      />
    </div>
  );
}
