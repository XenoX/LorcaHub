import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ScrollToTop } from './ScrollToTop';

describe('ScrollToTop', () => {
  let scrollToSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Mock window.scrollTo
    scrollToSpy = vi.fn();
    Object.defineProperty(window, 'scrollTo', {
      writable: true,
      value: scrollToSpy,
    });

    // Reset scrollY
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not display button when page is at top', () => {
    render(<ScrollToTop />);

    const button = screen.queryByLabelText('Retour en haut');
    expect(button).not.toBeInTheDocument();
  });

  it('should display button when scrolled down more than 300px', async () => {
    render(<ScrollToTop />);

    // Simulate scroll
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });

    fireEvent.scroll(window);

    await waitFor(() => {
      const button = screen.getByLabelText('Retour en haut');
      expect(button).toBeInTheDocument();
    });
  });

  it('should hide button when scrolled back to top', async () => {
    render(<ScrollToTop />);

    // Scroll down
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      expect(screen.getByLabelText('Retour en haut')).toBeInTheDocument();
    });

    // Scroll back up
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 100,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      expect(screen.queryByLabelText('Retour en haut')).not.toBeInTheDocument();
    });
  });

  it('should call window.scrollTo when button is clicked', async () => {
    render(<ScrollToTop />);

    // Scroll down to make button visible
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      expect(screen.getByLabelText('Retour en haut')).toBeInTheDocument();
    });

    const button = screen.getByLabelText('Retour en haut');
    fireEvent.click(button);

    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      behavior: 'smooth',
    });
  });

  it('should have correct accessibility attributes', async () => {
    render(<ScrollToTop />);

    // Scroll down to make button visible
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      const button = screen.getByLabelText('Retour en haut');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-label', 'Retour en haut');
      expect(button).toHaveAttribute('title', 'Retour en haut');
    });
  });

  it('should have correct CSS classes for styling', async () => {
    render(<ScrollToTop />);

    // Scroll down to make button visible
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      const button = screen.getByLabelText('Retour en haut');
      expect(button).toHaveClass('fixed');
      expect(button).toHaveClass('bottom-32');
      expect(button).toHaveClass('right-8');
      expect(button).toHaveClass('rounded-full');
    });
  });

  it('should render SVG arrow icon', async () => {
    render(<ScrollToTop />);

    // Scroll down to make button visible
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 350,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      const button = screen.getByLabelText('Retour en haut');
      const svg = button.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    });
  });

  it('should clean up scroll event listener on unmount', () => {
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(<ScrollToTop />);

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
  });

  it('should toggle visibility at exactly 300px threshold', async () => {
    render(<ScrollToTop />);

    // At 300px, button should NOT be visible (> 300 required)
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 300,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      expect(screen.queryByLabelText('Retour en haut')).not.toBeInTheDocument();
    });

    // At 301px, button SHOULD be visible
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      value: 301,
    });
    fireEvent.scroll(window);

    await waitFor(() => {
      expect(screen.getByLabelText('Retour en haut')).toBeInTheDocument();
    });
  });
});
