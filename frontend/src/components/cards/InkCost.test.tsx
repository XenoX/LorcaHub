import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InkCost } from './InkCost';

describe('InkCost', () => {
  it('renders the cost value', () => {
    render(<InkCost cost={5} />);
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('renders with medium size by default', () => {
    const { container } = render(<InkCost cost={3} />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('w-10');
    expect(wrapper).toHaveClass('h-10');
  });

  it('renders with small size', () => {
    const { container } = render(<InkCost cost={3} size="sm" />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('w-8');
    expect(wrapper).toHaveClass('h-8');
  });

  it('renders with medium size', () => {
    const { container } = render(<InkCost cost={3} size="md" />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('w-10');
    expect(wrapper).toHaveClass('h-10');
  });

  it('renders with large size', () => {
    const { container } = render(<InkCost cost={3} size="lg" />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('w-12');
    expect(wrapper).toHaveClass('h-12');
  });

  it('renders zero cost', () => {
    render(<InkCost cost={0} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('renders high cost numbers', () => {
    render(<InkCost cost={15} />);
    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(<InkCost cost={3} className="custom-class" />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('custom-class');
  });

  it('has correct text positioning', () => {
    render(<InkCost cost={5} />);
    const text = screen.getByText('5');
    expect(text.closest('span')).toHaveStyle({ top: '-1px' });
  });
});
