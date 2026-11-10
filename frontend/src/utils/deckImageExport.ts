import html2canvas from 'html2canvas';

export const DECK_EXPORT_ELEMENT_ID = 'deck-export-preview';
const EXPORT_BACKGROUND = '#1F2937';
const IMAGE_LOAD_TIMEOUT_MS = 10000;

// Render the export at a higher resolution than the layout so card text stays readable
// (source card images are ~1468px wide, while a card in the layout is only ~250-400px wide)
const EXPORT_SCALE_DESKTOP = 2;
const EXPORT_SCALE_MOBILE = 1.5;
// Max canvas area in pixels; iOS Safari fails above ~16.7M pixels
const MAX_CANVAS_AREA_DESKTOP = 64_000_000;
const MAX_CANVAS_AREA_MOBILE = 16_000_000;
// Same breakpoint DeckImageExporter uses to switch to its reduced mobile layout
const MOBILE_LAYOUT_BREAKPOINT = 768;

/** Fixed scale (not the device pixel ratio), capped so very long decks don't exceed canvas limits */
function exportRenderScale(element: HTMLElement): number {
  const mobile = isMobileLikeDevice() || window.innerWidth < MOBILE_LAYOUT_BREAKPOINT;
  const targetScale = mobile ? EXPORT_SCALE_MOBILE : EXPORT_SCALE_DESKTOP;
  const maxArea = mobile ? MAX_CANVAS_AREA_MOBILE : MAX_CANVAS_AREA_DESKTOP;
  const layoutArea = element.offsetWidth * element.offsetHeight;
  return layoutArea > 0 ? Math.min(targetScale, Math.sqrt(maxArea / layoutArea)) : targetScale;
}

function waitForImages(element: HTMLElement): Promise<unknown> {
  const pending = Array.from(element.querySelectorAll('img'))
    .filter((img) => !img.complete)
    .map((img) => new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, IMAGE_LOAD_TIMEOUT_MS);
    }));
  return Promise.all(pending);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(`toBlob failed for ${type}`))),
      type,
      quality,
    );
  });
}

/**
 * Rasterize the hidden DeckImageExporter element.
 * Returns a PNG (preview / clipboard) and a JPEG (download / share) from the same capture,
 * so the download and share actions don't need to re-render or re-encode later.
 */
export async function captureDeckImage(): Promise<{ png: Blob; jpeg: Blob } | null> {
  const element = document.getElementById(DECK_EXPORT_ELEMENT_ID);
  if (!element) return null;

  await waitForImages(element);
  // Let the browser paint the freshly loaded images before html2canvas reads the layout
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const canvas = await html2canvas(element, {
    backgroundColor: EXPORT_BACKGROUND, // Opaque, so the JPEG has no black transparent areas
    useCORS: true,
    logging: false,
    scale: exportRenderScale(element),
  } as Parameters<typeof html2canvas>[1] & Record<string, unknown>); // @types/html2canvas 0.5 predates the 1.x options

  const [png, jpeg] = await Promise.all([
    canvasToBlob(canvas, 'image/png'),
    canvasToBlob(canvas, 'image/jpeg', 0.92),
  ]);
  return { png, jpeg };
}

export function deckImageFilename(deckName: string, suffix: string): string {
  const base = deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'deck';
  return `${base}_${suffix}_deck.jpg`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking synchronously can cancel the download in Safari/Firefox
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isMobileLikeDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    // iPadOS 13+ reports a Mac user agent but exposes touch points
    (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

export type SaveDeckImageResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Save the image. On mobile, `<a download>` can't prompt for a destination (Android drops the
 * file silently into Downloads, iOS opens it in a tab), so prefer the native share sheet and
 * let the user pick Photos / Files / another app.
 */
export async function saveDeckImage(blob: Blob, filename: string, title: string): Promise<SaveDeckImageResult> {
  if (isMobileLikeDevice() && typeof navigator.canShare === 'function') {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return 'shared';
      } catch (err) {
        // User dismissed the share sheet: not an error, and not a reason to force a download
        if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
        // Anything else (e.g. expired user activation) falls through to a plain download
      }
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}
