import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSettings } from './ProfileSettings';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

// Mock useAuth
vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

// Mock Header component
vi.mock('../components/layout/Header', () => ({
  Header: () => <div>Header</div>,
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
      <LanguageProvider defaultLanguage={language as any}>{component}</LanguageProvider>
    </BrowserRouter>
  );
};

describe('ProfileSettings', () => {
  const mockUpdateUsername = vi.fn();
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    (useAuth as any).mockReturnValue({
      user: mockUser,
      updateUsername: mockUpdateUsername,
      logout: mockLogout,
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
});
