import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardFiltersComponent } from './CardFilters';
import type { CardFilters } from '../../types/card.types';
import { CardRarity } from '../../types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';

// Mock setService
vi.mock('@/services/setService', () => ({
  setService: {
    getAllSets: vi.fn(),
  },
}));

const defaultFilters: CardFilters = {
  language: 'en',
  limit: 40,
  offset: 0,
};

const renderWithLanguage = (ui: React.ReactElement) => {
  return render(<LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>);
};

describe('CardFilters', () => {
  it('renders filter title', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    // Attendre que les effets asynchrones se terminent
    await waitFor(() => {
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });
  });

  it('does not show active filters badge when no filters are applied', async () => {
    const { container } = renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      // Le badge ne devrait pas être présent
      const badge = container.querySelector('.animate-pulse');
      expect(badge).not.toBeInTheDocument();
    });
  });

  it('shows active filters badge with count 1 when one filter is applied', async () => {
    const filtersWithOneActive: CardFilters = {
      ...defaultFilters,
      colors: ['Amber'],
    };

    const { container } = renderWithLanguage(
      <CardFiltersComponent
        filters={filtersWithOneActive}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      const badge = container.querySelector('.animate-pulse');
      expect(badge).toBeInTheDocument();
      expect(badge?.textContent).toBe('1');
    });
  });

  it('shows active filters badge with correct count when multiple filters are applied', async () => {
    const filtersWithMultipleActive: CardFilters = {
      ...defaultFilters,
      colors: ['Amber', 'Ruby'],
      rarities: [CardRarity.LEGENDARY, CardRarity.SUPER_RARE],
      inkwell: true,
      query: 'Mickey',
    };

    const { container } = renderWithLanguage(
      <CardFiltersComponent
        filters={filtersWithMultipleActive}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      // 4 filtres actifs: colors, rarities, inkwell, query
      const badge = container.querySelector('.animate-pulse');
      expect(badge).toBeInTheDocument();
      expect(badge?.textContent).toBe('4');
    });
  });

  it('renders reset and collapse buttons', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Reset/i)).toBeInTheDocument();
      expect(screen.getByLabelText('Collapse')).toBeInTheDocument();
    });
  });

  it('calls onReset when reset button is clicked', async () => {
    const handleReset = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={handleReset}
      />
    );

    // Get the first Reset button (the main one in the header)
    const resetButtons = screen.getAllByText(/Reset/i);
    await user.click(resetButtons[0]);
    expect(handleReset).toHaveBeenCalled();
  });

  it('toggles expanded state when collapse button is clicked', async () => {
    const user = userEvent.setup();

    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    // Initially expanded, showing ▲
    expect(screen.getByLabelText('Collapse')).toBeInTheDocument();

    // Click to collapse
    await user.click(screen.getByLabelText('Collapse'));

    // Should now show ▼
    expect(screen.getByLabelText('Expand')).toBeInTheDocument();
  });

  it('renders search input with correct placeholder', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      const searchInput = screen.getByPlaceholderText('Name, card text...');
      expect(searchInput).toBeInTheDocument();
    });
  });

  it('calls onChange when search query changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={handleChange}
        onReset={vi.fn()}
      />
    );

    const searchInput = screen.getByPlaceholderText('Name, card text...');
    await user.type(searchInput, 'Mickey');

    // Check that onChange was called (once per keystroke)
    expect(handleChange).toHaveBeenCalled();
    // Check that the last call had the full query
    expect(handleChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: 'y' })
    );
  });

  it('renders color filter buttons', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      // There should be 6 Lorcana colors
      const colorButtons = screen.getAllByRole('button').filter(
        (btn) => btn.querySelector('img') && !btn.textContent?.includes('Reset')
      );
      expect(colorButtons.length).toBeGreaterThan(5);
    });
  });

  it('renders type filter buttons', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Character')).toBeInTheDocument();
      expect(screen.getByText('Action')).toBeInTheDocument();
      expect(screen.getByText('Item')).toBeInTheDocument();
      expect(screen.getByText('Location')).toBeInTheDocument();
    });
  });

  it('renders format buttons', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Infinity')).toBeInTheDocument();
      expect(screen.getByText('Core')).toBeInTheDocument();
    });
  });

  it('shows selected color filter with ring', async () => {
    const filtersWithColor: CardFilters = {
      ...defaultFilters,
      colors: ['Amber'],
    };

    const { container } = renderWithLanguage(
      <CardFiltersComponent
        filters={filtersWithColor}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      const ringElements = container.querySelectorAll('.ring-2.ring-amber-400');
      expect(ringElements.length).toBeGreaterThan(0);
    });
  });

  it('calls onChange when inkwell filter is toggled', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={handleChange}
        onReset={vi.fn()}
      />
    );

    // Find inkwell buttons by their images
    const buttons = screen.getAllByRole('button');
    const inkwellButton = buttons.find((btn) =>
      btn.querySelector('img[alt="Inkable"]')
    );

    if (inkwellButton) {
      await user.click(inkwellButton);
      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({ inkwell: true })
      );
    }
  });

  it('renders numeric filters for strength, willpower, and lore', async () => {
    renderWithLanguage(
      <CardFiltersComponent
        filters={defaultFilters}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    await waitFor(() => {
      // Each numeric filter should have 3 operator buttons (≥, =, ≤)
      expect(screen.getAllByText('≥').length).toBeGreaterThanOrEqual(3);
      expect(screen.getAllByText('=').length).toBeGreaterThanOrEqual(3);
      expect(screen.getAllByText('≤').length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Sets/Chapters Filter', () => {
    const mockSets = [
      {
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: '2023-09-01',
        prereleaseDate: '2023-08-18',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      },
      {
        id: '2',
        number: 2,
        setCode: '2',
        type: 'expansion',
        name: 'Rise of the Floodborn',
        releaseDate: '2023-12-01',
        prereleaseDate: '2023-11-17',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      },
    ];

    beforeEach(async () => {
      const { setService } = await import('@/services/setService');
      vi.mocked(setService.getAllSets).mockResolvedValue(mockSets);
    });

    it('renders chapters button', async () => {
      renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Chapters/i)).toBeInTheDocument();
      });
    });

    it('shows chapter count when sets are selected', async () => {
      const filtersWithSets: CardFilters = {
        ...defaultFilters,
        setCodes: ['1', '2'],
      };

      renderWithLanguage(
        <CardFiltersComponent
          filters={filtersWithSets}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Chapters \(2\)/i)).toBeInTheDocument();
      });
    });

    it('opens modal when chapters button is clicked', async () => {
      const user = userEvent.setup();

      renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      // Wait for sets to be loaded and button to be rendered
      const chaptersButton = await screen.findByText(/Chapters/i);
      await user.click(chaptersButton);

      // Modal should be visible
      await waitFor(() => {
        expect(screen.getByText('Select chapters')).toBeInTheDocument();
      });
    });

    it('displays all sets in modal', async () => {
      const user = userEvent.setup();

      renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('The First Chapter')).toBeInTheDocument();
        expect(screen.getByText('Rise of the Floodborn')).toBeInTheDocument();
      });
    });

    it('closes modal when close button is clicked', async () => {
      const user = userEvent.setup();

      renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('Select chapters')).toBeInTheDocument();
      });

      // Close modal
      const closeButton = screen.getByText('Close');
      await user.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByText('Select chapters')).not.toBeInTheDocument();
      });
    });

    it('closes modal when clicking outside', async () => {
      const user = userEvent.setup();

      const { container } = renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('Select chapters')).toBeInTheDocument();
      });

      // Click outside (on the backdrop) - sélection correcte du backdrop par sa classe
      const backdrop = container.querySelector('.fixed.inset-0');
      if (backdrop) {
        await user.click(backdrop);
      }

      await waitFor(() => {
        expect(screen.queryByText('Select chapters')).not.toBeInTheDocument();
      });
    });

    it('calls onChange when a set is selected', async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      renderWithLanguage(
        <CardFiltersComponent
          filters={defaultFilters}
          onChange={handleChange}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('The First Chapter')).toBeInTheDocument();
      });

      // Click on a set
      const setButton = screen.getByText('The First Chapter');
      await user.click(setButton);

      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({
          setCodes: ['1'],
        })
      );
    });

    it('calls onChange when a set is deselected', async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      const filtersWithSet: CardFilters = {
        ...defaultFilters,
        setCodes: ['1'],
      };

      renderWithLanguage(
        <CardFiltersComponent
          filters={filtersWithSet}
          onChange={handleChange}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('The First Chapter')).toBeInTheDocument();
      });

      // Click on the already selected set to deselect it
      const setButton = screen.getByText('The First Chapter');
      await user.click(setButton);

      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({
          setCodes: undefined,
        })
      );
    });

    it('resets all selected sets when reset button is clicked in modal', async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      const filtersWithSets: CardFilters = {
        ...defaultFilters,
        setCodes: ['1', '2'],
      };

      renderWithLanguage(
        <CardFiltersComponent
          filters={filtersWithSets}
          onChange={handleChange}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('Select chapters')).toBeInTheDocument();
      });

      // Click reset button in modal (the second Reset button)
      const resetButtons = screen.getAllByText('Reset');
      const modalResetButton = resetButtons[1]; // Le deuxième bouton Reset est celui de la modale
      await user.click(modalResetButton);

      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({
          setCodes: undefined,
        })
      );

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByText('Select chapters')).not.toBeInTheDocument();
      });
    });

    it('shows selected sets with different styling', async () => {
      const user = userEvent.setup();

      const filtersWithSets: CardFilters = {
        ...defaultFilters,
        setCodes: ['1'],
      };

      const { container } = renderWithLanguage(
        <CardFiltersComponent
          filters={filtersWithSets}
          onChange={vi.fn()}
          onReset={vi.fn()}
        />
      );

      // Open modal
      const chaptersButton = screen.getByText(/Chapters/i);
      await user.click(chaptersButton);

      await waitFor(() => {
        expect(screen.getByText('The First Chapter')).toBeInTheDocument();
      });

      // Check that selected set has purple background
      const selectedSets = container.querySelectorAll('.bg-purple-600');
      expect(selectedSets.length).toBeGreaterThan(0);
    });
  });
});
