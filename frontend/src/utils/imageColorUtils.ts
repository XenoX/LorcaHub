/**
 * Extract the dominant edge color from an image
 * Useful for detecting background color of logos without transparent backgrounds
 */
export function extractEdgeColor(imageUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // Sample pixels from corners and edges
        const samplePoints = [
          { x: 0, y: 0 },
          { x: img.width - 1, y: 0 },
          { x: 0, y: img.height - 1 },
          { x: img.width - 1, y: img.height - 1 },
          { x: Math.floor(img.width / 2), y: 0 },
          { x: Math.floor(img.width / 2), y: img.height - 1 },
          { x: 0, y: Math.floor(img.height / 2) },
          { x: img.width - 1, y: Math.floor(img.height / 2) },
        ];

        const colors: { r: number; g: number; b: number; a: number }[] = [];

        for (const point of samplePoints) {
          const pixel = ctx.getImageData(point.x, point.y, 1, 1).data;
          colors.push({ r: pixel[0], g: pixel[1], b: pixel[2], a: pixel[3] });
        }

        // Check if most edge pixels are transparent (alpha < 128)
        const transparentCount = colors.filter(c => c.a < 128).length;
        if (transparentCount > colors.length / 2) {
          // Logo has transparent background
          resolve(null);
          return;
        }

        // Find the most common non-transparent color (average all edge colors)
        const validColors = colors.filter(c => c.a >= 128);
        if (validColors.length === 0) {
          resolve(null);
          return;
        }

        // Average the colors for a more accurate result
        let avgR = Math.round(validColors.reduce((sum, c) => sum + c.r, 0) / validColors.length);
        let avgG = Math.round(validColors.reduce((sum, c) => sum + c.g, 0) / validColors.length);
        let avgB = Math.round(validColors.reduce((sum, c) => sum + c.b, 0) / validColors.length);

        // Snap very dark colors to pure black (threshold: 25)
        if (avgR <= 25 && avgG <= 25 && avgB <= 25) {
          avgR = 0;
          avgG = 0;
          avgB = 0;
        }

        // Darken very bright colors to reduce eye strain (threshold: 200)
        if (avgR >= 200 && avgG >= 200 && avgB >= 200) {
          avgR = Math.round(avgR * 0.15);
          avgG = Math.round(avgG * 0.15);
          avgB = Math.round(avgB * 0.15);
        }

        resolve(`rgb(${avgR}, ${avgG}, ${avgB})`)
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      resolve(null);
    };

    img.src = imageUrl;
  });
}
