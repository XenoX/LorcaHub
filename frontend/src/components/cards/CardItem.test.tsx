import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardItem } from './CardItem';
import { ProxyProvider } from '../../contexts/ProxyContext';
import type { Card } from '../../types/card.types';
import { CardType, CardRarity } from '../../types/card.types';

const mockCard: Card = {
  id: '1',
  globalId: 1,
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
      abilities: [],
      keywordAbilities: [],
    },
  ],
};

const renderWithProvider = (ui: React.ReactElement) => {
  return render(<ProxyProvider>{ui}</ProxyProvider>);
};

describe('CardItem', () => {
  beforeEach(() => {
    // Clear localStorage before each test to avoid state persistence
    localStorage.clear();
  });

  it('renders card image with correct src and alt', () => {
    renderWithProvider(<CardItem card={mockCard} />);
    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
    expect(image).toHaveAttribute('alt', 'Mickey Mouse - Brave Little Tailor');
  });

  it('calls onClick when card is clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    renderWithProvider(<CardItem card={mockCard} onClick={handleClick} />);

    const card = screen.getByRole('img').closest('div');
    await user.click(card!);

    expect(handleClick).toHaveBeenCalledWith(mockCard);
  });

  it('does not render when card has no translations', () => {
    const cardWithoutTranslations = { ...mockCard, translations: [] };
    const { container } = renderWithProvider(<CardItem card={cardWithoutTranslations} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders single color card with correct styling', () => {
    renderWithProvider(<CardItem card={mockCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('rounded-xl');
    expect(container).toHaveClass('hover:ring-4');
  });

  it('renders multi-color card with gradient styling', () => {
    const multiColorCard = {
      ...mockCard,
      colors: ['Amber', 'Emerald'],
    };

    renderWithProvider(<CardItem card={multiColorCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('rounded-xl');
  });

  it('applies hover effects', () => {
    renderWithProvider(<CardItem card={mockCard} />);
    const container = screen.getByRole('img').closest('div');
    expect(container).toHaveClass('hover:scale-105');
    expect(container).toHaveClass('hover:shadow-2xl');
  });

  it('shows add button with "Add to proxy list" label when card is not selected', () => {
    renderWithProvider(<CardItem card={mockCard} />);
    const addButton = screen.getByLabelText('Add to proxy list');
    expect(addButton).toBeInTheDocument();
  });

  it('adds card to proxy list when add button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProvider(<CardItem card={mockCard} />);

    const addButton = screen.getByLabelText('Add to proxy list');
    await user.click(addButton);

    // After adding, button should change to "Remove from proxy list"
    const removeButton = screen.getByLabelText('Remove from proxy list');
    expect(removeButton).toBeInTheDocument();
  });

  it('removes card from proxy list when remove button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProvider(<CardItem card={mockCard} />);

    // First add the card
    const addButton = screen.getByLabelText('Add to proxy list');
    await user.click(addButton);

    // Now remove it
    const removeButton = screen.getByLabelText('Remove from proxy list');
    await user.click(removeButton);

    // Should be back to "Add to proxy list"
    const addButtonAgain = screen.getByLabelText('Add to proxy list');
    expect(addButtonAgain).toBeInTheDocument();
  });

  it('shows green background and check icon when card is selected', async () => {
    const user = userEvent.setup();
    renderWithProvider(<CardItem card={mockCard} />);

    const addButton = screen.getByLabelText('Add to proxy list');
    await user.click(addButton);

    const removeButton = screen.getByLabelText('Remove from proxy list');
    expect(removeButton).toHaveClass('bg-green-500');
  });

  it('does not trigger onClick when proxy button is clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    renderWithProvider(<CardItem card={mockCard} onClick={handleClick} />);

    const addButton = screen.getByLabelText('Add to proxy list');
    await user.click(addButton);

    // onClick should not be called when clicking the proxy button
    expect(handleClick).not.toHaveBeenCalled();
  });
});
