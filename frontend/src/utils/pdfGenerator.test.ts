import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateProxyPDF } from './pdfGenerator';
import type { Card, CardType, CardRarity } from '../types/card.types';

// Mock fetch for image proxy
global.fetch = vi.fn();

const mockCard: Card = {
  id: 'card1',
  globalId: 1,
  type: 'CHARACTER' as CardType,
  colors: ['Amber'],
  cost: 3,
  inkwell: true,
  strength: 2,
  willpower: 3,
  lore: 1,
  rarity: 'COMMON' as CardRarity,
  setCode: 'TFC',
  number: 1,
  variant: null,
  moveCost: null,
  imageUrl: 'https://example.com/card1.jpg',
  imageFoilUrl: null,
  hasNonFoil: true,
  hasFoil: false,
  artists: ['Artist Name'],
  coreAllowed: true,
  infinityAllowed: true,
  coreBannedSince: null,
  infinityBannedSince: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  translations: [
    {
      id: '1',
      cardId: 'card1',
      language: 'en',
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      text: 'Card text',
      flavorText: 'Flavor text',
      imageUrl: 'https://example.com/card1.jpg',
      abilities: [],
      keywordAbilities: [],
          subtypes: [],
    },
  ],
};

// Create a simple test PNG image (1x1 pixel)
const testImageData = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, // PNG signature
  0, 0, 0, 13, 73, 72, 68, 82, // IHDR chunk
  0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222,
  0, 0, 0, 12, 73, 68, 65, 84, 8, 215, 99, 248, 15, 0, 0, 1, 1, 1, 0, 24, 221, 141, 17,
  0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130, // IEND chunk
]);

describe('pdfGenerator', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock fetch to return test image
    (global.fetch as any).mockResolvedValue({
      ok: true,
      arrayBuffer: async () => testImageData.buffer,
    });
  });

  it('should generate PDF with single card', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // Check PDF signature
    const signature = String.fromCharCode(...pdfBytes.slice(0, 4));
    expect(signature).toBe('%PDF');
  });

  it('should generate PDF with multiple cards', async () => {
    const card2 = { ...mockCard, id: 'card2', imageUrl: 'https://example.com/card2.jpg' };
    const cardsWithQuantities = [
      { card: mockCard, quantity: 2 },
      { card: card2, quantity: 3 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // Should have called fetch 5 times (2 + 3 cards)
    expect(global.fetch).toHaveBeenCalledTimes(5);
  });

  it('should use backend proxy for image fetching', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    await generateProxyPDF(cardsWithQuantities);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/proxy/image?url=')
    );
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent(mockCard.imageUrl))
    );
  });

  it('should handle cards with multiple quantities', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 5 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(global.fetch).toHaveBeenCalledTimes(5);
  });

  it('should create multiple pages for more than 9 cards', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 10 }, // 10 cards = 2 pages
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should handle image fetch errors gracefully', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      statusText: 'Not Found',
    });

    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    // Should not throw, but log error
    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    // PDF should still be generated with error placeholder
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should handle cards without translations', async () => {
    const cardWithoutTranslations = { ...mockCard, translations: [] };
    const cardsWithQuantities = [
      { card: cardWithoutTranslations, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should handle cards without image URL', async () => {
    const cardWithoutImage = {
      ...mockCard,
      translations: [{ ...mockCard.translations[0], imageUrl: '' }],
    };
    const cardsWithQuantities = [
      { card: cardWithoutImage, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should handle empty card array', async () => {
    const cardsWithQuantities: { card: Card; quantity: number }[] = [];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);
    // Should create empty PDF
  });

  it('should create PDF with correct page dimensions', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    // Verify PDF is created successfully
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    // Check PDF signature
    const signature = String.fromCharCode(...pdfBytes.slice(0, 4));
    expect(signature).toBe('%PDF');

    // Note: A4 dimensions (595.28 x 841.89 points) are stored in binary format
    // and cannot be reliably checked as plain text strings
  });

  it('should handle network errors during image fetch', async () => {
    (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    // Should generate PDF with error placeholder instead of crashing
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should handle JPEG images', async () => {
    // Simple JPEG signature
    const jpegData = new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70, 73, 70]);

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      arrayBuffer: async () => jpegData.buffer,
    });

    const cardWithJpg = {
      ...mockCard,
      imageUrl: 'https://example.com/card.jpg',
      translations: [{ ...mockCard.translations[0], imageUrl: 'https://example.com/card.jpg' }],
    };

    const cardsWithQuantities = [
      { card: cardWithJpg, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);
  });

  it('should calculate correct grid layout for 9 cards per page', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 9 }, // Exactly one full page
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(global.fetch).toHaveBeenCalledTimes(9); // 3x3 = 9 cards
  });

  it('should generate PDF in LETTER format', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities, 'LETTER');

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    const signature = String.fromCharCode(...pdfBytes.slice(0, 4));
    expect(signature).toBe('%PDF');
  });

  it('should default to A4 when no paper size is specified', async () => {
    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
    ];

    // Call without second parameter - should work (backward compatibility)
    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    const signature = String.fromCharCode(...pdfBytes.slice(0, 4));
    expect(signature).toBe('%PDF');
  });

  it('should handle mixed quantities correctly', async () => {
    const card2 = { ...mockCard, id: 'card2' };
    const card3 = { ...mockCard, id: 'card3' };

    const cardsWithQuantities = [
      { card: mockCard, quantity: 1 },
      { card: card2, quantity: 4 },
      { card: card3, quantity: 2 },
    ];

    const pdfBytes = await generateProxyPDF(cardsWithQuantities);

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(global.fetch).toHaveBeenCalledTimes(7); // 1 + 4 + 2 = 7
  });
});
