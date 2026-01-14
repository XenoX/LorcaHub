import { useState, useEffect, useCallback } from 'react';
import html2canvas from 'html2canvas';
import type { Tournament, TeamStanding } from '../../types/tournament.types';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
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

// Deck colors component for image export
function DeckColors({ colors, size = 20 }: { colors: string[]; size?: number }) {
  if (!colors || colors.length === 0) return null;
  const sortedColors = sortColors(colors);
  return (
    <span style={{ display: 'inline-flex', gap: 4, verticalAlign: 'middle' }}>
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
  if (imageUrl.startsWith('/uploads/') || imageUrl.startsWith('/tournament-assets/')) {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${imageUrl}`;
  }
  return getProxiedImageUrl(imageUrl);
}

// Helper to get full URL for team logo
function getTeamLogoUrl(logoUrl: string | null | undefined): string {
  if (!logoUrl) return '';
  if (logoUrl.startsWith('/uploads/') || logoUrl.startsWith('/team-assets/')) {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${logoUrl}`;
  }
  return getProxiedImageUrl(logoUrl);
}

const CANVAS_WIDTH = 800;

interface TeamTournamentImageExporterProps {
  tournament: Tournament;
  teamStanding: TeamStanding;
  teamRank: number;
  language: string;
  onPreviewGenerated?: (previewUrl: string, blob: Blob) => void;
}

// Format gradient colors
const FORMAT_GRADIENTS: Record<string, { from: string; to: string; accent: string }> = {
  CORE: { from: '#F59E0B', to: '#D97706', accent: '#FCD34D' },
  INFINITY: { from: '#8B5CF6', to: '#6D28D9', accent: '#C4B5FD' },
};

export function TeamTournamentImageExporter({
  tournament,
  teamStanding,
  teamRank,
  language,
  onPreviewGenerated,
}: TeamTournamentImageExporterProps) {
  const [isReady, setIsReady] = useState(false);
  const t = translations[language as Language] || translations.fr;

  // Set ready after mount
  useEffect(() => {
    setIsReady(true);
  }, []);

  // Generate preview when ready
  const generatePreview = useCallback(async () => {
    const exportElement = document.getElementById('team-tournament-export-preview');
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

  // Generate preview when ready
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

  const formatGradient = FORMAT_GRADIENTS[tournament.format] || FORMAT_GRADIENTS.CORE;

  // Get rank badge color
  const getRankColor = (rank: number) => {
    if (rank === 1) return '#FBBF24'; // Gold
    if (rank === 2) return '#94A3B8'; // Silver
    if (rank === 3) return '#CD7F32'; // Bronze
    return '#FFFFFF';
  };

  // Helper function to get player display name
  const getPlayerDisplayName = (member: { username?: string | null; discordUsername?: string | null; odcUsername?: string | null }): string => {
    if (member.username) return member.username;
    if (member.discordUsername) return member.discordUsername;
    if (member.odcUsername) return member.odcUsername;
    return t.tournaments?.matches?.deletedUser || '[Deleted user]';
  };

  // Sort members by placement
  const sortedMembers = [...teamStanding.members].sort((a, b) => {
    const placementA = a.finalPlacement ?? a.rank;
    const placementB = b.finalPlacement ?? b.rank;
    return placementA - placementB;
  });

  return (
    <div
      id="team-tournament-export-preview"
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
            height: 160,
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
              height: 80,
              background: 'linear-gradient(to top, #0F172A 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Content */}
        <div style={{ padding: 32, position: 'relative', zIndex: 1 }}>
          {/* Tournament Name */}
          <h1
            style={{
              color: '#FFFFFF',
              fontSize: 32,
              fontWeight: 800,
              marginBottom: 8,
              marginTop: 0,
              lineHeight: 1.2,
              textShadow: '0 2px 20px rgba(0,0,0,0.3)',
            }}
          >
            {tournament.name}
          </h1>

          {/* Date and Format */}
          <div style={{ marginBottom: 24 }}>
            <span style={{ color: '#FCD34D', fontSize: 18, fontWeight: 500 }}>
              {formatDate(tournament.startDate)} • {tournament.format} • {tournament.matchFormat}
            </span>
          </div>

          {/* Team Section */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(59,130,246,0.2) 0%, rgba(139,92,246,0.2) 100%)',
              borderRadius: 16,
              padding: 20,
              border: '1px solid rgba(59,130,246,0.3)',
              marginBottom: 24,
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  {/* Team Logo */}
                  <td style={{ width: 80, verticalAlign: 'top', padding: 0 }}>
                    <div
                      style={{
                        width: 80,
                        height: 80,
                        borderRadius: 16,
                        overflow: 'hidden',
                        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '3px solid rgba(255,255,255,0.2)',
                      }}
                    >
                      {teamStanding.teamLogoUrl ? (
                        <img
                          src={getTeamLogoUrl(teamStanding.teamLogoUrl)}
                          alt=""
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }}
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <span
                          style={{
                            color: '#FFFFFF',
                            fontSize: 32,
                            fontWeight: 800,
                            textTransform: 'uppercase',
                          }}
                        >
                          {teamStanding.teamTag.slice(0, 2)}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Team Info */}
                  <td style={{ verticalAlign: 'top', paddingLeft: 16 }}>
                    <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: 600, marginBottom: 2, marginTop: -10 }}>
                      [{teamStanding.teamTag}{teamStanding.teamTagNumber > 1 ? `#${teamStanding.teamTagNumber}` : ''}]
                    </div>
                    <div style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>
                      {teamStanding.teamName}
                    </div>
                    {/* Stats */}
                    <div style={{ marginTop: 8, display: 'flex', gap: 16 }}>
                      <span style={{ color: '#93C5FD', fontSize: 14 }}>
                        {t.tournaments?.teamStandings?.avgPlacement || 'Avg placement'}: <strong>{teamStanding.averagePlacement.toFixed(1)}</strong>
                      </span>
                      <span style={{ color: '#A5B4FC', fontSize: 14 }}>
                        {t.tournaments?.teamStandings?.avgPoints || 'Avg points'}: <strong>{teamStanding.averageMatchPoints.toFixed(1)}</strong>
                      </span>
                    </div>
                  </td>

                  {/* Team Rank */}
                  <td style={{ width: 100, verticalAlign: 'top', textAlign: 'right', padding: 0 }}>
                    <div
                      style={{
                        color: getRankColor(teamRank),
                        fontSize: 48,
                        fontWeight: 800,
                        lineHeight: 1,
                        marginTop: -14,
                      }}
                    >
                      #{teamRank}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, marginTop: 8 }}>
                      <span style={{ color: '#86EFAC' }}>{teamStanding.members.reduce((acc, m) => acc + m.matchWins, 0)}</span>
                      <span style={{ color: '#6B7280', margin: '0 4px' }}>-</span>
                      <span style={{ color: '#FCA5A5' }}>{teamStanding.members.reduce((acc, m) => acc + m.matchLosses, 0)}</span>
                      <span style={{ color: '#6B7280', margin: '0 4px' }}>-</span>
                      <span style={{ color: '#D1D5DB' }}>{teamStanding.members.reduce((acc, m) => acc + m.matchDraws, 0)}</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Members Results Section */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(139,92,246,0.2) 0%, rgba(236,72,153,0.2) 100%)',
              borderRadius: 16,
              padding: '6px 20px 20px 20px',
              border: '1px solid rgba(139,92,246,0.3)',
              marginBottom: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <h3
                style={{
                  color: '#FFFFFF',
                  fontSize: 20,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                {t.tournaments?.teamStandings?.ourResults || 'Nos résultats'}
              </h3>
              <span
                style={{
                  color: 'rgba(255,255,255,0.6)',
                  fontSize: 14,
                  fontWeight: 500,
                  position: 'relative',
                  top: 2,
                }}
              >
                ({teamStanding.memberCount} {t.tournaments?.detail?.participants || 'participants'})
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 12,
              }}
            >
              {sortedMembers.map((member, index) => {
                const placement = member.finalPlacement ?? member.rank;
                const isTop3 = placement <= 3;
                const placementColors: Record<number, string> = {
                  1: '#FBBF24',
                  2: '#94A3B8',
                  3: '#CD7F32',
                };
                const placementColor = placementColors[placement] || '#FFFFFF';

                return (
                  <div
                    key={member.odcId || member.userId || index}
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
                                fontSize: 18,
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
                              {member.avatar ? (
                                <img
                                  src={member.avatar}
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
                                    lineHeight: '32px',
                                    textAlign: 'center',
                                    color: '#FFFFFF',
                                    fontSize: 16,
                                    fontWeight: 700,
                                  }}
                                >
                                  {getPlayerDisplayName(member)[0].toUpperCase()}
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
                              {getPlayerDisplayName(member)}
                            </span>
                          </td>
                          <td style={{ width: 80, verticalAlign: 'middle', textAlign: 'right', padding: 0 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                              {member.deckColors && member.deckColors.length > 0 && (
                                <DeckColors colors={member.deckColors} size={22} />
                              )}
                              <div style={{ fontSize: 12, fontWeight: 600 }}>
                                <span style={{ color: '#86EFAC' }}>{member.matchWins}</span>
                                <span style={{ color: '#6B7280', margin: '0 2px' }}>-</span>
                                <span style={{ color: '#FCA5A5' }}>{member.matchLosses}</span>
                                <span style={{ color: '#6B7280', margin: '0 2px' }}>-</span>
                                <span style={{ color: '#D1D5DB' }}>{member.matchDraws}</span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          </div>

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
export function downloadTeamTournamentImage(blob: Blob, teamName: string, tournamentName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${teamName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${tournamentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.png`;
  link.click();
  URL.revokeObjectURL(url);
}

// Utility function to copy blob to clipboard
export async function copyTeamTournamentImageToClipboard(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch (error) {
    console.error('Error copying team tournament image:', error);
    return false;
  }
}
