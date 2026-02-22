import { useState, useEffect, useCallback } from 'react';
import html2canvas from 'html2canvas';
import type { Team } from '../../types/team.types';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
import { MapPin, Users } from 'lucide-react';
import { getProxiedImageUrl } from '../../utils/imageProxy';
import { sanitizeHtml } from '../../utils/sanitizeHtml';

const CANVAS_WIDTH = 800;

interface TeamImageExporterProps {
  team: Team;
  language: string;
  onPreviewGenerated?: (previewUrl: string, blob: Blob) => void;
}

// Helper to get full URL for team logo (handles local paths)
function getTeamLogoUrl(logoUrl: string | null | undefined): string {
  if (!logoUrl) return '';
  // Handle local paths by prepending API URL
  if (logoUrl.startsWith('/uploads/') || logoUrl.startsWith('/team-assets/')) {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${logoUrl}`;
  }
  return getProxiedImageUrl(logoUrl);
}

// Convert ISO 3166-1 alpha-2 country code to flag emoji
function getCountryFlag(countryCode: string): string {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function TeamImageExporter({
  team,
  language,
  onPreviewGenerated,
}: TeamImageExporterProps) {
  const [isReady, setIsReady] = useState(false);
  const t = translations[language as Language] || translations.fr;

  // Set ready after mount
  useEffect(() => {
    setIsReady(true);
  }, []);

  // Generate preview when ready
  const generatePreview = useCallback(async () => {
    const exportElement = document.getElementById('team-export-preview');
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

  const memberCount = team._count?.members || team.members?.length || 0;

  return (
    <div
      id="team-export-preview"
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
          minHeight: 500,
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
            background: `radial-gradient(circle, #8B5CF630 0%, transparent 70%)`,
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
            background: `radial-gradient(circle, #EC489920 0%, transparent 70%)`,
            borderRadius: '50%',
          }}
        />

        {/* Background team logo */}
        {team.logoUrl && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 600,
              height: 600,
              opacity: 0.08,
            }}
          >
            <img
              src={getTeamLogoUrl(team.logoUrl)}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
              crossOrigin="anonymous"
            />
          </div>
        )}

        {/* Content */}
        <div style={{ padding: 40, position: 'relative', zIndex: 1 }}>
          {/* Header with Logo and Name */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
            {/* Team Logo */}
            <div
              style={{
                width: 120,
                height: 120,
                borderRadius: 24,
                overflow: 'hidden',
                background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '4px solid rgba(255,255,255,0.2)',
              }}
            >
              {team.logoUrl ? (
                <img
                  src={getTeamLogoUrl(team.logoUrl)}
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
                    fontSize: 48,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                  }}
                >
                  {team.tag.slice(0, 2)}
                </span>
              )}
            </div>

            {/* Team Name and Tag */}
            <div style={{ marginLeft: 24, flex: 1 }}>
              <div
                style={{
                  color: 'rgba(255,255,255,0.6)',
                  fontSize: 24,
                  fontWeight: 600,
                  marginBottom: 4,
                  position: 'relative',
                  top: -14,
                }}
              >
                [{team.tag}
                {team.tagNumber && team.tagNumber > 1 ? `#${team.tagNumber}` : ''}]
              </div>
              <h1
                style={{
                  color: '#FCD34D',
                  fontSize: 34,
                  fontWeight: 800,
                  margin: 0,
                  lineHeight: 1.2,
                  textShadow: '0 2px 20px rgba(0,0,0,0.3)',
                  position: 'relative',
                  top: -14,
                }}
              >
                {team.name}
              </h1>
            </div>
          </div>

          {/* Short Description */}
          {team.shortDescription && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.2) 100%)',
                borderRadius: 16,
                padding: 20,
                marginBottom: 24,
                border: '1px solid rgba(255,255,255,0.15)',
              }}
            >
              <p
                style={{
                  color: 'rgba(255,255,255,0.9)',
                  fontSize: 20,
                  fontWeight: 500,
                  margin: 0,
                  lineHeight: 1.5,
                  position: 'relative',
                  top: -8,
                }}
              >
                {team.shortDescription}
              </p>
            </div>
          )}

          {/* Info Row: Location, Members, Recruiting */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 32,
            }}
          >
            {/* Location */}
            {team.location && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(249,115,22,0.5) 0%, rgba(234,88,12,0.4) 100%)',
                  borderRadius: 12,
                  padding: '8px 20px 12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  border: '1px solid rgba(249,115,22,0.5)',
                }}
              >
                <MapPin style={{ width: 24, height: 24, color: '#FDBA74' }} />
                <span style={{ color: '#FDBA74', fontSize: 18, fontWeight: 600, position: 'relative', top: -8 }}>
                  {team.countryCode && `${getCountryFlag(team.countryCode)} `}
                  {team.location}
                </span>
              </div>
            )}

            {/* Members count */}
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(59,130,246,0.5) 0%, rgba(37,99,235,0.4) 100%)',
                borderRadius: 12,
                padding: '8px 20px 12px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                border: '1px solid rgba(59,130,246,0.5)',
              }}
            >
              <Users style={{ width: 24, height: 24, color: '#93C5FD' }} />
              <span style={{ color: '#93C5FD', fontSize: 18, fontWeight: 600, position: 'relative', top: -8 }}>
                {memberCount} {memberCount > 1 ? t.teams.members : t.teams.member}
              </span>
            </div>

            {/* Recruiting badge */}
            {team.isRecruiting && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(34,197,94,0.5) 0%, rgba(22,163,74,0.4) 100%)',
                  borderRadius: 12,
                  padding: '8px 20px 12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  border: '1px solid rgba(34,197,94,0.5)',
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: '#22C55E',
                    boxShadow: '0 0 8px #22C55E',
                  }}
                />
                <span style={{ color: '#86EFAC', fontSize: 18, fontWeight: 600, position: 'relative', top: -8 }}>
                  {t.teams.recruiting}
                </span>
              </div>
            )}
          </div>

          {/* Description Section */}
          {team.description && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.2) 100%)',
                borderRadius: 16,
                padding: '4px 20px 20px 20px',
                marginBottom: 32,
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div
                style={{
                  color: 'rgba(255,255,255,0.85)',
                  fontSize: 16,
                  lineHeight: 1.6,
                }}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(team.description) }}
              />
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
export function downloadTeamImage(blob: Blob, teamName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${teamName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_team.png`;
  link.click();
  URL.revokeObjectURL(url);
}

// Utility function to copy blob to clipboard
export async function copyTeamImageToClipboard(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch (error) {
    console.error('Error copying team image:', error);
    return false;
  }
}
