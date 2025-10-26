import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { FloatingProxyButton } from './FloatingProxyButton';
import { ProxyProvider, useProxy } from '../../contexts/ProxyContext';
import { LanguageProvider } from '../../i18n/LanguageContext';

// Wrapper component to setup provider and add cards
function TestWrapper({ children, cardCount = 0 }: { children: React.ReactNode; cardCount?: number }) {
  return (
    <LanguageProvider defaultLanguage="en">
      <ProxyProvider>
        {cardCount > 0 && <CardAdder count={cardCount} />}
        {children}
      </ProxyProvider>
    </LanguageProvider>
  );
}

// Helper component to add cards to the context
function CardAdder({ count }: { count: number }) {
  const { addCard } = useProxy();

  React.useEffect(() => {
    for (let i = 0; i < count; i++) {
      addCard(`card${i}`, 1);
    }
  }, [addCard, count]);

  return null;
}

describe('FloatingProxyButton', () => {
  it('should not render when no cards are selected', () => {
    const onOpenModal = vi.fn();
    const { container } = render(
      <TestWrapper>
        <FloatingProxyButton onOpenModal={onOpenModal} />
      </TestWrapper>
    );

    expect(container.firstChild).toBeNull();
  });

  it('should render when cards are selected', () => {
    const onOpenModal = vi.fn();

    function TestComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 2);
      }, [addCard]);

      return <FloatingProxyButton onOpenModal={onOpenModal} />;
    }

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    expect(screen.getByText(/cards selected/i)).toBeInTheDocument();
  });

  it('should display correct total card count', () => {
    const onOpenModal = vi.fn();

    function TestComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 2);
        addCard('card2', 3);
      }, [addCard]);

      return <FloatingProxyButton onOpenModal={onOpenModal} />;
    }

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    expect(screen.getByText(/5/)).toBeInTheDocument();
  });

  it('should call onOpenModal when Print Proxies button is clicked', async () => {
    const onOpenModal = vi.fn();
    const user = userEvent.setup();

    function TestComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 1);
      }, [addCard]);

      return <FloatingProxyButton onOpenModal={onOpenModal} />;
    }

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    const printButton = screen.getByRole('button', { name: /print proxies/i });
    await user.click(printButton);

    expect(onOpenModal).toHaveBeenCalledTimes(1);
  });

  it('should clear all selections when Clear button is clicked', async () => {
    const onOpenModal = vi.fn();
    const user = userEvent.setup();

    function TestComponent() {
      const { addCard, selectedCards } = useProxy();

      React.useEffect(() => {
        addCard('card1', 1);
      }, [addCard]);

      return (
        <>
          <FloatingProxyButton onOpenModal={onOpenModal} />
          <div data-testid="card-count">{selectedCards.length}</div>
        </>
      );
    }

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    expect(screen.getByTestId('card-count')).toHaveTextContent('1');

    const clearButton = screen.getByRole('button', { name: /clear/i });
    await user.click(clearButton);

    // After clearing, the component should unmount (no cards selected)
    expect(screen.queryByRole('button', { name: /print proxies/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('card-count')).toHaveTextContent('0');
  });

  it('should display singular form for 1 card', () => {
    const onOpenModal = vi.fn();

    function TestComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 1);
      }, [addCard]);

      return <FloatingProxyButton onOpenModal={onOpenModal} />;
    }

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    // Should show singular form (no 's')
    const badge = screen.getByText(/1.*selected/i);
    expect(badge).toBeInTheDocument();
  });

  it('should have correct styling classes', () => {
    const onOpenModal = vi.fn();

    function TestComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 1);
      }, [addCard]);

      return <FloatingProxyButton onOpenModal={onOpenModal} />;
    }

    const { container } = render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    const floatingDiv = container.querySelector('.fixed.bottom-8.right-8');
    expect(floatingDiv).toBeInTheDocument();
    expect(floatingDiv).toHaveClass('z-50');
  });
});
