import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FoilModeFilter } from './FoilModeFilter';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('FoilModeFilter', () => {
  it('renders all three foil mode buttons', () => {
    renderWithLanguage(
      <FoilModeFilter value="all" onChange={vi.fn()} />
    );

    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('Foil')).toBeInTheDocument();
    expect(screen.getByText('Non-foil')).toBeInTheDocument();
  });

  it('highlights the selected mode', () => {
    renderWithLanguage(
      <FoilModeFilter value="foil" onChange={vi.fn()} />
    );

    const foilButton = screen.getByText('Foil').closest('button');
    expect(foilButton).toHaveClass('bg-purple-600');
  });

  it('calls onChange when a different mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <FoilModeFilter value="all" onChange={handleChange} />
    );

    await user.click(screen.getByText('Foil'));
    expect(handleChange).toHaveBeenCalledWith('foil');
  });

  it('calls onChange when non-foil is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <FoilModeFilter value="all" onChange={handleChange} />
    );

    await user.click(screen.getByText('Non-foil'));
    expect(handleChange).toHaveBeenCalledWith('non-foil');
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <FoilModeFilter value="all" onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
