import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CollectionProgressBar } from './CollectionProgressBar';

describe('CollectionProgressBar', () => {
  it('renders label and progress information', () => {
    render(
      <CollectionProgressBar owned={50} total={100} label="Standard Cards" />
    );

    expect(screen.getByText('Standard Cards')).toBeInTheDocument();
    expect(screen.getByText('50/100 (50%)')).toBeInTheDocument();
  });

  it('calculates percentage correctly', () => {
    render(
      <CollectionProgressBar owned={25} total={100} label="Test" />
    );

    expect(screen.getByText('25/100 (25%)')).toBeInTheDocument();
  });

  it('rounds percentage to nearest integer', () => {
    render(
      <CollectionProgressBar owned={33} total={100} label="Test" />
    );

    expect(screen.getByText('33/100 (33%)')).toBeInTheDocument();
  });

  it('handles zero total gracefully', () => {
    render(
      <CollectionProgressBar owned={0} total={0} label="Test" />
    );

    expect(screen.getByText('0/0 (0%)')).toBeInTheDocument();
  });

  it('shows complete state with green color when collection is complete', () => {
    const { container } = render(
      <CollectionProgressBar owned={100} total={100} label="Test" />
    );

    // Check for green text color
    const progressText = screen.getByText('100/100 (100%)');
    expect(progressText).toHaveClass('text-green-400');

    // Check for green progress bar
    const progressBar = container.querySelector('.bg-green-600');
    expect(progressBar).toBeInTheDocument();

    // Check for checkmark icon
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('uses blue color by default', () => {
    const { container } = render(
      <CollectionProgressBar owned={50} total={100} label="Test" />
    );

    const progressText = screen.getByText('50/100 (50%)');
    expect(progressText).toHaveClass('text-blue-400');

    const progressBar = container.querySelector('.bg-blue-600');
    expect(progressBar).toBeInTheDocument();
  });

  it('applies purple color when specified', () => {
    const { container } = render(
      <CollectionProgressBar owned={50} total={100} label="Test" color="purple" />
    );

    const progressText = screen.getByText('50/100 (50%)');
    expect(progressText).toHaveClass('text-purple-400');

    const progressBar = container.querySelector('.bg-purple-600');
    expect(progressBar).toBeInTheDocument();
  });

  it('applies amber color when specified', () => {
    const { container } = render(
      <CollectionProgressBar owned={50} total={100} label="Test" color="amber" />
    );

    const progressText = screen.getByText('50/100 (50%)');
    expect(progressText).toHaveClass('text-amber-400');

    const progressBar = container.querySelector('.bg-amber-600');
    expect(progressBar).toBeInTheDocument();
  });

  it('sets correct width style for progress bar', () => {
    const { container } = render(
      <CollectionProgressBar owned={75} total={100} label="Test" />
    );

    const progressBar = container.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '75%' });
  });

  it('does not show checkmark when collection is incomplete', () => {
    const { container } = render(
      <CollectionProgressBar owned={50} total={100} label="Test" />
    );

    const svg = container.querySelector('svg');
    expect(svg).not.toBeInTheDocument();
  });
});
