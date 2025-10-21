import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SimulatorHeader } from './SimulatorHeader';
import userEvent from '@testing-library/user-event';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        gameSimulator: 'Game Simulator',
        turn: 'Turn',
        reset: 'Reset Game',
        back: 'Back',
        backToDeck: 'Back to deck',
      },
    },
    language: 'en',
  }),
}));

describe('SimulatorHeader', () => {
  const defaultProps = {
    deckName: 'My Test Deck',
    turnCounter: 5,
    onReset: vi.fn(),
  };

  it('renders deck name', () => {
    render(<SimulatorHeader {...defaultProps} />);
    expect(screen.getByText('My Test Deck')).toBeInTheDocument();
  });

  it('renders game simulator subtitle', () => {
    render(<SimulatorHeader {...defaultProps} />);
    expect(screen.getByText('Game Simulator')).toBeInTheDocument();
  });

  it('renders turn counter', () => {
    render(<SimulatorHeader {...defaultProps} />);
    expect(screen.getByText('Turn')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('renders reset button', () => {
    render(<SimulatorHeader {...defaultProps} />);
    expect(screen.getByRole('button', { name: /reset game/i })).toBeInTheDocument();
  });

  it('calls onReset when reset button is clicked', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<SimulatorHeader {...defaultProps} onReset={onReset} />);

    const resetButton = screen.getByRole('button', { name: /reset game/i });
    await user.click(resetButton);

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('does not render back button when onBack is not provided', () => {
    render(<SimulatorHeader {...defaultProps} />);
    expect(screen.queryByText('←')).not.toBeInTheDocument();
  });

  it('renders back button when onBack is provided', () => {
    const onBack = vi.fn();
    render(<SimulatorHeader {...defaultProps} onBack={onBack} />);
    expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
    expect(screen.getByText('←')).toBeInTheDocument();
  });

  it('calls onBack when back button is clicked', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<SimulatorHeader {...defaultProps} onBack={onBack} />);

    const backButton = screen.getByRole('button', { name: /back/i });
    await user.click(backButton);

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('updates turn counter when turnCounter prop changes', () => {
    const { rerender } = render(<SimulatorHeader {...defaultProps} turnCounter={1} />);
    expect(screen.getByText('1')).toBeInTheDocument();

    rerender(<SimulatorHeader {...defaultProps} turnCounter={10} />);
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });
});
