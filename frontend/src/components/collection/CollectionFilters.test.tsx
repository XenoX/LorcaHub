import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CollectionFilters } from './CollectionFilters';
import { CollectionFilters as CollectionFiltersType } from '@/types/collection.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

const defaultFilters: CollectionFiltersType = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

describe('CollectionFilters', () => {
  it('renders filters header', () => {
    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  it('renders reset button', () => {
    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    expect(screen.getByText('Reset')).toBeInTheDocument();
  });

  it('calls onReset when reset button is clicked', async () => {
    const handleReset = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={handleReset} />
    );

    await user.click(screen.getByText('Reset'));
    expect(handleReset).toHaveBeenCalled();
  });

  it('is collapsed by default', () => {
    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Check if filters are not visible (search input should not be present)
    expect(screen.queryByPlaceholderText('Name, card text...')).not.toBeInTheDocument();
  });

  it('expands when expand button is clicked', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Click expand button
    await user.click(screen.getByLabelText('Expand'));

    // Search input should be visible
    expect(screen.getByPlaceholderText('Name, card text...')).toBeInTheDocument();
  });

  it('collapses when collapse button is clicked after expanding', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Expand first
    await user.click(screen.getByLabelText('Expand'));
    expect(screen.getByPlaceholderText('Name, card text...')).toBeInTheDocument();

    // Then collapse
    await user.click(screen.getByLabelText('Collapse'));
    expect(screen.queryByPlaceholderText('Name, card text...')).not.toBeInTheDocument();
  });

  it('renders foil mode filter when expanded', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    await user.click(screen.getByLabelText('Expand'));

    const allButtons = screen.getAllByText('All');
    expect(allButtons.length).toBeGreaterThan(0);
    const foilButtons = screen.getAllByText('Foil');
    expect(foilButtons.length).toBeGreaterThan(0);
    const nonFoilButtons = screen.getAllByText('Non-foil');
    expect(nonFoilButtons.length).toBeGreaterThan(0);
  });

  it('renders collection mode filter when expanded', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    await user.click(screen.getByLabelText('Expand'));

    const masterButtons = screen.getAllByText('Master Set');
    expect(masterButtons.length).toBeGreaterThan(0);
    const playButtons = screen.getAllByText('Play Set');
    expect(playButtons.length).toBeGreaterThan(0);
  });

  it('renders all filter sections when expanded', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    await user.click(screen.getByLabelText('Expand'));

    // Card types (may have multiple elements with same text)
    const characterButtons = screen.getAllByText('Character');
    expect(characterButtons.length).toBeGreaterThan(0);
    const actionButtons = screen.getAllByText('Action');
    expect(actionButtons.length).toBeGreaterThan(0);
    const itemButtons = screen.getAllByText('Item');
    expect(itemButtons.length).toBeGreaterThan(0);
    const locationButtons = screen.getAllByText('Location');
    expect(locationButtons.length).toBeGreaterThan(0);
  });

  it('calls onChange when search input changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    // Expand filters first
    await user.click(screen.getByLabelText('Expand'));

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
      <CollectionFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    // Expand filters first
    await user.click(screen.getByLabelText('Expand'));

    const foilButtons = screen.getAllByText('Foil');
    await user.click(foilButtons[0]);

    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      foilMode: 'foil',
    });
  });

  it('calls onChange when collection mode changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={handleChange} onReset={vi.fn()} />
    );

    // Expand filters first
    await user.click(screen.getByLabelText('Expand'));

    const playSetButtons = screen.getAllByText('Play Set');
    await user.click(playSetButtons[0]);

    expect(handleChange).toHaveBeenCalledWith({
      ...defaultFilters,
      collectionMode: 'play',
    });
  });

  it('does not render show mode filter', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

    // Show mode buttons should not be present
    expect(screen.queryByText('Owned')).not.toBeInTheDocument();
    expect(screen.queryByText('Missing')).not.toBeInTheDocument();
  });

  it('displays current filter values when expanded', async () => {
    const filtersWithValues: CollectionFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
    };
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={filtersWithValues} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

    const searchInput = screen.getByPlaceholderText('Name, card text...');
    expect(searchInput).toHaveValue('Mickey');
  });

  it('does not show clear button when search input is empty', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={defaultFilters} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

    // Clear button should not be present
    expect(screen.queryByLabelText('Vider la recherche')).not.toBeInTheDocument();
  });

  it('shows clear button when search input has text', async () => {
    const filtersWithQuery: CollectionFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
    };
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={filtersWithQuery} onChange={vi.fn()} onReset={vi.fn()} />
    );

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

    // Clear button should be present
    expect(screen.getByLabelText('Vider la recherche')).toBeInTheDocument();
  });

  it('clears search input when clear button is clicked', async () => {
    const handleChange = vi.fn();
    const filtersWithQuery: CollectionFiltersType = {
      ...defaultFilters,
      query: 'Mickey',
    };
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionFilters filters={filtersWithQuery} onChange={handleChange} onReset={vi.fn()} />
    );

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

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
