import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { CardStackIcon } from './CardStackIcon';

describe('CardStackIcon', () => {
  it('renders SVG element', () => {
    const { container } = render(<CardStackIcon />);

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('applies default className', () => {
    const { container } = render(<CardStackIcon />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-4');
    expect(svg).toHaveClass('h-4');
  });

  it('applies custom className', () => {
    const { container } = render(<CardStackIcon className="w-8 h-8 text-red-500" />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-8');
    expect(svg).toHaveClass('h-8');
    expect(svg).toHaveClass('text-red-500');
  });

  it('has correct SVG attributes', () => {
    const { container } = render(<CardStackIcon />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('xmlns', 'http://www.w3.org/2000/svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 1000 1000');
    expect(svg).toHaveAttribute('fill', 'none');
  });

  it('contains path element with stroke', () => {
    const { container } = render(<CardStackIcon />);

    const path = container.querySelector('path');
    expect(path).toBeInTheDocument();
    expect(path).toHaveAttribute('stroke', 'currentColor');
    expect(path).toHaveAttribute('stroke-width', '40');
  });
});
