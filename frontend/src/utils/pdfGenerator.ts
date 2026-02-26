import { PDFDocument, rgb } from 'pdf-lib';
import type { Card } from '../types/card.types';

interface CardWithQuantity {
  card: Card;
  quantity: number;
}

export type PaperSize = 'A4' | 'LETTER';

// Card dimensions in points (63x88mm)
const CARD_WIDTH = 178.58; // 63mm
const CARD_HEIGHT = 249.45; // 88mm

// Spacing between cards in points (minimal gap for easier cutting)
const SPACING = 0.5;

// Calculate how many cards fit in a 3x3 grid
const CARDS_PER_ROW = 3;
const CARDS_PER_COLUMN = 3;
const CARDS_PER_PAGE = CARDS_PER_ROW * CARDS_PER_COLUMN;

// Grid dimensions (same for all paper sizes)
const TOTAL_GRID_WIDTH = CARDS_PER_ROW * CARD_WIDTH + (CARDS_PER_ROW - 1) * SPACING;
const TOTAL_GRID_HEIGHT = CARDS_PER_COLUMN * CARD_HEIGHT + (CARDS_PER_COLUMN - 1) * SPACING;

function getPageLayout(paperSize: PaperSize) {
  const width = paperSize === 'LETTER' ? 612 : 595.28;
  const height = paperSize === 'LETTER' ? 792 : 841.89;
  return {
    width,
    height,
    marginX: (width - TOTAL_GRID_WIDTH) / 2,
    marginY: (height - TOTAL_GRID_HEIGHT) / 2,
  };
}

/**
 * Fetch image from URL and return as ArrayBuffer
 * Uses backend proxy to avoid CORS issues
 */
async function fetchImageAsArrayBuffer(url: string): Promise<ArrayBuffer> {
  try {
    // Use backend proxy to fetch image (avoids CORS issues)
    const proxyUrl = `/api/proxy/image?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    return await response.arrayBuffer();
  } catch (error) {
    console.error('Error fetching image:', url, error);
    throw error;
  }
}

/**
 * Generate a PDF with proxy cards
 * @param cardsWithQuantities Array of cards with their quantities
 * @param paperSize Paper size format ('A4' or 'LETTER')
 * @returns PDF as Uint8Array
 */
export async function generateProxyPDF(
  cardsWithQuantities: CardWithQuantity[],
  paperSize: PaperSize = 'A4'
): Promise<Uint8Array> {
  const layout = getPageLayout(paperSize);

  // Create a new PDF document
  const pdfDoc = await PDFDocument.create();

  // Flatten the cards array based on quantities
  const allCards: Card[] = [];
  for (const { card, quantity } of cardsWithQuantities) {
    for (let i = 0; i < quantity; i++) {
      allCards.push(card);
    }
  }

  // Calculate number of pages needed
  const totalPages = Math.ceil(allCards.length / CARDS_PER_PAGE);

  // Process each page
  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    const page = pdfDoc.addPage([layout.width, layout.height]);

    // Get cards for this page
    const startIndex = pageIndex * CARDS_PER_PAGE;
    const endIndex = Math.min(startIndex + CARDS_PER_PAGE, allCards.length);
    const pageCards = allCards.slice(startIndex, endIndex);

    // Place cards in a 3x3 grid
    for (let i = 0; i < pageCards.length; i++) {
      const card = pageCards[i];
      const row = Math.floor(i / CARDS_PER_ROW);
      const col = i % CARDS_PER_ROW;

      // Calculate position (Y is inverted in PDF coordinates)
      const x = layout.marginX + col * (CARD_WIDTH + SPACING);
      const y = layout.height - layout.marginY - (row + 1) * CARD_HEIGHT - row * SPACING;

      try {
        // Get the image URL from the first translation
        const translation = card.translations && card.translations.length > 0
          ? card.translations[0]
          : null;

        if (!translation || !translation.imageUrl) {
          console.warn(`No image URL found for card ${card.id}`);
          continue;
        }

        // Fetch the image
        const imageBytes = await fetchImageAsArrayBuffer(translation.imageUrl);

        // Determine image type and embed
        let image;
        const imageUrl = translation.imageUrl.toLowerCase();
        if (imageUrl.endsWith('.png')) {
          image = await pdfDoc.embedPng(imageBytes);
        } else if (imageUrl.endsWith('.jpg') || imageUrl.endsWith('.jpeg')) {
          image = await pdfDoc.embedJpg(imageBytes);
        } else {
          // Try PNG first, then JPG
          try {
            image = await pdfDoc.embedPng(imageBytes);
          } catch {
            image = await pdfDoc.embedJpg(imageBytes);
          }
        }

        // Get image dimensions
        const imageDims = image.scale(1);

        // Calculate scaling to fit card dimensions while maintaining aspect ratio
        const scaleX = CARD_WIDTH / imageDims.width;
        const scaleY = CARD_HEIGHT / imageDims.height;
        const scale = Math.min(scaleX, scaleY);

        const scaledWidth = imageDims.width * scale;
        const scaledHeight = imageDims.height * scale;

        // Center the image in the card area
        const imageX = x + (CARD_WIDTH - scaledWidth) / 2;
        const imageY = y + (CARD_HEIGHT - scaledHeight) / 2;

        // Draw the image
        page.drawImage(image, {
          x: imageX,
          y: imageY,
          width: scaledWidth,
          height: scaledHeight,
        });

        // Optional: Draw border around card for cutting guide
        page.drawRectangle({
          x,
          y,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          borderColor: rgb(0.7, 0.7, 0.7),
          borderWidth: 0.5,
        });

        // Add watermark (positioned between center-bottom and bottom-right to avoid copyright)
        const watermarkText = 'PROXY';
        const watermarkSize = 10;
        page.drawText(watermarkText, {
          x: x + CARD_WIDTH * 0.55, // 55% from left (between center and right)
          y: y + 5,
          size: watermarkSize,
          color: rgb(1, 1, 1),
          opacity: 0.3,
        });
      } catch (error) {
        console.error(`Error processing card ${card.id}:`, error);
        // Draw error placeholder
        page.drawRectangle({
          x,
          y,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          borderColor: rgb(1, 0, 0),
          borderWidth: 1,
          color: rgb(0.95, 0.95, 0.95),
        });

        page.drawText('Image Error', {
          x: x + 10,
          y: y + CARD_HEIGHT / 2,
          size: 12,
          color: rgb(1, 0, 0),
        });
      }
    }
  }

  // Serialize the PDF document to bytes
  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}
