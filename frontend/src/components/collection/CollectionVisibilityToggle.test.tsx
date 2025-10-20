import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CollectionVisibilityToggle } from './CollectionVisibilityToggle';
import { LanguageProvider } from '@/i18n/LanguageContext';

// Mock AuthContext
const mockToggleCollectionVisibility = vi.fn();
const mockUser = {
  id: 'user-123',
  username: 'testuser',
  email: 'test@example.com',
  isPublicCollection: false,
  preferredLanguage: 'en' as const,
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    toggleCollectionVisibility: mockToggleCollectionVisibility,
  }),
}));

// Mock console.error to avoid test output pollution
const originalConsoleError = console.error;
beforeEach(() => {
  console.error = vi.fn();
});

afterEach(() => {
  console.error = originalConsoleError;
});

describe('CollectionVisibilityToggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser.isPublicCollection = false;
  });

  const renderComponent = () => {
    // Force English language for consistent tests
    localStorage.setItem('preferredLanguage', 'en');
    return render(
      <LanguageProvider>
        <CollectionVisibilityToggle />
      </LanguageProvider>
    );
  };

  it('should render toggle with label and description', () => {
    renderComponent();

    expect(screen.getByText('Public Collection')).toBeInTheDocument();
    expect(screen.getByText(/Allow others to view your collection/i)).toBeInTheDocument();
  });

  it('should show toggle in off state when collection is private', () => {
    mockUser.isPublicCollection = false;
    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    expect(toggle).toHaveClass('bg-gray-600');
  });

  it('should show toggle in on state when collection is public', () => {
    mockUser.isPublicCollection = true;
    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    expect(toggle).toHaveClass('bg-purple-600');
  });

  it('should call toggleCollectionVisibility when clicked', async () => {
    mockUser.isPublicCollection = false;
    mockToggleCollectionVisibility.mockResolvedValue(undefined);

    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mockToggleCollectionVisibility).toHaveBeenCalledWith(true);
    });
  });

  it('should toggle from public to private', async () => {
    mockUser.isPublicCollection = true;
    mockToggleCollectionVisibility.mockResolvedValue(undefined);

    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mockToggleCollectionVisibility).toHaveBeenCalledWith(false);
    });
  });

  it('should disable toggle while loading', async () => {
    mockUser.isPublicCollection = false;
    let resolveToggle: () => void;
    mockToggleCollectionVisibility.mockImplementation(() => new Promise(resolve => {
      resolveToggle = resolve as () => void;
    }));

    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(toggle).toBeDisabled();
      expect(toggle).toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    // Resolve the promise
    resolveToggle!();

    await waitFor(() => {
      expect(toggle).not.toBeDisabled();
    });
  });

  it('should show alert on error', async () => {
    mockUser.isPublicCollection = false;
    mockToggleCollectionVisibility.mockRejectedValue(new Error('Network error'));

    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Failed to toggle collection visibility');
    });

    alertSpy.mockRestore();
  });

  it('should re-enable toggle after error', async () => {
    mockUser.isPublicCollection = false;
    mockToggleCollectionVisibility.mockRejectedValue(new Error('Network error'));

    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    renderComponent();

    const toggle = screen.getByRole('button', { name: /Toggle collection visibility/i });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(toggle).not.toBeDisabled();
    });

    alertSpy.mockRestore();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <LanguageProvider>
        <CollectionVisibilityToggle className="custom-class" />
      </LanguageProvider>
    );

    const wrapper = container.querySelector('.custom-class');
    expect(wrapper).toBeInTheDocument();
  });
});
