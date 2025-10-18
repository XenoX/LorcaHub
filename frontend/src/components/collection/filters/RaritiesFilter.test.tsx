import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RaritiesFilter } from './RaritiesFilter';
import { CardRarity } from '@/types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('RaritiesFilter', () => {
  it('renders all nine rarity buttons', () => {
    const { container } = renderWithLanguage(
      <RaritiesFilter value={[]} onChange={vi.fn()} />
    );

    // Check that we have 9 rarity buttons
    const buttons = container.querySelectorAll('button');
    expect(buttons).toHaveLength(9);
  });

  it('highlights selected rarities with ring', () => {
    const { container } = renderWithLanguage(
      <RaritiesFilter value={[CardRarity.COMMON, CardRarity.RARE]} onChange={vi.fn()} />
    );

    // Count buttons with the ring class (selected state)
    const selectedButtons = container.querySelectorAll('.ring-2.ring-purple-400');
    expect(selectedButtons.length).toBe(2);
  });

  it('calls onChange with added rarity when unselected rarity is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <RaritiesFilter value={[CardRarity.COMMON]} onChange={handleChange} />
    );

    // Click the second rarity button (Uncommon)
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[1]);

    expect(handleChange).toHaveBeenCalledWith([CardRarity.COMMON, CardRarity.UNCOMMON]);
  });

  it('calls onChange with removed rarity when selected rarity is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <RaritiesFilter value={[CardRarity.COMMON, CardRarity.RARE]} onChange={handleChange} />
    );

    // Click the first rarity button (Common) to deselect it
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[0]);

    expect(handleChange).toHaveBeenCalledWith([CardRarity.RARE]);
  });

  it('allows selecting multiple rarities', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <RaritiesFilter value={[]} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');

    // Select first rarity (Common)
    await user.click(buttons[0]);
    expect(handleChange).toHaveBeenLastCalledWith([CardRarity.COMMON]);

    // Select second rarity (simulating the state update)
    const { container: container2 } = renderWithLanguage(
      <RaritiesFilter value={[CardRarity.COMMON]} onChange={handleChange} />
    );
    const buttons2 = container2.querySelectorAll('button');
    await user.click(buttons2[1]);
    expect(handleChange).toHaveBeenLastCalledWith([CardRarity.COMMON, CardRarity.UNCOMMON]);
  });

  it('calls onChange with empty array when last rarity is deselected', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <RaritiesFilter value={[CardRarity.LEGENDARY]} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');
    await user.click(buttons[4]); // Legendary is the 5th button

    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <RaritiesFilter value={[]} onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
