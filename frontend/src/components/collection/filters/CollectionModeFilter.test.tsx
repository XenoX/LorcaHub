import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CollectionModeFilter } from './CollectionModeFilter';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('CollectionModeFilter', () => {
  it('renders master and play mode buttons', () => {
    renderWithLanguage(
      <CollectionModeFilter
        value="master"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    expect(screen.getByText('Master Set')).toBeInTheDocument();
    expect(screen.getByText('Play Set')).toBeInTheDocument();
  });

  it('highlights the selected mode', () => {
    renderWithLanguage(
      <CollectionModeFilter
        value="play"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    const playButton = screen.getByText('Play Set').closest('button');
    expect(playButton).toHaveClass('bg-amber-600');
  });

  it('calls onChange when master mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionModeFilter
        value="play"
        playsetQuantity={4}
        onChange={handleChange}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    await user.click(screen.getByText('Master Set'));
    expect(handleChange).toHaveBeenCalledWith('master');
  });

  it('calls onChange when play mode is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionModeFilter
        value="master"
        playsetQuantity={4}
        onChange={handleChange}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    await user.click(screen.getByText('Play Set'));
    expect(handleChange).toHaveBeenCalledWith('play');
  });

  it('shows playset quantity input when play mode is selected', () => {
    renderWithLanguage(
      <CollectionModeFilter
        value="play"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue('4');
  });

  it('hides playset quantity input when master mode is selected', () => {
    renderWithLanguage(
      <CollectionModeFilter
        value="master"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    const input = screen.queryByRole('textbox');
    expect(input).not.toBeInTheDocument();
  });

  it('calls onPlaysetQuantityChange when input value changes', () => {
    const handleQuantityChange = vi.fn();

    renderWithLanguage(
      <CollectionModeFilter
        value="play"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={handleQuantityChange}
      />
    );

    const input = screen.getByRole('textbox');
    // Change the input value directly
    fireEvent.change(input, { target: { value: '8' } });

    // The onChange handler should have been called with the new value
    expect(handleQuantityChange).toHaveBeenCalledWith(8);
  });

  it('allows only numeric input', async () => {
    const handleQuantityChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CollectionModeFilter
        value="play"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={handleQuantityChange}
      />
    );

    const input = screen.getByRole('textbox');
    await user.type(input, 'abc');

    // Should not have been called with invalid input
    expect(handleQuantityChange).not.toHaveBeenCalled();
  });

  it('shows input when switching to play mode', async () => {
    const { rerender } = renderWithLanguage(
      <CollectionModeFilter
        value="master"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
      />
    );

    // Input should not be visible in master mode
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    // Switch to play mode
    rerender(
      <LanguageProvider defaultLanguage="en">
        <CollectionModeFilter
          value="play"
          playsetQuantity={4}
          onChange={vi.fn()}
          onPlaysetQuantityChange={vi.fn()}
        />
      </LanguageProvider>
    );

    // Input should now be visible
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <CollectionModeFilter
        value="master"
        playsetQuantity={4}
        onChange={vi.fn()}
        onPlaysetQuantityChange={vi.fn()}
        className="custom-class"
      />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
