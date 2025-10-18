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
  standardOwned: 50,
  standardTotal: 100,
  specialOwned: 10,
  specialTotal: 20,
  isActive: true,
};

describe('SetCollectionBlock', () => {
  it('renders set name and code', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="all" />);

    expect(screen.getByText(/TFC - The First Chapter/)).toBeInTheDocument();
  });

  it('displays total cards owned and total cards', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="all" />);

    // 50 standard + 10 special = 60 owned, 100 standard + 20 special = 120 total
    expect(screen.getByText('60/120 cards')).toBeInTheDocument();
  });

  it('calculates completion percentage correctly', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="all" />);

    // 60/120 = 50%
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('shows both progress bars when foilMode is all', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="all" />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.getByText('Special cards')).toBeInTheDocument();
  });

  it('shows only standard progress bar when foilMode is non-foil', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="non-foil" />);

    expect(screen.getByText('Standard cards')).toBeInTheDocument();
    expect(screen.queryByText('Special cards')).not.toBeInTheDocument();
  });

  it('shows only special progress bar when foilMode is foil', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="foil" />);

    expect(screen.queryByText('Standard cards')).not.toBeInTheDocument();
    expect(screen.getByText('Special cards')).toBeInTheDocument();
  });

  it('displays inactive message when set is not active', () => {
    const inactiveStats = { ...mockStats, isActive: false };
    renderWithRouter(<SetCollectionBlock stats={inactiveStats} foilMode="all" />);

    expect(screen.getByText('No matching cards')).toBeInTheDocument();
  });

  it('does not display inactive message when set is active', () => {
    renderWithRouter(<SetCollectionBlock stats={mockStats} foilMode="all" />);

    expect(screen.queryByText('No matching cards')).not.toBeInTheDocument();
  });

  it('applies reduced opacity when set is inactive', () => {
    const inactiveStats = { ...mockStats, isActive: false };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={inactiveStats} foilMode="all" />
    );

    const link = container.querySelector('a');
    expect(link).toHaveClass('opacity-50');
  });

  it('applies full opacity when set is active', () => {
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={mockStats} foilMode="all" />
    );

    const link = container.querySelector('a');
    expect(link).toHaveClass('opacity-100');
  });

  it('links to correct chapter page', () => {
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={mockStats} foilMode="all" />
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

    renderWithRouter(<SetCollectionBlock stats={emptyStats} foilMode="all" />);

    expect(screen.getByText('0/0 cards')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('does not display logo for Q1 set', () => {
    const q1Stats = { ...mockStats, setCode: 'Q1', setNumber: 99 };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={q1Stats} foilMode="all" />
    );

    const img = container.querySelector('img');
    expect(img).not.toBeInTheDocument();
  });

  it('does not display logo for Q2 set', () => {
    const q2Stats = { ...mockStats, setCode: 'Q2', setNumber: 98 };
    const { container } = renderWithRouter(
      <SetCollectionBlock stats={q2Stats} foilMode="all" />
    );

    const img = container.querySelector('img');
    expect(img).not.toBeInTheDocument();
  });
});
