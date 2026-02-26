import { useState, useEffect, useCallback } from 'react';
import html2canvas from 'html2canvas';
import type { Tournament, TournamentStanding } from '../../types/tournament.types';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
import { MapPin, Layers, DollarSign, Printer, Clock, FileCheck, Hash, Wifi, Store, Swords } from 'lucide-react';
import { getProxiedImageUrl } from '../../utils/imageProxy';
import amberIcon from '@/assets/icons/colors/amber.svg';
import amethystIcon from '@/assets/icons/colors/amethyst.svg';
import emeraldIcon from '@/assets/icons/colors/emerald.svg';
import rubyIcon from '@/assets/icons/colors/ruby.svg';
import sapphireIcon from '@/assets/icons/colors/sapphire.svg';
import steelIcon from '@/assets/icons/colors/steel.svg';

// Color icons mapping
const COLOR_ICONS: Record<string, string> = {
  Amber: amberIcon,
  Amethyst: amethystIcon,
  Emerald: emeraldIcon,
  Ruby: rubyIcon,
  Sapphire: sapphireIcon,
  Steel: steelIcon,
};

// Official color order for Lorcana
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

function sortColors(colors: string[]): string[] {
  return [...colors].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));
}

// Helper function to get participant display name (handles manual participants)
function getParticipantDisplayName(participant: TournamentStanding['participant'] | undefined): string {
  if (!participant) return 'Player';
  // Manual participants use pseudo
  if (participant.isManual && participant.pseudo) {
    return participant.pseudo;
  }
  // Regular participants use user info
  return participant.user?.username || participant.user?.discordUsername || 'Player';
}

// Deck colors component for image export
function DeckColors({ colors, size = 20 }: { colors: string[]; size?: number }) {
  if (!colors || colors.length === 0) return null;
  const sortedColors = sortColors(colors);
  return (
    <span style={{ display: 'inline-flex', gap: 4, marginLeft: 8, verticalAlign: 'middle', position: 'relative', top: 8 }}>
      {sortedColors.map((color) => (
        <img
          key={color}
          src={COLOR_ICONS[color]}
          alt={color}
          style={{ width: size, height: size }}
          crossOrigin="anonymous"
        />
      ))}
    </span>
  );
}

// Helper to get full URL for tournament images (handles local paths)
function getTournamentBannerUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl) return '';
  // Handle local paths by prepending API URL
  if (imageUrl.startsWith('/uploads/') || imageUrl.startsWith('/tournament-assets/')) {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${imageUrl}`;
  }
  return getProxiedImageUrl(imageUrl);
}

const CANVAS_WIDTH = 800;

interface TournamentImageExporterProps {
  tournament: Tournament;
  standings?: TournamentStanding[];
  language: string;
  currentUserId?: string;
  onPreviewGenerated?: (previewUrl: string, blob: Blob) => void;
}

// Format gradient colors
const FORMAT_GRADIENTS: Record<string, { from: string; to: string; accent: string }> = {
  CORE: { from: '#F59E0B', to: '#D97706', accent: '#FCD34D' },
  INFINITY: { from: '#8B5CF6', to: '#6D28D9', accent: '#C4B5FD' },
};

// Info card component
function InfoCard({
  icon,
  iconBackground,
  label,
  value,
  valueColor,
}: {
  icon: React.ReactNode;
  iconBackground: string;
  label: string;
  value: string;
  valueColor: string;
}) {
  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
        borderRadius: 16,
        padding: 16,
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <tbody>
          <tr>
            <td style={{ width: 48, verticalAlign: 'middle', padding: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: iconBackground,
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    lineHeight: 0,
                  }}
                >
                  {icon}
                </div>
              </div>
            </td>
            <td style={{ verticalAlign: 'middle', paddingLeft: 12 }}>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 2, position: 'relative', top: -6 }}>
                {label}
              </div>
              <div style={{ color: valueColor, fontSize: 18, fontWeight: 700, position: 'relative', top: -6 }}>
                {value}
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function TournamentImageExporter({
  tournament,
  standings,
  language,
  currentUserId,
  onPreviewGenerated,
}: TournamentImageExporterProps) {
  const [isReady, setIsReady] = useState(false);
  const t = translations[language as Language] || translations.fr;

  // Set ready after mount
  useEffect(() => {
    setIsReady(true);
  }, []);

  // Generate preview when ready
  const generatePreview = useCallback(async () => {
    const exportElement = document.getElementById('tournament-export-preview');
    if (!exportElement) return null;

    try {
      // Wait for all images to load
      const images = exportElement.querySelectorAll('img');
      const imageLoadPromises = Array.from(images).map((img) => {
        if (img.complete) {
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => resolve(undefined);
          setTimeout(() => resolve(undefined), 5000);
        });
      });

      await Promise.all(imageLoadPromises);
      await new Promise((resolve) => setTimeout(resolve, 500));

      const canvas = await html2canvas(exportElement, {
        backgroundColor: null,
        useCORS: true,
        allowTaint: true,
        logging: false,
        scale: 2,
      } as any);

      return new Promise<{ url: string; blob: Blob } | null>((resolve) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              resolve({ url, blob });
            } else {
              resolve(null);
            }
          },
          'image/png',
          1
        );
      });
    } catch (error) {
      console.error('Error generating preview:', error);
      return null;
    }
  }, []);

  // Generate preview when QR code is ready
  useEffect(() => {
    if (isReady && onPreviewGenerated) {
      const timer = setTimeout(async () => {
        const result = await generatePreview();
        if (result) {
          onPreviewGenerated(result.url, result.blob);
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isReady, onPreviewGenerated, generatePreview]);

  // Format date
  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString(language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  // Format time with timezone
  const formatTime = (date: Date) => {
    const d = new Date(date);
    const time = d.toLocaleTimeString(language, {
      hour: '2-digit',
      minute: '2-digit',
    });
    // Get timezone abbreviation
    const timezone = d.toLocaleTimeString(language, { timeZoneName: 'short' }).split(' ').pop() || '';
    return `${time} (${timezone})`;
  };

  // Get top 8 players from standings
  const getTop8 = () => {
    if (!standings || standings.length === 0) return [];

    // Check if any standing has finalPlacement set (HYBRID/SINGLE_ELIMINATION tournaments)
    const hasFinalPlacements = standings.some((s) => s.finalPlacement !== null && s.finalPlacement !== undefined);

    if (hasFinalPlacements) {
      // Use finalPlacement for tournaments with elimination rounds
      return standings
        .filter((s) => s.finalPlacement && s.finalPlacement <= 8)
        .sort((a, b) => (a.finalPlacement || 99) - (b.finalPlacement || 99))
        .slice(0, 8);
    } else {
      // For SWISS tournaments, standings are already sorted by points/tiebreakers
      // Add a computed placement based on array position
      return standings.slice(0, 8).map((s, index) => ({
        ...s,
        finalPlacement: index + 1,
      }));
    }
  };

  const top8 = tournament.status === 'COMPLETED' ? getTop8() : [];
  const formatGradient = FORMAT_GRADIENTS[tournament.format] || FORMAT_GRADIENTS.CORE;
  const isCompleted = tournament.status === 'COMPLETED';

  // Get structure label
  const getStructureLabel = () => {
    const structureLabels: Record<string, string> = {
      SWISS: 'Swiss',
      SINGLE_ELIMINATION: language === 'fr' ? 'Élimination directe' : 'Single Elimination',
      HYBRID: 'Hybride',
    };
    let label = structureLabels[tournament.structure] || tournament.structure;
    if (tournament.structure !== 'SINGLE_ELIMINATION' && tournament.numberOfRounds) {
      label += ` (${tournament.numberOfRounds} ${language === 'fr' ? 'rondes' : 'rounds'})`;
    }
    return label;
  };

  return (
    <div
      id="tournament-export-preview"
      className="fixed -left-[9999px] top-0"
      style={{
        width: CANVAS_WIDTH,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Main container with gradient background */}
      <div
        style={{
          background: `linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #312E81 100%)`,
          padding: 0,
          minHeight: 600,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative gradient orbs */}
        <div
          style={{
            position: 'absolute',
            top: -100,
            right: -100,
            width: 400,
            height: 400,
            background: `radial-gradient(circle, ${formatGradient.from}30 0%, transparent 70%)`,
            borderRadius: '50%',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -150,
            left: -150,
            width: 500,
            height: 500,
            background: `radial-gradient(circle, ${formatGradient.to}20 0%, transparent 70%)`,
            borderRadius: '50%',
          }}
        />

        {/* Tournament Banner */}
        <div
          style={{
            width: '100%',
            height: 200,
            position: 'relative',
            overflow: 'hidden',
            backgroundImage: `url(${getTournamentBannerUrl(tournament.imageUrl)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
          }}
        >
          {/* Gradient overlay */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 100,
              background: 'linear-gradient(to top, #0F172A 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Content */}
        <div style={{ padding: '16px 32px 32px 32px', position: 'relative', zIndex: 1 }}>
          {/* Tournament Name */}
          <h1
            style={{
              color: '#FFFFFF',
              fontSize: 40,
              fontWeight: 800,
              marginBottom: tournament.organizedBy ? 8 : 16,
              marginTop: 0,
              lineHeight: 1.2,
              textShadow: '0 2px 20px rgba(0,0,0,0.3)',
            }}
          >
            {tournament.name}
          </h1>

          {/* Organizer (if set) */}
          {tournament.organizedBy && (
            <div style={{ marginBottom: 16 }}>
              <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18 }}>
                {language === 'fr' ? 'Organisé par' : 'Organized by'} <span style={{ color: '#93C5FD', fontWeight: 600 }}>{tournament.organizedBy}</span>
              </span>
            </div>
          )}

          {/* Date, Format, Match Format and Players count */}
          <div style={{ marginBottom: 24 }}>
            <span style={{ color: '#FCD34D', fontSize: 20, fontWeight: 500 }}>
              {formatDate(tournament.startDate)}
              {!isCompleted && ` • ${formatTime(tournament.startDate)}`}
              {' • '}{tournament.format}
              {isCompleted && ` • ${tournament.matchFormat}`}
              {isCompleted && standings && standings.length > 0 && ` • ${standings.length} ${t.tournaments.list?.players || 'players'}`}
              {!isCompleted && ` • ${tournament.maxPlayers} ${t.tournaments.list?.players || 'players'}`}
            </span>
          </div>

          {/* Location (if physical) */}
          {tournament.playType === 'PHYSICAL' && tournament.location && (
            <div style={{ marginBottom: 24 }}>
              <InfoCard
                icon={<MapPin style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                iconBackground="linear-gradient(135deg, #F97316, #EA580C)"
                label={t.tournaments.form?.location || 'Location'}
                value={tournament.location}
                valueColor="#FDBA74"
              />
            </div>
          )}

          {/* Tournament info for non-completed tournaments */}
          {!isCompleted && (
            <div style={{ marginBottom: 24 }}>
              {/* Info cards grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 12,
                  marginBottom: 24,
                }}
              >
                {/* Structure */}
                <InfoCard
                  icon={<Layers style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground="linear-gradient(135deg, #8B5CF6, #6D28D9)"
                  label="Structure"
                  value={getStructureLabel()}
                  valueColor="#C4B5FD"
                />

                {/* Match Format */}
                <InfoCard
                  icon={<Swords style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground="linear-gradient(135deg, #EC4899, #DB2777)"
                  label={language === 'fr' ? 'Format matchs' : 'Match format'}
                  value={tournament.matchFormat}
                  valueColor="#F9A8D4"
                />

                {/* Play type */}
                <InfoCard
                  icon={tournament.playType === 'REMOTE' ? <Wifi style={{ width: 24, height: 24, color: '#FFFFFF' }} /> : <Store style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground={tournament.playType === 'REMOTE' ? 'linear-gradient(135deg, #3B82F6, #2563EB)' : 'linear-gradient(135deg, #22C55E, #16A34A)'}
                  label="Type"
                  value={tournament.playType === 'REMOTE' ? (language === 'fr' ? 'À distance' : 'Remote') : (language === 'fr' ? 'Physique' : 'Physical')}
                  valueColor={tournament.playType === 'REMOTE' ? '#93C5FD' : '#86EFAC'}
                />

                {/* Entry fee */}
                <InfoCard
                  icon={<DollarSign style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground="linear-gradient(135deg, #10B981, #059669)"
                  label={language === 'fr' ? 'Inscription' : 'Entry fee'}
                  value={tournament.entryFee ? `${tournament.entryFee}€` : (language === 'fr' ? 'Gratuit' : 'Free')}
                  valueColor="#6EE7B7"
                />

                {/* Proxies */}
                <InfoCard
                  icon={<Printer style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground={tournament.proxiesAllowed ? 'linear-gradient(135deg, #10B981, #059669)' : 'linear-gradient(135deg, #EF4444, #DC2626)'}
                  label="Proxies"
                  value={tournament.proxiesAllowed ? (language === 'fr' ? 'Autorisés' : 'Allowed') : (language === 'fr' ? 'Non autorisés' : 'Not allowed')}
                  valueColor={tournament.proxiesAllowed ? '#6EE7B7' : '#FCA5A5'}
                />

                {/* Deck registration */}
                <InfoCard
                  icon={<FileCheck style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                  iconBackground={tournament.requireDeckRegistration || tournament.requireColors || tournament.requireDecklistExternal ? 'linear-gradient(135deg, #F97316, #EA580C)' : 'linear-gradient(135deg, #6B7280, #4B5563)'}
                  label={language === 'fr' ? 'Enreg. deck' : 'Deck reg.'}
                  value={tournament.requireDeckRegistration
                    ? (language === 'fr' ? 'Requis' : 'Required')
                    : tournament.requireColors
                      ? (language === 'fr' ? 'Couleurs requises' : 'Colors required')
                      : tournament.requireDecklistExternal
                        ? (language === 'fr' ? 'Decklist (externe)' : 'Decklist (external)')
                        : (language === 'fr' ? 'Non requis' : 'Not required')}
                  valueColor={tournament.requireDeckRegistration || tournament.requireColors || tournament.requireDecklistExternal ? '#FDBA74' : '#9CA3AF'}
                />

                {/* Number of rounds */}
                {tournament.numberOfRounds && (
                  <InfoCard
                    icon={<Hash style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                    iconBackground="linear-gradient(135deg, #EC4899, #DB2777)"
                    label={language === 'fr' ? 'Rondes' : 'Rounds'}
                    value={`${tournament.numberOfRounds}`}
                    valueColor="#F9A8D4"
                  />
                )}

                {/* Round duration */}
                {tournament.roundDurationMinutes && (
                  <InfoCard
                    icon={<Clock style={{ width: 24, height: 24, color: '#FFFFFF' }} />}
                    iconBackground="linear-gradient(135deg, #F59E0B, #D97706)"
                    label={language === 'fr' ? 'Durée ronde' : 'Round time'}
                    value={`${tournament.roundDurationMinutes} min`}
                    valueColor="#FCD34D"
                  />
                )}
              </div>
            </div>
          )}

          {/* User placement */}
          {isCompleted && standings && standings.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              {/* User placement if participating */}
              {(() => {
                // Find user standing by participant.userId
                const userStandingIndex = standings.findIndex(s => s.participant?.userId === currentUserId);
                if (userStandingIndex === -1) return null;

                const userStanding = standings[userStandingIndex];
                const user = userStanding.participant?.user;
                if (!user) return null;

                // Use finalPlacement if set, otherwise use position in standings array (1-indexed)
                const placement = userStanding.finalPlacement ?? (userStandingIndex + 1);
                const wins = userStanding.matchWins || 0;
                const losses = userStanding.matchLosses || 0;
                const draws = userStanding.matchDraws || 0;
                return (
                  <div
                    style={{
                      background: 'linear-gradient(135deg, rgba(59,130,246,0.2) 0%, rgba(139,92,246,0.2) 100%)',
                      borderRadius: 12,
                      padding: 16,
                      border: '1px solid rgba(59,130,246,0.3)',
                    }}
                  >
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr>
                          <td style={{ width: 48, verticalAlign: 'top', padding: 0 }}>
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt=""
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  marginTop: 8,
                                }}
                                crossOrigin="anonymous"
                              />
                            ) : (
                              <div
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: '50%',
                                  background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                  display: 'table-cell',
                                  verticalAlign: 'middle',
                                  textAlign: 'center',
                                  color: '#FFFFFF',
                                  fontSize: 20,
                                  fontWeight: 700,
                                  marginTop: 8,
                                }}
                              >
                                {(user.username || user.discordUsername || '?')[0].toUpperCase()}
                              </div>
                            )}
                          </td>
                          <td style={{ verticalAlign: 'top', paddingLeft: 12 }}>
                            <div style={{ color: '#FFFFFF', fontSize: 28, fontWeight: 700, lineHeight: 1, marginTop: -6 }}>
                              {user.username || user.discordUsername || 'Player'}
                              {tournament.requireDeckRegistration && userStanding.participant?.tournamentDeck?.colors && (
                                <DeckColors colors={userStanding.participant.tournamentDeck.colors} size={48} />
                              )}
                            </div>
                          </td>
                          <td style={{ verticalAlign: 'top', textAlign: 'right', padding: 0 }}>
                            <div
                              style={{
                                color: '#FBBF24',
                                fontSize: 40,
                                fontWeight: 800,
                                lineHeight: 1,
                                marginTop: -14,
                              }}
                            >
                              #{placement}
                            </div>
                            <div style={{ fontSize: 18, fontWeight: 600, marginTop: 14, lineHeight: 1 }}>
                              <span style={{ color: '#86EFAC' }}>{wins}</span>
                              <span style={{ color: '#6B7280', margin: '0 4px' }}>-</span>
                              <span style={{ color: '#FCA5A5' }}>{losses}</span>
                              <span style={{ color: '#6B7280', margin: '0 4px' }}>-</span>
                              <span style={{ color: '#D1D5DB' }}>{draws}</span>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Top 8 Section (if completed with standings) */}
          {isCompleted && top8.length > 0 && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.2) 0%, rgba(236,72,153,0.2) 100%)',
                borderRadius: 16,
                padding: '6px 20px 20px 20px',
                border: '1px solid rgba(139,92,246,0.3)',
                marginBottom: 24,
              }}
            >
              <h3
                style={{
                  color: '#FFFFFF',
                  fontSize: 20,
                  fontWeight: 700,
                  textAlign: 'center',
                  marginTop: 0,
                  marginBottom: 20,
                }}
              >
                Top 8
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 12,
                }}
              >
                {top8.map((standing) => {
                  if (!standing?.participant) return null;
                  const user = standing.participant.user;
                  const placement = standing.finalPlacement;
                  const isTop3 = placement && placement <= 3;
                  const placementColors: Record<number, string> = {
                    1: '#FBBF24',
                    2: '#94A3B8',
                    3: '#CD7F32',
                  };
                  const placementColor = placement ? placementColors[placement] || '#FFFFFF' : '#FFFFFF';

                  return (
                    <div
                      key={standing.id}
                      style={{
                        background: isTop3 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)',
                        borderRadius: 10,
                        padding: 12,
                        height: 64,
                      }}
                    >
                      <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
                        <tbody>
                          <tr>
                            <td style={{ width: 36, verticalAlign: 'middle', padding: 0 }}>
                              <span
                                style={{
                                  color: placementColor,
                                  fontSize: 22,
                                  fontWeight: 700,
                                  display: 'block',
                                  position: 'relative',
                                  top: -8,
                                }}
                              >
                                #{placement}
                              </span>
                            </td>
                            <td style={{ width: 48, verticalAlign: 'middle', padding: '0 10px' }}>
                              <div
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 18,
                                  overflow: 'hidden',
                                  background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                }}
                              >
                                {user?.avatar ? (
                                  <img
                                    src={user.avatar}
                                    alt=""
                                    style={{
                                      width: 36,
                                      height: 36,
                                      objectFit: 'cover',
                                      display: 'block',
                                    }}
                                    crossOrigin="anonymous"
                                  />
                                ) : (
                                  <div
                                    style={{
                                      width: 36,
                                      height: 36,
                                      textAlign: 'center',
                                      color: '#FFFFFF',
                                      fontSize: 16,
                                      fontWeight: 700,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      marginTop: -8,
                                    }}
                                  >
                                    {getParticipantDisplayName(standing.participant)[0].toUpperCase()}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td style={{ verticalAlign: 'middle', padding: 0 }}>
                              <span
                                style={{
                                  color: '#FFFFFF',
                                  fontSize: 16,
                                  fontWeight: isTop3 ? 600 : 500,
                                  display: 'block',
                                  position: 'relative',
                                  top: -8,
                                }}
                              >
                                {getParticipantDisplayName(standing.participant)}
                                {tournament.requireDeckRegistration && standing.participant?.tournamentDeck?.colors && (
                                  <DeckColors colors={standing.participant.tournamentDeck.colors} size={32} />
                                )}
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer */}
          <div
            style={{
              paddingTop: 24,
              textAlign: 'center',
            }}
          >
            <img
              src="/lorcahub_gold_logo.png"
              alt="LorcaHub"
              style={{ width: 56, height: 56, display: 'block', margin: '0 auto' }}
              crossOrigin="anonymous"
            />
            <div style={{ marginTop: 0 }}>
              <span style={{ color: '#C9A962', fontSize: 28, fontWeight: 700 }}>
                LorcaHub
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Utility function to download from blob
export function downloadTournamentImage(blob: Blob, tournamentName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${tournamentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_tournament.png`;
  link.click();
  URL.revokeObjectURL(url);
}

// Utility function to copy blob to clipboard
export async function copyTournamentImageToClipboard(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch (error) {
    console.error('Error copying tournament image:', error);
    return false;
  }
}
