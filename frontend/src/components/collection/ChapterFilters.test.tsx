import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChapterFilters, ChapterFiltersType } from './ChapterFilters';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { CardType, CardRarity } from '@/types/card.types';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

const defaultFilters: ChapterFiltersType = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
  showMode: 'all',
};

describe('ChapterFilters', () => {
  it('renders filters header', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  it('renders reset button', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    expect(screen.getByText('Reset')).toBeInTheDocument();
  });

  it('calls onReset when reset button is clicked', async () => {
    const handleReset = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={handleReset} />
    );

    await user.click(screen.getByText('Reset'));
    expect(handleReset).toHaveBeenCalled();
  });

  it('is expanded by default', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Check if filters are visible (search input should be present)
    expect(screen.getByPlaceholderText('Name, card text...')).toBeInTheDocument();
  });

  it('collapses when collapse button is clicked', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Click collapse button
    await user.click(screen.getByLabelText('Collapse'));

    // Search input should no longer be visible
    expect(screen.queryByPlaceholderText('Name, card text...')).not.toBeInTheDocument();
  });

  it('expands when expand button is clicked', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Collapse first
    await user.click(screen.getByLabelText('Collapse'));
    // Then expand
    await user.click(screen.getByLabelText('Expand'));

    // Search input should be visible again
    expect(screen.getByPlaceholderText('Name, card text...')).toBeInTheDocument();
  });

  it('renders all filter mode buttons', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Foil mode buttons (there are multiple "All" buttons)
    const allButtons = screen.getAllByText('All');
    expect(allButtons.length).toBeGreaterThan(0);
    expect(screen.getByText('Foil')).toBeInTheDocument();
    expect(screen.getByText('Non-foil')).toBeInTheDocument();

    // Collection mode buttons
    expect(screen.getByText('Master Set')).toBeInTheDocument();
    expect(screen.getByText('Play Set')).toBeInTheDocument();

    // Show mode buttons
    expect(screen.getByText('Owned')).toBeInTheDocument();
    expect(screen.getByText('Missing')).toBeInTheDocument();
  });

  it('renders card type filter', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    expect(screen.getByText('Character')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
    expect(screen.getByText('Item')).toBeInTheDocument();
    expect(screen.getByText('Location')).toBeInTheDocument();
  });

  it('calls onChange when search input changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    const searchInput = screen.getByPlaceholderText('Name, card text...');
    await user.type(searchInput, 'M');

    expect(handleChange).toHaveBeenCalled();
    const lastCall = handleChange.mock.calls[handleChange.mock.calls.length - 1][0];
    expect(lastCall.query).toBe('M');
  });

  it('calls onChange when foil mode changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    await user.click(screen.getByText('Foil'));

    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      foilMode: 'foil',
    });
  });

  it('calls onChange when collection mode changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    await user.click(screen.getByText('Play Set'));

    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      collectionMode: 'play',
    });
  });

  it('calls onChange when show mode changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    await user.click(screen.getByText('Owned'));

    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      showMode: 'owned',
    });
  });

  it('shows info message when showMode is all', () => {
    renderWithLanguage(
      <ChapterFilters
        filters={{ ...defaultFilters, showMode: 'all' }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(screen.getByText(/Select "Owned" or "Missing"/)).toBeInTheDocument();
  });

  it('shows info message when showMode is undefined', () => {
    const filtersWithoutShowMode = { ...defaultFilters };
    delete filtersWithoutShowMode.showMode;

    renderWithLanguage(
      <ChapterFilters
        filters={filtersWithoutShowMode}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(screen.getByText(/Select "Owned" or "Missing"/)).toBeInTheDocument();
  });

  it('hides info message when showMode is owned', () => {
    renderWithLanguage(
      <ChapterFilters
        filters={{ ...defaultFilters, showMode: 'owned' }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(screen.queryByText(/Select "Owned" or "Missing"/)).not.toBeInTheDocument();
  });

  it('hides info message when showMode is missing', () => {
    renderWithLanguage(
      <ChapterFilters
        filters={{ ...defaultFilters, showMode: 'missing' }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(screen.queryByText(/Select "Owned" or "Missing"/)).not.toBeInTheDocument();
  });

  it('displays current filter values', () => {
    const filtersWithValues: ChapterFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
      types: [CardType.CHARACTER],
      colors: ['Ruby'],
      rarities: [CardRarity.LEGENDARY],
      costs: [3, 4],
    };

    renderWithLanguage(
      <ChapterFilters filters={filtersWithValues} onChange={vi.fn()} onReset={vi.fn()} />
    );

    const searchInput = screen.getByPlaceholderText('Name, card text...');
    expect(searchInput).toHaveValue('Mickey');
  });

  it('does not show clear button when search input is empty', () => {
    renderWithLanguage(
      <ChapterFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Clear button should not be present
    expect(screen.queryByLabelText('Vider la recherche')).not.toBeInTheDocument();
  });

  it('shows clear button when search input has text', () => {
    const filtersWithQuery: ChapterFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
    };

    renderWithLanguage(
      <ChapterFilters filters={filtersWithQuery} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Clear button should be present
    expect(screen.getByLabelText('Vider la recherche')).toBeInTheDocument();
  });

  it('clears search input when clear button is clicked', async () => {
    const handleChange = vi.fn();
    const filtersWithQuery: ChapterFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
    };
    const user = userEvent.setup();

    renderWithLanguage(
      <ChapterFilters filters={filtersWithQuery} onChange={handleChange} onReset={vi.fn()} />
    );

    // Click clear button
    const clearButton = screen.getByLabelText('Vider la recherche');
    await user.click(clearButton);

    // onChange should be called with query set to undefined
    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      query: undefined,
    });
  });
});
