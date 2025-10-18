import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShowModeFilter } from './ShowModeFilter';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('ShowModeFilter', () => {
  it('renders all three show mode buttons', () => {
    renderWithLanguage(
      <ShowModeFilter value="all" onChange={vi.fn()} />
    );

    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('Owned')).toBeInTheDocument();
    expect(screen.getByText('Missing')).toBeInTheDocument();
  });

  it('highlights the selected mode', () => {
    renderWithLanguage(
      <ShowModeFilter value="owned" onChange={vi.fn()} />
    );

    const ownedButton = screen.getByText('Owned').closest('button');
    expect(ownedButton).toHaveClass('bg-green-600');
  });

  it('calls onChange when all mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ShowModeFilter value="owned" onChange={handleChange} />
    );

    await user.click(screen.getByText('All'));
    expect(handleChange).toHaveBeenCalledWith('all');
  });

  it('calls onChange when owned mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ShowModeFilter value="all" onChange={handleChange} />
    );

    await user.click(screen.getByText('Owned'));
    expect(handleChange).toHaveBeenCalledWith('owned');
  });

  it('calls onChange when missing mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <ShowModeFilter value="all" onChange={handleChange} />
    );

    await user.click(screen.getByText('Missing'));
    expect(handleChange).toHaveBeenCalledWith('missing');
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <ShowModeFilter value="all" onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
