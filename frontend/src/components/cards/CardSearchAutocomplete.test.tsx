import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CardSearchAutocomplete, type SelectedFilter } from './CardSearchAutocomplete';
import { en } from '@/i18n/locales/en';

vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({ t: en, language: 'en' }),
}));

const mockAutocomplete = vi.fn();
vi.mock('@/services/cardService', () => ({
  cardService: {
    autocomplete: (...args: any[]) => mockAutocomplete(...args),
  },
}));

vi.mock('@/services/setService', () => ({
  setService: {
    getAllSets: vi.fn().mockResolvedValue([]),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function renderAutocomplete(selectedFilters: SelectedFilter[] = []) {
  const onFiltersChange = vi.fn();
  render(
    <CardSearchAutocomplete
      selectedFilters={selectedFilters}
      onFiltersChange={onFiltersChange}
      language="en"
    />,
    { wrapper: createWrapper() }
  );
  return { onFiltersChange };
}

describe('CardSearchAutocomplete - Enter key filter resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAutocomplete.mockResolvedValue({ cards: [], abilities: [], subtypes: [], licenses: [] });
  });

  it('creates a license filter (not a generic text filter) when the typed text exactly matches a license suggestion', async () => {
    mockAutocomplete.mockResolvedValue({
      cards: [],
      abilities: [],
      subtypes: [],
      licenses: ['Lilo & Stitch'],
    });

    const { onFiltersChange } = renderAutocomplete();

    const input = screen.getByPlaceholderText(en.filters.search.placeholder);
    fireEvent.change(input, { target: { value: 'Lilo & Stitch' } });

    // Wait for the debounced autocomplete query to resolve and populate the dropdown
    await waitFor(() => {
      expect(mockAutocomplete).toHaveBeenCalledWith('Lilo & Stitch', 'en');
    }, { timeout: 2000 });

    await waitFor(() => {
      expect(screen.getByText('Lilo & Stitch')).toBeInTheDocument();
    });

    // User presses Enter directly, without arrowing down to highlight the suggestion first
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    const [filters] = onFiltersChange.mock.calls[0];
    expect(filters).toEqual([
      expect.objectContaining({ type: 'license', value: 'Lilo & Stitch' }),
    ]);
  });

  it('still falls back to a free-text filter when the typed text matches nothing known', async () => {
    const { onFiltersChange } = renderAutocomplete();

    const input = screen.getByPlaceholderText(en.filters.search.placeholder);
    fireEvent.change(input, { target: { value: 'gibberish query' } });

    await waitFor(() => {
      expect(mockAutocomplete).toHaveBeenCalledWith('gibberish query', 'en');
    }, { timeout: 2000 });

    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    const [filters] = onFiltersChange.mock.calls[0];
    expect(filters).toEqual([
      expect.objectContaining({ type: 'text', value: 'gibberish query' }),
    ]);
  });
});
