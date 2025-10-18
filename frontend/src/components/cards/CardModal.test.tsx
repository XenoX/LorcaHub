import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardModal } from './CardModal';
import { Card, CardType, CardRarity } from '@/types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

const mockCard: Card = {
  id: 'card1',
  globalId: 1,
  setCode: 'TFC',
  number: 1,
  variant: null,
  type: CardType.CHARACTER,
  cost: 3,
  inkwell: true,
  colors: ['Ruby'],
  strength: 2,
  willpower: 3,
  lore: 2,
  moveCost: null,
  rarity: CardRarity.COMMON,
  imageUrl: 'http://example.com/card.jpg',
  imageFoilUrl: null,
  coreAllowed: true,
  coreBannedSince: null,
  infinityAllowed: true,
  infinityBannedSince: null,
  subtypes: [],
  artists: [],
  translations: [
    {
      id: 'trans1',
      cardId: 'card1',
      language: 'en',
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      text: 'Card text',
      flavorText: null,
      imageUrl: 'http://example.com/card-en.jpg',
    },
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('CardModal', () => {
  it('renders nothing when card is null', () => {
    const { container } = renderWithLanguage(
      <CardModal card={null} onClose={vi.fn()} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders card image when card is provided', () => {
    renderWithLanguage(
      <CardModal card={mockCard} onClose={vi.fn()} />
    );

    const image = screen.getByAltText('Mickey Mouse');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'http://example.com/card-en.jpg');
  });

  it('uses card imageUrl when translation imageUrl is not available', () => {
    const cardWithoutTranslationImage = {
      ...mockCard,
      translations: [
        {
          ...mockCard.translations[0],
          imageUrl: '',
        },
      ],
    };

    renderWithLanguage(
      <CardModal card={cardWithoutTranslationImage} onClose={vi.fn()} />
    );

    const image = screen.getByAltText('Mickey Mouse');
    expect(image).toHaveAttribute('src', 'http://example.com/card.jpg');
  });

  it('renders close button', () => {
    renderWithLanguage(
      <CardModal card={mockCard} onClose={vi.fn()} />
    );

    const closeButton = screen.getByLabelText('Close');
    expect(closeButton).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardModal card={mockCard} onClose={handleClose} />
    );

    const closeButton = screen.getByLabelText('Close');
    await user.click(closeButton);

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when clicking backdrop', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <CardModal card={mockCard} onClose={handleClose} />
    );

    const backdrop = container.querySelector('.fixed.inset-0');
    if (backdrop) {
      await user.click(backdrop);
      expect(handleClose).toHaveBeenCalledTimes(1);
    }
  });

  it('does not call onClose when clicking on card image', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardModal card={mockCard} onClose={handleClose} />
    );

    const image = screen.getByAltText('Mickey Mouse');
    await user.click(image);

    expect(handleClose).not.toHaveBeenCalled();
  });

  it('does not render add card button when onAddCard is not provided', () => {
    renderWithLanguage(
      <CardModal card={mockCard} onClose={vi.fn()} />
    );

    expect(screen.queryByText('Add')).not.toBeInTheDocument();
  });

  it('renders add card button when onAddCard is provided', () => {
    renderWithLanguage(
      <CardModal card={mockCard} onClose={vi.fn()} onAddCard={vi.fn()} />
    );

    expect(screen.getByText('Add')).toBeInTheDocument();
  });

  it('calls onAddCard and onClose when add card button is clicked', async () => {
    const handleAddCard = vi.fn();
    const handleClose = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardModal card={mockCard} onClose={handleClose} onAddCard={handleAddCard} />
    );

    const addButton = screen.getByText('Add');
    await user.click(addButton);

    expect(handleAddCard).toHaveBeenCalledTimes(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('uses fallback name when translation name is not available', () => {
    const cardWithoutTranslation = {
      ...mockCard,
      translations: [],
    };

    renderWithLanguage(
      <CardModal card={cardWithoutTranslation} onClose={vi.fn()} />
    );

    expect(screen.getByAltText('Unknown Card')).toBeInTheDocument();
  });

  it('displays plus icon in add card button', () => {
    renderWithLanguage(
      <CardModal card={mockCard} onClose={vi.fn()} onAddCard={vi.fn()} />
    );

    expect(screen.getByText('+')).toBeInTheDocument();
  });
});
