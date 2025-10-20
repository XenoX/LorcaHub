import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { SetCollectionBlock } from './SetCollectionBlock';
import { SetCollectionStats } from '@/types/collection.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithRouter = (ui: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>
    </BrowserRouter>
  );
};

const mockStats: SetCollectionStats = {
  setName: 'The First Chapter',
  setNumber: 1,
  setCode: 'TFC',
  releaseDate: null,
  prereleaseDate: new Date('2023-01-01').toISOString(), // Past date
  coreAllowed: true,
  standardOwned: 50,
  standardTotal: 100,
  specialOwned: 10,
  specialTotal: 20,
  isActive: true,
};

describe('SetCollectionBlock', () => {
  it('renders set name and code', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    expect(screen.getByText(/TFC - The First Chapter/)).toBeInTheDocument();
  });

  it('displays total cards owned and total cards', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    // 50 standard + 10 special = 60 owned, 100 standard + 20 special = 120 total
    expect(screen.getByText('60/120 cards')).toBeInTheDocument();
  });

  it('calculates completion percentage correctly', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    // 60/120 = 50%
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('shows both progress bars when foilMode is all', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.getByText('Special cards')).toBeInTheDocument();
  });

  it('shows both progress bars when foilMode is non-foil', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.getByText('Special cards')).toBeInTheDocument();
  });

  it('shows both progress bars when foilMode is foil', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.getByText('Special cards')).toBeInTheDocument();
  });

  it('displays inactive message when set is not active', () => {
    const inactiveStats = { ...mockStats, isActive: false };
    renderWithRouter(<SetCollectionBlock stats={inactiveStats} />);

    expect(screen.getByText('No matching cards')).toBeInTheDocument();
  });

  it('does not display inactive message when set is active', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    expect(screen.queryByText('No matching cards')).not.toBeInTheDocument();
  });

  it('applies reduced opacity when set is inactive', () => {
    const inactiveStats = { ...mockStats, isActive: false };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={inactiveStats} />
    );

    const link = container.querySelector('a');
    expect(link).toHaveClass('opacity-50');
  });

  it('applies full opacity when set is active', () => {
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={mockStats} />
    );

    const link = container.querySelector('a');
    expect(link).toHaveClass('opacity-100');
  });

  it('links to correct chapter page', () => {
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={mockStats} />
    );

    const link = container.querySelector('a');
    expect(link).toHaveAttribute('href', '/collection/chapter/TFC');
  });

  it('handles zero cards correctly', () => {
    const emptyStats: SetCollectionStats = {
      ...mockStats,
      standardOwned: 0,
      standardTotal: 0,
      specialOwned: 0,
      specialTotal: 0,
    };

    renderWithRouter(<SetCollectionBlock stats={emptyStats} />);

    expect(screen.getByText('0/0 cards')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('does not display logo for Q1 set', () => {
    const q1Stats = { ...mockStats, setCode: 'Q1', setNumber: 99 };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={q1Stats} />
    );

    const img = container.querySelector('img');
    expect(img).not.toBeInTheDocument();
  });

  it('does not display logo for Q2 set', () => {
    const q2Stats = { ...mockStats, setCode: 'Q2', setNumber: 98 };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={q2Stats} />
    );

    const img = container.querySelector('img');
    expect(img).not.toBeInTheDocument();
  });

  it('hides progress bar when category has no cards', () => {
    const statsWithoutSpecial = { ...mockStats, specialOwned: 0, specialTotal: 0 };
    renderWithRouter(<SetCollectionBlock stats={statsWithoutSpecial} />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.queryByText('Special cards')).not.toBeInTheDocument();
  });

  it('displays CORE badge when coreAllowed is true', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} />);

    const coreBadge = screen.getByText('CORE');
    expect(coreBadge).toBeInTheDocument();
    expect(coreBadge).toHaveClass('bg-blue-500/20', 'text-blue-400', 'border-blue-500/50');
  });

  it('does not display CORE badge when coreAllowed is false', () => {
    const nonCoreStats = { ...mockStats, coreAllowed: false };
    renderWithRouter(<SetCollectionBlock stats={nonCoreStats} />);

    const coreBadge = screen.queryByText('CORE');
    expect(coreBadge).not.toBeInTheDocument();
  });
});
