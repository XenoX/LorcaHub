import { useState } from 'react';
import { StandingsTable } from './StandingsTable';
import type { TournamentStanding, TournamentStatus, TournamentStructure } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface StandingsViewProps {
  standings: TournamentStanding[];
  tournamentStatus: TournamentStatus;
  tournamentStructure: TournamentStructure;
  onViewDecklist?: (tournamentDeckId: string, playerName: string) => void;
  showDecklistButton?: boolean;
}

export function StandingsView({ standings, tournamentStatus, tournamentStructure, onViewDecklist, showDecklistButton }: StandingsViewProps) {
  const t = useTranslation();
  const isHybrid = tournamentStructure === 'HYBRID';
  const hasTopCutStarted = standings.some(s => s.finalPlacement !== null);

  // Default to 'final' tab if tournament is HYBRID and COMPLETED, otherwise 'rounds'
  const defaultTab = isHybrid && tournamentStatus === 'COMPLETED' && hasTopCutStarted ? 'final' : 'rounds';
  const [activeTab, setActiveTab] = useState<'rounds' | 'playoff' | 'final'>(defaultTab);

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

    // Playoff standings: only players with finalPlacement
    const playoffStandings = standings
      .filter(s => s.finalPlacement !== null)
      .sort((a, b) => (a.finalPlacement || 0) - (b.finalPlacement || 0));

    // Final standings: merged view
    // Playoff players (with finalPlacement) sorted by finalPlacement
    const finalPlayoffStandings = standings
      .filter(s => s.finalPlacement !== null)
      .sort((a, b) => (a.finalPlacement || 0) - (b.finalPlacement || 0));

    // Rest of players (no finalPlacement) sorted by Swiss standings
    const finalSwissStandings = standings
      .filter(s => s.finalPlacement === null)
      .sort((a, b) => {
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

    return (
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('rounds')}
            className={`px-6 py-3 font-medium transition-colors relative ${
              activeTab === 'rounds'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.tournaments.standings.roundsStandingsTab}
          </button>
          <button
            onClick={() => setActiveTab('playoff')}
            className={`px-6 py-3 font-medium transition-colors relative ${
              activeTab === 'playoff'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.tournaments.standings.playoffStandingsTab || 'Classement Playoff'}
          </button>
          {/* Only show final standings tab when tournament is completed */}
          {tournamentStatus === 'COMPLETED' && (
            <button
              onClick={() => setActiveTab('final')}
              className={`px-6 py-3 font-medium transition-colors relative ${
                activeTab === 'final'
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              {t.tournaments.standings.finalStandingsTab}
            </button>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === 'rounds' ? (
          <StandingsTable
            standings={swissStandings}
            tournamentStatus={tournamentStatus}
            tournamentStructure={tournamentStructure}
            disableSort={true}
            onViewDecklist={onViewDecklist}
            showDecklistButton={showDecklistButton}
          />
        ) : activeTab === 'playoff' ? (
          <StandingsTable
            standings={playoffStandings}
            tournamentStatus={tournamentStatus}
            tournamentStructure={'SINGLE_ELIMINATION' as TournamentStructure} // Display as SE tournament for playoff standings
            disableSort={true}
            onViewDecklist={onViewDecklist}
            showDecklistButton={showDecklistButton}
          />
        ) : (
          <div className="space-y-8">
            {/* Playoff standings section */}
            <div>
              <h3 className="text-lg font-bold text-purple-400 mb-4">
                TOP {finalPlayoffStandings.length}
              </h3>
              <StandingsTable
                standings={finalPlayoffStandings}
                tournamentStatus={tournamentStatus}
                tournamentStructure={'SINGLE_ELIMINATION' as TournamentStructure}
                disableSort={true}
                onViewDecklist={onViewDecklist}
                showDecklistButton={showDecklistButton}
              />
            </div>

            {/* Swiss standings section (for players who didn't make top cut) */}
            {finalSwissStandings.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-indigo-400 mb-4">
                  {t.tournaments.standings.remainingStandings || 'Suite du classement'}
                </h3>
                <StandingsTable
                  standings={finalSwissStandings}
                  tournamentStatus={tournamentStatus}
                  tournamentStructure={tournamentStructure}
                  disableSort={true}
                  onViewDecklist={onViewDecklist}
                  showDecklistButton={showDecklistButton}
                  startRankOffset={finalPlayoffStandings.length}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // For other tournament types or Hybrid before Top Cut, show single table
  return (
    <StandingsTable
      standings={standings}
      tournamentStatus={tournamentStatus}
      tournamentStructure={tournamentStructure}
      onViewDecklist={onViewDecklist}
      showDecklistButton={showDecklistButton}
    />
  );
}
