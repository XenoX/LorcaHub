import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { ProxyModal } from './ProxyModal';
import { ProxyProvider, useProxy } from '../../contexts/ProxyContext';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as pdfGenerator from '../../utils/pdfGenerator';
import type { CardType, CardRarity } from '../../types/card.types';

// Mock the PDF generator
vi.mock('../../utils/pdfGenerator', () => ({
  generateProxyPDF: vi.fn(),
}));

// Mock card service
vi.mock('../../services/cardService', () => ({
  cardService: {
    getCardById: vi.fn((id: string) =>
      Promise.resolve({
        id,
        globalId: 1,
        type: 'CHARACTER' as CardType,
        colors: ['Amber'],
        cost: 3,
        inkwell: true,
        strength: 2,
        willpower: 3,
        lore: 1,
        rarity: 'COMMON' as CardRarity,
        setCode: 'TFC',
        number: 1,
        variant: null,
        moveCost: null,
        imageUrl: 'https://example.com/image.jpg',
        imageFoilUrl: null,
        artists: ['Artist'],
        subtypes: [],
        coreAllowed: true,
        infinityAllowed: true,
        coreBannedSince: null,
        infinityBannedSince: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        translations: [
          {
            id: '1',
            cardId: id,
            language: 'en',
            name: `Card ${id}`,
            version: 'Test Version',
            fullName: `Card ${id} - Test Version`,
            text: 'Card text',
            flavorText: 'Flavor',
            imageUrl: 'https://example.com/image.jpg',
          },
        ],
      })
    ),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider defaultLanguage="en">
        <ProxyProvider>{children}</ProxyProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

function TestComponent({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { addCard } = useProxy();

  React.useEffect(() => {
    if (isOpen) {
      addCard('card1', 2);
      addCard('card2', 3);
    }
  }, [isOpen, addCard]);

  return <ProxyModal isOpen={isOpen} onClose={onClose} />;
}

describe('ProxyModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('should not render when closed', () => {
    const onClose = vi.fn();
    const { container } = render(
      <TestWrapper>
        <ProxyModal isOpen={false} onClose={onClose} />
      </TestWrapper>
    );

    expect(container.firstChild).toBeNull();
  });

  it('should render when open', () => {
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    expect(screen.getByRole('heading', { name: /print proxies/i })).toBeInTheDocument();
  });

  it('should display loading state while fetching cards', () => {
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('should display card list after loading', async () => {
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1 - Test Version/i)).toBeInTheDocument();
      expect(screen.getByText(/Card card2 - Test Version/i)).toBeInTheDocument();
    });
  });

  it('should display correct quantities', async () => {
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      const quantities = screen.getAllByText(/^[0-9]+$/);
      expect(quantities).toHaveLength(2); // Two cards with quantities
    });
  });

  it('should increment quantity when + button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const plusButtons = screen.getAllByRole('button', { name: '+' });
    await user.click(plusButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument(); // 2 + 1 = 3
    });
  });

  it('should decrement quantity when - button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const minusButtons = screen.getAllByRole('button', { name: '−' });
    await user.click(minusButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument(); // 2 - 1 = 1
    });
  });

  it('should remove card when remove button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: '' }); // SVG buttons
    const deleteButton = deleteButtons.find(btn =>
      btn.querySelector('path[d*="19 7l"]') // Path for trash icon
    );

    if (deleteButton) {
      await user.click(deleteButton);
    }

    await waitFor(() => {
      expect(screen.queryByText(/Card card1/i)).not.toBeInTheDocument();
    });
  });

  it('should display total card count', async () => {
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/5.*total/i)).toBeInTheDocument(); // 2 + 3 = 5
    });
  });

  it('should call onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /print proxies/i })).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: '' }); // X button (SVG)
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should generate PDF when Generate PDF button is clicked', async () => {
    const mockPdfBytes = new Uint8Array([1, 2, 3, 4]);
    vi.mocked(pdfGenerator.generateProxyPDF).mockResolvedValue(mockPdfBytes);

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByRole('button', { name: /generate pdf/i });
    await user.click(generateButton);

    await waitFor(() => {
      expect(pdfGenerator.generateProxyPDF).toHaveBeenCalled();
      expect(screen.getByText(/pdf generated successfully/i)).toBeInTheDocument();
    });
  });

  it('should show printing instructions after PDF generation', async () => {
    const mockPdfBytes = new Uint8Array([1, 2, 3, 4]);
    vi.mocked(pdfGenerator.generateProxyPDF).mockResolvedValue(mockPdfBytes);

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByRole('button', { name: /generate pdf/i });
    await user.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText(/printing instructions/i)).toBeInTheDocument();
      expect(screen.getByText(/A4/i)).toBeInTheDocument();
      expect(screen.getByText(/63x88mm/i)).toBeInTheDocument();
    });
  });

  it('should show download button after PDF generation', async () => {
    const mockPdfBytes = new Uint8Array([1, 2, 3, 4]);
    vi.mocked(pdfGenerator.generateProxyPDF).mockResolvedValue(mockPdfBytes);

    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <TestComponent isOpen={true} onClose={onClose} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const generateButton = screen.getByRole('button', { name: /generate pdf/i });
    await user.click(generateButton);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
    });
  });

  it('should disable generate button when no cards selected', () => {
    const onClose = vi.fn();

    function EmptyTestComponent() {
      return <ProxyModal isOpen={true} onClose={onClose} />;
    }

    render(
      <TestWrapper>
        <EmptyTestComponent />
      </TestWrapper>
    );

    const generateButton = screen.getByRole('button', { name: /generate pdf/i });
    expect(generateButton).toBeDisabled();
  });

  it('should cap quantity at 99', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    function LargeQuantityComponent() {
      const { addCard } = useProxy();

      React.useEffect(() => {
        addCard('card1', 98);
      }, [addCard]);

      return <ProxyModal isOpen={true} onClose={onClose} />;
    }

    render(
      <TestWrapper>
        <LargeQuantityComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Card card1/i)).toBeInTheDocument();
    });

    const plusButtons = screen.getAllByRole('button', { name: '+' });
    await user.click(plusButtons[0]);
    await user.click(plusButtons[0]); // Try to go over 99

    // Should remain at 99
    const quantities = screen.getAllByText(/^99$/);
    expect(quantities.length).toBeGreaterThan(0);
  });
});
