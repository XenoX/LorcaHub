import { forwardRef, useImperativeHandle } from 'react';
import html2canvas from 'html2canvas';
import { UserCardCollection } from '@/types/collection.types';
import { getProxiedImageUrl } from '@/utils/imageProxy';
import { useIsMobile } from '@/hooks/useIsMobile';

// Canvas dimensions - reduced on mobile to prevent crashes
const CANVAS_WIDTH_DESKTOP = 2400;
const CANVAS_WIDTH_MOBILE = 1200;

export type ListSortMode = 'type' | 'cost' | 'name' | 'number';

interface CollectionListImageExporterProps {
  cards: UserCardCollection[];
  language: string;
  listType: 'wishlist' | 'trade';
  title?: string;
  columns?: number;
  sortMode?: ListSortMode;
  sortReversed?: boolean;
  cropCards?: boolean;
  onExportComplete?: () => void;
}

export interface CollectionListImageExporterRef {
  exportImage: () => Promise<void>;
  generatePreview: () => Promise<string | null>;
  copyToClipboard: () => Promise<boolean>;
}

export const CollectionListImageExporter = forwardRef<CollectionListImageExporterRef, CollectionListImageExporterProps>(
  ({ cards, language, listType, title, columns = 6, sortMode = 'cost', sortReversed = false, cropCards = false, onExportComplete }, ref) => {
    const isMobile = useIsMobile(768);

    // Use reduced resolution on mobile to prevent memory crashes
    const canvasWidth = isMobile ? CANVAS_WIDTH_MOBILE : CANVAS_WIDTH_DESKTOP;
    const padding = isMobile ? 24 : 48;

    // Scale factor for mobile (0.5 = half size)
    const scale = isMobile ? 0.5 : 1;

    // Background color based on list type
    const getBackgroundStyle = () => {
      if (listType === 'wishlist') {
        return {
          background: 'linear-gradient(135deg, #DB277780, #9D174D60, #1F2937)',
        };
      }
      // trade
      return {
        background: 'linear-gradient(135deg, #10B98180, #047857, #1F2937)',
      };
    };

    // Card type order for sorting
    const TYPE_ORDER: Record<string, number> = {
      'CHARACTER': 1,
      'ACTION': 2,
      'ITEM': 3,
      'LOCATION': 4,
    };

    const getTranslation = (item: UserCardCollection) =>
      item.card.translations?.find(t => t.language === language) || item.card.translations?.[0];

    // Sort cards based on sortMode
    const sortedCards = [...cards].sort((a, b) => {
      const multiplier = sortReversed ? -1 : 1;

      if (sortMode === 'type') {
        const aTypeOrder = TYPE_ORDER[a.card.type] || 999;
        const bTypeOrder = TYPE_ORDER[b.card.type] || 999;
        if (aTypeOrder !== bTypeOrder) return (aTypeOrder - bTypeOrder) * multiplier;
        if (a.card.cost !== b.card.cost) return (a.card.cost - b.card.cost) * multiplier;
        const aName = getTranslation(a)?.fullName || '';
        const bName = getTranslation(b)?.fullName || '';
        return aName.localeCompare(bName) * multiplier;
      }
      if (sortMode === 'name') {
        const aName = getTranslation(a)?.fullName || '';
        const bName = getTranslation(b)?.fullName || '';
        return aName.localeCompare(bName) * multiplier;
      }
      if (sortMode === 'number') {
        const setCompare = a.card.setCode.localeCompare(b.card.setCode);
        if (setCompare !== 0) return setCompare * multiplier;
        return (a.card.number - b.card.number) * multiplier;
      }
      // Default: cost
      if (a.card.cost !== b.card.cost) return (a.card.cost - b.card.cost) * multiplier;
      const aName = getTranslation(a)?.fullName || '';
      const bName = getTranslation(b)?.fullName || '';
      return aName.localeCompare(bName) * multiplier;
    });

    // Helper to wait for images to load
    const waitForImages = async (element: HTMLElement) => {
      const images = element.querySelectorAll('img');
      const imageLoadPromises = Array.from(images).map((img) => {
        if (img.complete) {
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => resolve(undefined);
          setTimeout(() => resolve(undefined), 10000);
        });
      });
      await Promise.all(imageLoadPromises);
      await new Promise(resolve => setTimeout(resolve, 500));
    };

    // Helper to generate canvas
    const generateCanvas = async (): Promise<HTMLCanvasElement | null> => {
      const exportElement = document.getElementById('collection-list-export-preview');
      if (!exportElement) return null;

      await waitForImages(exportElement);

      return html2canvas(exportElement, {
        backgroundColor: null,
        useCORS: true,
        allowTaint: true,
        logging: false,
        scale: 1,
      } as any);
    };

    // Generate preview as data URL
    const generatePreview = async (): Promise<string | null> => {
      try {
        const canvas = await generateCanvas();
        if (!canvas) return null;
        return canvas.toDataURL('image/png');
      } catch (error) {
        console.error('Error generating preview:', error);
        return null;
      }
    };

    // Copy image to clipboard
    const copyToClipboard = async (): Promise<boolean> => {
      try {
        const canvas = await generateCanvas();
        if (!canvas) return false;

        return new Promise((resolve) => {
          canvas.toBlob(async (blob) => {
            if (blob) {
              try {
                await navigator.clipboard.write([
                  new ClipboardItem({ 'image/png': blob })
                ]);
                resolve(true);
              } catch (err) {
                console.error('Failed to copy to clipboard:', err);
                resolve(false);
              }
            } else {
              resolve(false);
            }
          }, 'image/png');
        });
      } catch (error) {
        console.error('Error copying to clipboard:', error);
        return false;
      }
    };

    const handleExport = async () => {
      try {
        const canvas = await generateCanvas();
        if (!canvas) return;

        // Convert to blob and download
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const filename = listType === 'wishlist' ? 'wishlist' : 'trade_list';
            link.download = `${filename}_${new Date().toISOString().split('T')[0]}.png`;
            link.click();
            URL.revokeObjectURL(url);
            onExportComplete?.();
          }
        });
      } catch (error) {
        console.error('Error exporting collection list image:', error);
      }
    };

    // Expose functions to parent
    useImperativeHandle(ref, () => ({
      exportImage: handleExport,
      generatePreview,
      copyToClipboard,
    }));

    // Clamp columns for badge view
    const clampedColumns = Math.min(8, Math.max(4, columns));

    return (
      <div
        id="collection-list-export-preview"
        className="fixed -left-[9999px] top-0"
        style={{ width: `${canvasWidth}px` }}
      >
        {/* Background gradient layer */}
        <div className="absolute inset-0" style={getBackgroundStyle()}></div>

        {/* Watermark logo */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ opacity: 0.08 }}
        >
          <img
            src="/lorcahub_logo.svg"
            alt=""
            style={{
              width: '60%',
              height: 'auto',
              maxWidth: `${1200 * scale}px`,
            }}
          />
        </div>

        {/* Content layer */}
        <div className="relative" style={{ padding: `${padding}px` }}>
          {/* Title */}
          {title && (
            <div style={{ marginBottom: `${64 * scale}px` }}>
              <h1
                className="font-bold text-white"
                style={{
                  fontSize: `${72 * scale}px`,
                  textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                }}
              >
                {title}
              </h1>
            </div>
          )}

          {/* Cards grid - badge view */}
          <div
            className="grid gap-6"
            style={{ gridTemplateColumns: `repeat(${clampedColumns}, minmax(0, 1fr))` }}
          >
            {sortedCards.map((item) => {
              const translation = item.card.translations?.find(t => t.language === language) || item.card.translations?.[0];
              const originalImageUrl = translation?.imageUrl || item.card.imageUrl;
              const imageUrl = getProxiedImageUrl(originalImageUrl, true);
              const cardName = translation?.fullName || translation?.name || 'Card';

              // Get quantities based on list type
              const normalQty = listType === 'wishlist' ? item.wishQuantity : item.tradeQuantity;
              const foilQty = listType === 'wishlist' ? item.wishFoilQuantity : item.tradeFoilQuantity;

              return (
                <div key={item.id} className="relative">
                  <div className="relative w-full overflow-hidden rounded-xl shadow-lg" style={{ paddingTop: cropCards ? '88%' : '140%' }}>
                    <img
                      src={imageUrl}
                      alt={cardName}
                      className="absolute top-0 left-0 w-full"
                      style={cropCards ? {
                        height: '159%',
                        objectFit: 'cover',
                        objectPosition: 'top',
                        imageRendering: 'auto',
                      } : { imageRendering: 'auto' }}
                    />
                  </div>

                  {/* Quantity badges - top right */}
                  <div
                    className="absolute shadow-lg flex items-center"
                    style={{
                      top: `${-20 * scale}px`,
                      right: `${-8 * scale}px`,
                      gap: `${4 * scale}px`,
                    }}
                  >
                    {/* Normal quantity badge (black background) - only if card has non-foil */}
                    {item.card.hasNonFoil && (
                      <div
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.85)',
                          borderRadius: `${12 * scale}px`,
                          padding: `${2 * scale}px ${24 * scale}px ${44 * scale}px`,
                        }}
                      >
                        <span
                          className="text-white font-bold"
                          style={{ fontSize: `${64 * scale}px`, lineHeight: 1 }}
                        >
                          {normalQty}
                        </span>
                      </div>
                    )}

                    {/* Foil quantity badge (gradient background) - only if card has foil */}
                    {item.card.hasFoil && (
                      <div
                        style={{
                          background: 'linear-gradient(to right, #A855F7, #3B82F6, #10B981)',
                          borderRadius: `${12 * scale}px`,
                          padding: `${2 * scale}px ${24 * scale}px ${44 * scale}px`,
                        }}
                      >
                        <span
                          className="text-white font-bold"
                          style={{ fontSize: `${64 * scale}px`, lineHeight: 1 }}
                        >
                          {foilQty}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);

CollectionListImageExporter.displayName = 'CollectionListImageExporter';
