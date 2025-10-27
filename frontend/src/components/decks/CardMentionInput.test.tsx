import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { CardMentionInput } from './CardMentionInput';
import { CardRarity, CardType } from '@/types/card.types';
import type { Card } from '@/types/card.types';

// Mock cardService
vi.mock('@/services/cardService', () => ({
  cardService: {
    searchCards: vi.fn(),
  },
}));

// Mock cards data (currently unused but kept for future test expansion)
const mockCards: Card[] = [
  {
    id: 'card-1',
    globalId: 1,
    setCode: 'TFC',
    number: 1,
    variant: null,
    type: CardType.CHARACTER,
    cost: 3,
    inkwell: true,
    colors: ['Amber'],
    strength: 2,
    willpower: 3,
    lore: 1,
    moveCost: null,
    rarity: CardRarity.RARE,
    imageUrl: 'https://example.com/mickey.jpg',
    imageFoilUrl: null,
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes: ['Hero', 'Prince'],
    artists: ['Artist Name'],
    createdAt: new Date(),
    updatedAt: new Date(),
    translations: [
      {
        id: 'trans-1',
        cardId: 'card-1',
        language: 'en',
        name: 'Mickey Mouse',
        version: 'Brave Little Tailor',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        text: 'Card text',
        flavorText: 'Flavor text',
        imageUrl: 'https://example.com/mickey.jpg',
        abilities: [],
        keywordAbilities: [],
      },
    ],
  },
];

// Use mockCards in future tests
void mockCards;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider defaultLanguage="en">{children}</LanguageProvider>
    </QueryClientProvider>
  );
};

describe('CardMentionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders textarea with provided value', () => {
    const handleChange = vi.fn();
    render(
      <CardMentionInput value="Test description" onChange={handleChange} />,
      { wrapper: createWrapper() }
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveValue('Test description');
  });

  it('renders textarea with placeholder', () => {
    const handleChange = vi.fn();
    render(
      <CardMentionInput
        value=""
        onChange={handleChange}
        placeholder="Enter description"
      />,
      { wrapper: createWrapper() }
    );

    const textarea = screen.getByPlaceholderText('Enter description');
    expect(textarea).toBeInTheDocument();
  });

  it('calls onChange when text is typed', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    render(<CardMentionInput value="" onChange={handleChange} />, {
      wrapper: createWrapper(),
    });

    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Hello');

    expect(handleChange).toHaveBeenCalled();
  });

  it('respects maxLength prop', () => {
    const handleChange = vi.fn();
    render(
      <CardMentionInput value="" onChange={handleChange} maxLength={100} />,
      { wrapper: createWrapper() }
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('maxLength', '100');
  });

  it('respects default maxLength of 1000', () => {
    const handleChange = vi.fn();
    render(<CardMentionInput value="" onChange={handleChange} />, {
      wrapper: createWrapper(),
    });

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('maxLength', '1000');
  });

  it('respects rows prop', () => {
    const handleChange = vi.fn();
    render(
      <CardMentionInput value="" onChange={handleChange} rows={5} />,
      { wrapper: createWrapper() }
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '5');
  });

  it('applies custom className', () => {
    const handleChange = vi.fn();
    render(
      <CardMentionInput
        value=""
        onChange={handleChange}
        className="custom-class"
      />,
      { wrapper: createWrapper() }
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass('custom-class');
  });

  it('does not show suggestions initially', () => {
    const handleChange = vi.fn();
    render(<CardMentionInput value="" onChange={handleChange} />, {
      wrapper: createWrapper(),
    });

    const suggestions = screen.queryByRole('button', {
      name: /Mickey Mouse/i,
    });
    expect(suggestions).not.toBeInTheDocument();
  });
});
