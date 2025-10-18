import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardTypesFilter } from './CardTypesFilter';
import { CardType } from '@/types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('CardTypesFilter', () => {
  it('renders all four card type buttons', () => {
    renderWithLanguage(
      <CardTypesFilter value={[]} onChange={vi.fn()} />
    );

    expect(screen.getByText('Character')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
    expect(screen.getByText('Item')).toBeInTheDocument();
    expect(screen.getByText('Location')).toBeInTheDocument();
  });

  it('highlights selected types', () => {
    renderWithLanguage(
      <CardTypesFilter value={[CardType.CHARACTER, CardType.ACTION]} onChange={vi.fn()} />
    );

    const characterButton = screen.getByText('Character').closest('button');
    const actionButton = screen.getByText('Action').closest('button');

    expect(characterButton).toHaveClass('bg-green-600');
    expect(actionButton).toHaveClass('bg-green-600');
  });

  it('calls onChange with added type when unselected type is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardTypesFilter value={[CardType.CHARACTER]} onChange={handleChange} />
    );

    await user.click(screen.getByText('Action'));

    expect(handleChange).toHaveBeenCalledWith([CardType.CHARACTER, CardType.ACTION]);
  });

  it('calls onChange with removed type when selected type is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardTypesFilter value={[CardType.CHARACTER, CardType.ACTION]} onChange={handleChange} />
    );

    await user.click(screen.getByText('Character'));

    expect(handleChange).toHaveBeenCalledWith([CardType.ACTION]);
  });

  it('allows selecting multiple types', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { rerender } = renderWithLanguage(
      <CardTypesFilter value={[]} onChange={handleChange} />
    );

    const characterButtons = screen.getAllByText('Character');
    await user.click(characterButtons[0]);
    expect(handleChange).toHaveBeenLastCalledWith([CardType.CHARACTER]);

    // Simulate state update
    rerender(
      <LanguageProvider defaultLanguage="en">
        <CardTypesFilter value={[CardType.CHARACTER]} onChange={handleChange} />
      </LanguageProvider>
    );

    const itemButtons = screen.getAllByText('Item');
    await user.click(itemButtons[0]);
    expect(handleChange).toHaveBeenLastCalledWith([CardType.CHARACTER, CardType.ITEM]);
  });

  it('calls onChange with empty array when last type is deselected', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardTypesFilter value={[CardType.CHARACTER]} onChange={handleChange} />
    );

    await user.click(screen.getByText('Character'));

    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <CardTypesFilter value={[]} onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
