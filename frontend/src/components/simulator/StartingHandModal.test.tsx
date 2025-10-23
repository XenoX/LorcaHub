import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { StartingHandModal } from './StartingHandModal';
import type { CardInGame } from '@/types/simulator.types';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        startingHandTitle: 'Starting Hand',
        startingHandDescription: 'Choose how you want to start your game simulation.',
        classicMode: 'Classic Mode',
        classicModeDescription: 'Draw 7 random cards, then mulligan if needed',
        manualMode: 'Manual Selection',
        manualModeDescription: 'Choose exactly 7 cards from your deck',
        selectStartingHand: 'Select Your Starting Hand',
        selectExactly7Cards: 'Select exactly 7 cards from your deck.',
        selected: 'selected',
        confirmSelection: 'Confirm Selection',
        back: 'Back',
      },
    },
    language: 'en',
  }),
}));

describe('StartingHandModal', () => {
  const createTestMockCard = (id: number): CardInGame => ({
    instanceId: `card-${id}`,
    deckCardId: `deck-card-${id}`,
    card: createMockCard({
      globalId: id,
      imageUrl: `https://example.com/card${id}.jpg`,
      cost: id,
      inkwell: true,
      type: CardType.CHARACTER,
      rarity: CardRarity.COMMON,
      colors: ['Amber'],
      translations: [
        createMockCardTranslation({
          language: 'en',
          name: `Card ${id}`,
          fullName: `Card ${id} - Hero`,
          version: 'Hero',
          imageUrl: `https://example.com/card${id}.jpg`,
        }),
      ],
    }),
  });

  const mockCards = Array.from({ length: 10 }, (_, i) => createTestMockCard(i + 1));

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <StartingHandModal isOpen={false} allCards={mockCards} onComplete={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal when isOpen is true', () => {
    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    expect(screen.getByText('Starting Hand')).toBeInTheDocument();
  });

  it('shows mode selection by default', () => {
    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    expect(screen.getByText(/Classic Mode/)).toBeInTheDocument();
    expect(screen.getByText(/Manual Selection/)).toBeInTheDocument();
  });

  it('calls onComplete with "classic" when classic mode is selected', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={onComplete} />);

    const classicButton = screen.getByRole('button', { name: /classic mode/i });
    await user.click(classicButton);

    expect(onComplete).toHaveBeenCalledWith('classic');
  });

  it('switches to manual selection mode when manual button is clicked', async () => {
    const user = userEvent.setup();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    // Should now show card selection interface
    expect(screen.getByText('Select Your Starting Hand')).toBeInTheDocument();
  });

  it('allows selecting cards in manual mode', async () => {
    const user = userEvent.setup();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    // Enter manual mode
    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    // Select a card
    const card1 = screen.getByAltText('Card 1 - Hero');
    await user.click(card1);

    expect(screen.getByText(/1\/7 selected/)).toBeInTheDocument();
  });

  it('limits selection to 7 cards', async () => {
    const user = userEvent.setup();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    // Enter manual mode
    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    // Try to select 8 cards
    for (let i = 1; i <= 8; i++) {
      const card = screen.getByAltText(`Card ${i} - Hero`);
      await user.click(card);
    }

    // Should only have 7 selected
    expect(screen.getByText(/7 selected/)).toBeInTheDocument();
  });

  it('disables confirm button until 7 cards are selected', async () => {
    const user = userEvent.setup();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    // Enter manual mode
    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    const confirmButton = screen.getByRole('button', { name: /confirm selection/i });
    expect(confirmButton).toBeDisabled();

    // Select 7 cards
    for (let i = 1; i <= 7; i++) {
      const card = screen.getByAltText(`Card ${i} - Hero`);
      await user.click(card);
    }

    expect(confirmButton).toBeEnabled();
  });

  it('calls onComplete with "manual" and selected cards when confirmed', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={onComplete} />);

    // Enter manual mode
    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    // Select 7 cards
    for (let i = 1; i <= 7; i++) {
      const card = screen.getByAltText(`Card ${i} - Hero`);
      await user.click(card);
    }

    const confirmButton = screen.getByRole('button', { name: /confirm selection/i });
    await user.click(confirmButton);

    expect(onComplete).toHaveBeenCalledWith('manual', expect.arrayContaining([
      expect.objectContaining({ instanceId: 'card-1' }),
      expect.objectContaining({ instanceId: 'card-2' }),
      expect.objectContaining({ instanceId: 'card-3' }),
      expect.objectContaining({ instanceId: 'card-4' }),
      expect.objectContaining({ instanceId: 'card-5' }),
      expect.objectContaining({ instanceId: 'card-6' }),
      expect.objectContaining({ instanceId: 'card-7' }),
    ]));
  });

  it('allows deselecting cards', async () => {
    const user = userEvent.setup();

    render(<StartingHandModal isOpen={true} allCards={mockCards} onComplete={vi.fn()} />);

    // Enter manual mode
    const manualButton = screen.getByRole('button', { name: /manual selection/i });
    await user.click(manualButton);

    // Select a card
    const card1 = screen.getByAltText('Card 1 - Hero');
    await user.click(card1);
    expect(screen.getByText(/1\/7 selected/)).toBeInTheDocument();

    // Deselect the card
    await user.click(card1);
    expect(screen.getByText(/0\/7 selected/)).toBeInTheDocument();
  });
});
