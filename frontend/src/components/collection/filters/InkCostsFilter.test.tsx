import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InkCostsFilter } from './InkCostsFilter';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('InkCostsFilter', () => {
  it('renders all ten ink cost buttons', () => {
    const { container } = renderWithLanguage(
      <InkCostsFilter value={[]} onChange={vi.fn()} />
    );

    // Check that we have 10 cost buttons
    const buttons = container.querySelectorAll('button');
    expect(buttons).toHaveLength(10);
  });

  it('highlights selected costs with ring', () => {
    const { container } = renderWithLanguage(
      <InkCostsFilter value={[1, 3, 5]} onChange={vi.fn()} />
    );

    // Count buttons with the ring class (selected state)
    const selectedButtons = container.querySelectorAll('.ring-2.ring-blue-400');
    expect(selectedButtons.length).toBe(3);
  });

  it('calls onChange with added cost when unselected cost is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <InkCostsFilter value={[1]} onChange={handleChange} />
    );

    // Click the second cost button (2)
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[1]);

    expect(handleChange).toHaveBeenCalledWith([1, 2]);
  });

  it('calls onChange with removed cost when selected cost is clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <InkCostsFilter value={[1, 3]} onChange={handleChange} />
    );

    // Click the first cost button (1) to deselect it
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[0]);

    expect(handleChange).toHaveBeenCalledWith([3]);
  });

  it('allows selecting multiple costs', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <InkCostsFilter value={[]} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');

    // Select first cost
    await user.click(buttons[0]);
    expect(handleChange).toHaveBeenLastCalledWith([1]);

    // Select second cost (simulating the state update)
    const { container: container2 } = renderWithLanguage(
      <InkCostsFilter value={[1]} onChange={handleChange} />
    );
    const buttons2 = container2.querySelectorAll('button');
    await user.click(buttons2[1]);
    expect(handleChange).toHaveBeenLastCalledWith([1, 2]);
  });

  it('handles cost 10 (10+) correctly', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <InkCostsFilter value={[]} onChange={handleChange} />
    );

    // Click the last button (cost 10)
    const buttons = container.querySelectorAll('button');
    await user.click(buttons[9]);

    expect(handleChange).toHaveBeenCalledWith([10]);
  });

  it('calls onChange with empty array when last cost is deselected', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithLanguage(
      <InkCostsFilter value={[5]} onChange={handleChange} />
    );

    const buttons = container.querySelectorAll('button');
    await user.click(buttons[4]); // Cost 5 is the 5th button

    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('applies custom className', () => {
    const { container } = renderWithLanguage(
      <InkCostsFilter value={[]} onChange={vi.fn()} className="custom-class" />
    );

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });
});
