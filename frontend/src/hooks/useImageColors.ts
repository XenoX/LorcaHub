import { useState, useEffect } from 'react';

interface RGB {
  r: number;
  g: number;
  b: number;
}

function rgbToHex({ r, g, b }: RGB): string {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function colorDistance(a: RGB, b: RGB): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

function isNotGrayish(c: RGB): boolean {
  const max = Math.max(c.r, c.g, c.b);
  const min = Math.min(c.r, c.g, c.b);
  const brightness = (c.r + c.g + c.b) / 3;
  // Filter out very dark, very bright, and low saturation colors
  return brightness > 30 && brightness < 230 && (max - min) > 25;
}

/**
 * Extract the two dominant colors from an image URL using canvas sampling.
 * Returns [color1, color2] as hex strings, or null while loading / on error.
 */
export function useImageColors(imageUrl: string | null): [string, string] | null {
  const [colors, setColors] = useState<[string, string] | null>(null);

  useEffect(() => {
    if (!imageUrl) {
      setColors(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 40;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        // Collect colorful pixels
        const pixels: RGB[] = [];
        for (let i = 0; i < data.length; i += 4) {
          const px = { r: data[i], g: data[i + 1], b: data[i + 2] };
          if (isNotGrayish(px)) {
            pixels.push(px);
          }
        }

        if (pixels.length < 2) {
          // Not enough colorful pixels — fallback to most common pixels
          const allPixels: RGB[] = [];
          for (let i = 0; i < data.length; i += 4) {
            allPixels.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
          }
          if (allPixels.length >= 2) {
            setColors([rgbToHex(allPixels[0]), rgbToHex(allPixels[Math.floor(allPixels.length / 2)])]);
          }
          return;
        }

        // Simple k-means with k=2
        let c1 = pixels[0];
        let c2 = pixels[Math.floor(pixels.length / 2)];

        for (let iter = 0; iter < 10; iter++) {
          const group1: RGB[] = [];
          const group2: RGB[] = [];

          for (const px of pixels) {
            if (colorDistance(px, c1) < colorDistance(px, c2)) {
              group1.push(px);
            } else {
              group2.push(px);
            }
          }

          if (group1.length === 0 || group2.length === 0) break;

          const avg = (group: RGB[]): RGB => ({
            r: Math.round(group.reduce((s, p) => s + p.r, 0) / group.length),
            g: Math.round(group.reduce((s, p) => s + p.g, 0) / group.length),
            b: Math.round(group.reduce((s, p) => s + p.b, 0) / group.length),
          });

          c1 = avg(group1);
          c2 = avg(group2);
        }

        setColors([rgbToHex(c1), rgbToHex(c2)]);
      } catch {
        // Canvas tainted or other error — ignore
        setColors(null);
      }
    };

    img.onerror = () => setColors(null);
    img.src = imageUrl;
  }, [imageUrl]);

  return colors;
}
