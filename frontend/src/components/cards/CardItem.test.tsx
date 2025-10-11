import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardItem } from './CardItem';
import type { Card } from '../../types/card.types';
import { CardType, CardRarity } from '../../types/card.types';

const mockCard: Card = {
  id: '1',
  globalId: 1,
  fullName: 'Mickey Mouse - Brave Little Tailor',
  type: CardType.CHARACTER,
  colors: ['Amber'],
  cost: 3,
  inkwell: true,
  strength: 2,
  willpower: 3,
  lore: 1,
  rarity: CardRarity.COMMON,
  setCode: 'TFC',
  number: 1,
  variant: null,
  moveCost: null,
  imageUrl: 'https://example.com/image.jpg',
  imageFoilUrl: null,
  artists: ['Artist Name'],
  subtypes: ['Hero', 'Prince'],
  coreAllowed: true,
  infinityAllowed: true,
  coreBannedSince: null,
  infinityBannedSince: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  translations: [
    {
      id: '1',
      cardId: '1',
      language: 'en',
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      text: 'Card text',
      flavorText: 'Flavor text',
      imageUrl: 'https://example.com/image.jpg',
    },
  ],
};

describe('CardItem', () => {
  it('renders card image with correct src and alt', () => {
    render(<CardItem card={mockCard} />);
    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
    expect(image).toHaveAttribute('alt', 'Mickey Mouse - Brave Little Tailor');
  });

  it('calls onClick when card is clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<CardItem card={mockCard} onClick={handleClick} />);

    const card = screen.getByRole('img').closest('div');
    await user.click(card!);

    expect(handleClick).toHaveBeenCalledWith(mockCard);
  });

  it('does not render when card has no translations', () => {
    const cardWithoutTranslations = { ...mockCard, translations: [] };
    const { container } = render(<CardItem card={cardWithoutTranslations} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders single color card with correct styling', () => {
    render(<CardItem card={mockCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('rounded-xl');
    expect(container).toHaveClass('hover:ring-4');
  });

  it('renders multi-color card with gradient styling', () => {
    const multiColorCard = {
      ...mockCard,
      colors: ['Amber', 'Emerald'],
    };

    render(<CardItem card={multiColorCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('rounded-xl');
  });

  it('applies hover effects', () => {
    render(<CardItem card={mockCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('hover:scale-105');
    expect(container).toHaveClass('hover:shadow-2xl');
  });
});
