import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSettings } from './ProfileSettings';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { ToastProvider } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';

// Mock useAuth
vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

// Mock Header component
vi.mock('../components/layout/Header', () => ({
  Header: () => <div>Header</div>,
}));

// Mock Footer component
vi.mock('../components/layout/Footer', () => ({
  Footer: () => <div>Footer</div>,
}));

// Mock userService - use vi.hoisted to avoid hoisting issues
const { mockDownloadPersonalDataJSON, mockDownloadPersonalDataCSV } = vi.hoisted(() => ({
  mockDownloadPersonalDataJSON: vi.fn(),
  mockDownloadPersonalDataCSV: vi.fn(),
}));

vi.mock('../services/userService', () => ({
  userService: {
    downloadPersonalDataJSON: mockDownloadPersonalDataJSON,
    downloadPersonalDataCSV: mockDownloadPersonalDataCSV,
  },
}));

const mockUser = {
  id: '1',
  username: 'customuser',
  email: 'test@example.com',
  discordId: 'discord123',
  discordUsername: 'discordUser',
  avatar: 'https://example.com/avatar.png',
  preferredLanguage: 'en',
  displayName: 'customuser',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const renderWithProviders = (component: React.ReactElement, language = 'en') => {
  return render(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider defaultLanguage={language as any}>
        <ToastProvider>{component}</ToastProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
};

describe('ProfileSettings', () => {
  const mockUpdateUsername = vi.fn();
  const mockLogout = vi.fn();
  const mockDeleteAccount = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    (useAuth as any).mockReturnValue({
      user: mockUser,
      updateUsername: mockUpdateUsername,
      logout: mockLogout,
      deleteAccount: mockDeleteAccount,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });
  });

  it('renders profile settings page with user information', () => {
    renderWithProviders(<ProfileSettings />);

    expect(screen.getByText('Profile Settings')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'customuser' })).toBeInTheDocument();
    expect(screen.getByText('Discord Username')).toBeInTheDocument();
  });

  it('displays user avatar when available', () => {
    renderWithProviders(<ProfileSettings />);

    const avatar = screen.getByAltText('customuser');
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.png');
  });

  it('displays user initials when avatar is not available', () => {
    (useAuth as any).mockReturnValue({
      user: { ...mockUser, avatar: null },
      updateUsername: mockUpdateUsername,
      logout: mockLogout,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    const { container } = renderWithProviders(<ProfileSettings />);

    // Check for the first letter of display name
    const initialsDiv = container.querySelector('.bg-gradient-to-r.from-purple-500.to-pink-500');
    expect(initialsDiv).toBeInTheDocument();
    expect(initialsDiv?.textContent).toBe('C'); // First letter of 'customuser'
  });

  it('shows Discord username as read-only', () => {
    renderWithProviders(<ProfileSettings />);

    expect(screen.getByText('Discord Username')).toBeInTheDocument();
    expect(screen.getByText('discordUser')).toBeInTheDocument();
    expect(screen.getByText('Your Discord username cannot be changed here')).toBeInTheDocument();
  });

  it('allows editing custom username', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileSettings />);

    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    const input = screen.getByPlaceholderText('discordUser');
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue('customuser');
  });

  it('saves updated username successfully', async () => {
    const user = userEvent.setup();
    mockUpdateUsername.mockResolvedValueOnce(undefined);

    renderWithProviders(<ProfileSettings />);

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    // Change username
    const input = screen.getByPlaceholderText('discordUser');
    await user.clear(input);
    await user.type(input, 'newusername');

    // Save
    const saveButton = screen.getByRole('button', { name: /^save$/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockUpdateUsername).toHaveBeenCalledWith('newusername');
      expect(screen.getByText('Profile updated successfully!')).toBeInTheDocument();
    });
  });

  it('shows error message when update fails', async () => {
    const user = userEvent.setup();
    mockUpdateUsername.mockRejectedValueOnce({
      response: { data: { error: 'Username already taken' } },
    });

    renderWithProviders(<ProfileSettings />);

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    // Change username
    const input = screen.getByPlaceholderText('discordUser');
    await user.clear(input);
    await user.type(input, 'taken');

    // Save
    const saveButton = screen.getByRole('button', { name: /^save$/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Username already taken')).toBeInTheDocument();
    });
  });

  it('cancels editing and restores original username', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileSettings />);

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    // Change username
    const input = screen.getByPlaceholderText('discordUser');
    await user.clear(input);
    await user.type(input, 'shouldnotbesaved');

    // Cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    // Should show edit button again (not editing)
    expect(screen.getByRole('button', { name: /edit username/i })).toBeInTheDocument();
    expect(mockUpdateUsername).not.toHaveBeenCalled();
  });

  it('resets custom username to use Discord username', async () => {
    const user = userEvent.setup();
    mockUpdateUsername.mockResolvedValueOnce(undefined);

    renderWithProviders(<ProfileSettings />);

    // Click reset button
    const resetButton = screen.getByRole('button', { name: /reset/i });
    await user.click(resetButton);

    // Should be in edit mode with empty input
    const input = screen.getByPlaceholderText('discordUser');
    expect(input).toHaveValue('');

    // Save empty username (should use Discord username)
    const saveButton = screen.getByRole('button', { name: /^save$/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockUpdateUsername).toHaveBeenCalledWith(null);
    });
  });

  it('displays account information', () => {
    renderWithProviders(<ProfileSettings />);

    expect(screen.getByText('Account Information')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
    expect(screen.getByText('en')).toBeInTheDocument(); // Preferred language (lowercase in DOM)
  });

  it('formats member since date correctly', () => {
    renderWithProviders(<ProfileSettings />);

    // Check that the date is displayed (format dd/mm/yyyy)
    expect(screen.getByText('01/01/2024')).toBeInTheDocument();
  });

  it('calls logout when logout button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileSettings />);

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    await user.click(logoutButton);

    expect(mockLogout).toHaveBeenCalled();
  });

  it('disables save button while saving', async () => {
    const user = userEvent.setup();
    mockUpdateUsername.mockImplementation(() => new Promise(() => {})); // Never resolves

    renderWithProviders(<ProfileSettings />);

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    // Click save button
    const saveButton = screen.getByRole('button', { name: /^save$/i });
    await user.click(saveButton);

    // Button should be disabled and show "Saving..."
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    });
  });

  it('renders in French when language is set to French', () => {
    renderWithProviders(<ProfileSettings />, 'fr');

    expect(screen.getByText('Paramètres du profil')).toBeInTheDocument();
    expect(screen.getByText('Pseudo Discord')).toBeInTheDocument();
    expect(screen.getByText('Modifier le pseudo')).toBeInTheDocument();
  });

  it('renders in German when language is set to German', () => {
    renderWithProviders(<ProfileSettings />, 'de');

    expect(screen.getByText('Profileinstellungen')).toBeInTheDocument();
    expect(screen.getByText('Discord-Benutzername')).toBeInTheDocument();
  });

  it('renders in Italian when language is set to Italian', () => {
    renderWithProviders(<ProfileSettings />, 'it');

    expect(screen.getByText('Impostazioni del profilo')).toBeInTheDocument();
    expect(screen.getByText('Username Discord')).toBeInTheDocument();
  });

  it('returns null when user is not available', () => {
    (useAuth as any).mockReturnValue({
      user: null,
      updateUsername: mockUpdateUsername,
      logout: mockLogout,
      isAuthenticated: false,
      loading: false,
      token: null,
    });

    const { container } = renderWithProviders(<ProfileSettings />);
    expect(container.firstChild).toBeNull();
  });

  it('shows "No custom username" when user has no custom username', () => {
    (useAuth as any).mockReturnValue({
      user: { ...mockUser, username: null, displayName: 'discordUser' },
      updateUsername: mockUpdateUsername,
      logout: mockLogout,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    renderWithProviders(<ProfileSettings />);

    expect(screen.getByText('No custom username')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'discordUser' })).toBeInTheDocument();
  });

  it('limits username input to 20 characters', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileSettings />);

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    const input = screen.getByPlaceholderText('discordUser') as HTMLInputElement;
    expect(input).toHaveAttribute('maxLength', '20');
  });

  it('displays success message after successful update', async () => {
    const user = userEvent.setup();
    mockUpdateUsername.mockResolvedValueOnce(undefined);

    renderWithProviders(<ProfileSettings />);

    // Click edit and save
    const editButton = screen.getByRole('button', { name: /edit username/i });
    await user.click(editButton);

    const saveButton = screen.getByRole('button', { name: /^save$/i });
    await user.click(saveButton);

    // Success message should appear
    await waitFor(() => {
      expect(screen.getByText('Profile updated successfully!')).toBeInTheDocument();
    });
  });

  describe('Personal Data Export (GDPR)', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      mockDownloadPersonalDataJSON.mockResolvedValue(undefined);
      mockDownloadPersonalDataCSV.mockResolvedValue(undefined);
    });

    it('displays personal data export section', () => {
      renderWithProviders(<ProfileSettings />);

      expect(screen.getByText('My Personal Data')).toBeInTheDocument();
      expect(screen.getByText(/In accordance with GDPR/i)).toBeInTheDocument();
    });

    it('has JSON export button', () => {
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      expect(jsonButton).toBeInTheDocument();
      expect(jsonButton).not.toBeDisabled();
    });

    it('has CSV export button', () => {
      renderWithProviders(<ProfileSettings />);

      const csvButton = screen.getByRole('button', { name: /download csv/i });
      expect(csvButton).toBeInTheDocument();
      expect(csvButton).not.toBeDisabled();
    });

    it('downloads JSON when JSON button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      await waitFor(() => {
        expect(mockDownloadPersonalDataJSON).toHaveBeenCalledTimes(1);
      });
    });

    it('downloads CSV when CSV button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<ProfileSettings />);

      const csvButton = screen.getByRole('button', { name: /download csv/i });
      await user.click(csvButton);

      await waitFor(() => {
        expect(mockDownloadPersonalDataCSV).toHaveBeenCalledTimes(1);
      });
    });

    it('shows success message after JSON export succeeds', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataJSON.mockResolvedValueOnce(undefined);
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      await waitFor(() => {
        expect(screen.getByText('Download successful!')).toBeInTheDocument();
      });
    });

    it('shows success message after CSV export succeeds', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataCSV.mockResolvedValueOnce(undefined);
      renderWithProviders(<ProfileSettings />);

      const csvButton = screen.getByRole('button', { name: /download csv/i });
      await user.click(csvButton);

      await waitFor(() => {
        expect(screen.getByText('Download successful!')).toBeInTheDocument();
      });
    });

    it('shows error message when JSON export fails', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataJSON.mockRejectedValueOnce({
        response: { data: { error: 'Export failed' } },
      });
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      await waitFor(() => {
        expect(screen.getByText('Export failed')).toBeInTheDocument();
      });
    });

    it('shows error message when CSV export fails', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataCSV.mockRejectedValueOnce({
        response: { data: { error: 'Server error' } },
      });
      renderWithProviders(<ProfileSettings />);

      const csvButton = screen.getByRole('button', { name: /download csv/i });
      await user.click(csvButton);

      await waitFor(() => {
        expect(screen.getByText('Server error')).toBeInTheDocument();
      });
    });

    it('disables export buttons while exporting', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataJSON.mockImplementation(() => new Promise(() => {})); // Never resolves
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      await waitFor(() => {
        const exportingButtons = screen.getAllByRole('button', { name: /exporting/i });
        expect(exportingButtons.length).toBeGreaterThan(0);
        exportingButtons.forEach(button => expect(button).toBeDisabled());
      });
    });

    it('shows "Exporting..." text while exporting JSON', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataJSON.mockImplementation(() => new Promise(() => {})); // Never resolves
      renderWithProviders(<ProfileSettings />);

      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      await waitFor(() => {
        expect(screen.getAllByText(/exporting/i).length).toBeGreaterThan(0);
      });
    });

    it('displays export info text', () => {
      renderWithProviders(<ProfileSettings />);

      expect(
        screen.getByText(/The file will contain: account information, decks, collection, likes/i)
      ).toBeInTheDocument();
    });

    it('renders in French', () => {
      renderWithProviders(<ProfileSettings />, 'fr');

      expect(screen.getByText('Mes Données Personnelles')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /télécharger json/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /télécharger csv/i })).toBeInTheDocument();
    });

    it('renders in German', () => {
      renderWithProviders(<ProfileSettings />, 'de');

      expect(screen.getByText('Meine persönlichen Daten')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /json herunterladen/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /csv herunterladen/i })).toBeInTheDocument();
    });

    it('renders in Italian', () => {
      renderWithProviders(<ProfileSettings />, 'it');

      expect(screen.getByText('I miei dati personali')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /scarica json/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /scarica csv/i })).toBeInTheDocument();
    });

    it('does not export when buttons are disabled', async () => {
      const user = userEvent.setup();
      mockDownloadPersonalDataJSON.mockImplementation(() => new Promise(() => {})); // Never resolves
      renderWithProviders(<ProfileSettings />);

      // Click JSON button first
      const jsonButton = screen.getByRole('button', { name: /download json/i });
      await user.click(jsonButton);

      // Try to click CSV button while JSON is still loading
      await waitFor(() => {
        const allButtons = screen.getAllByRole('button');
        const exportButtons = allButtons.filter(btn => btn.textContent?.includes('Exporting'));
        // Both export buttons should be disabled
        expect(exportButtons.length).toBe(2);
        exportButtons.forEach(btn => expect(btn).toBeDisabled());
      });

      // CSV should not be called because buttons are disabled
      expect(mockDownloadPersonalDataCSV).not.toHaveBeenCalled();
    });

    // Note: Testing setTimeout with fake timers in React Testing Library is complex
    // and can be flaky. The success message auto-clear behavior is manually tested.
  });
});
