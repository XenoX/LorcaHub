import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorsFilter } from './ColorsFilter';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { LORCANA_COLORS } from '@/types/card.types';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('ColorsFilter', () => {
  it('renders all six color buttons', () => {
    const { container } = renderWithLanguage(
      <ColorsFilter value={[]} onChange={vi.fn()} />
    );

    // Check that we have 6 color buttons
    const buttons = container.querySelectorAll('button');
    expect(buttons).toHaveLength(LORCANA_COLORS.length);
    expect(buttons).toHaveLength(6);
  });

  it('highlights selected colors with ring', () => {
    const { container } = renderWithLanguage(
      <ColorsFilter value={['Amber', 'Ruby']} onChange={vi.fn()} />
    );

    // Count buttons with the ring class (selected state)
    const selectedButtons = container.querySelectorAll('.ring-2.ring-amber-400');
    expect(selectedButtons.length).toBe(2);
  });

  it('calls onChange with added color when unselected color is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <ColorsFilter value={['Amber']} onChange={handleChange} />
    );

    // Click the second color button (Amethyst)
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[1]);

    expect(handleChange).toHaveBeenCalledWith(['Amber', 'Amethyst']);
  });

  it('calls onChange with removed color when selected color is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <ColorsFilter value={['Amber', 'Ruby']} onChange={handleChange} />
    );

    // Click the first color button (Amber) to deselect it
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[0]);

    expect(handleChange).toHaveBeenCalledWith(['Ruby']);
  });

  it('allows selecting multiple colors', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <ColorsFilter value={[]} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');

    // Select first color
    await user.click(buttons[0]);
    expect(handleChange).toHaveBeenLastCalledWith(['Amber']);

    // Select second color (simulating the state update)
    const { container: container2 } = renderWithLanguage(
      <ColorsFilter value={['Amber']} onChange={handleChange} />
    );
    const buttons2 = container2.querySelectorAll('button');
    await user.click(buttons2[1]);
    expect(handleChange).toHaveBeenLastCalledWith(['Amber', 'Amethyst']);
  });

  it('calls onChange with empty array when last color is deselected', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <ColorsFilter value={['Amber']} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');
    await user.click(buttons[0]);

    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <ColorsFilter value={[]} onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
