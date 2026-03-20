import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import axios from 'axios';

// Mock axios
vi.mock('axios');
const mockedAxios = axios as typeof axios & {
  get: ReturnType<typeof vi.fn>;
  patch: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  defaults: typeof axios.defaults;
};

// Mock api instance
const mockApiDelete = vi.fn();
vi.mock('../services/api', () => ({
  api: {
    delete: (...args: unknown[]) => mockApiDelete(...args),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('AuthContext', () => {
  const mockUser = {
    id: '1',
    username: 'testuser',
    email: 'test@example.com',
    discordId: 'discord123',
    discordUsername: 'discordUser',
    avatar: 'https://example.com/avatar.png',
    preferredLanguage: 'fr',
    displayName: 'testuser',
    createdAt: '2024-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    // Masquer les console.error pendant les tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    localStorageMock.clear();
    vi.restoreAllMocks();
  });

  it('should provide initial auth state', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should login successfully and fetch user info', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.token).toBe('fake-token');
      expect(result.current.isAuthenticated).toBe(true);
      expect(localStorageMock.getItem('auth_token')).toBe('fake-token');
    });
  });

  it('should handle login error and logout', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
      expect(result.current.token).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorageMock.getItem('auth_token')).toBeNull();
    });
  });

  it('should logout successfully', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // First login
    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // Then logout
    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorageMock.getItem('auth_token')).toBeNull();
  });

  it('should update username successfully', async () => {
    const updatedUser = { ...mockUser, username: 'newusername', displayName: 'newusername' };
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });
    mockedAxios.patch.mockResolvedValueOnce({ data: updatedUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // First login
    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user?.username).toBe('testuser');
    });

    // Update username
    await act(async () => {
      await result.current.updateUsername('newusername');
    });

    await waitFor(() => {
      expect(result.current.user?.username).toBe('newusername');
      expect(result.current.user?.displayName).toBe('newusername');
    });
  });

  it('should handle update username error', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });
    mockedAxios.patch.mockRejectedValueOnce(new Error('Update failed'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // First login
    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user?.username).toBe('testuser');
    });

    // Try to update username (should fail)
    await expect(async () => {
      await act(async () => {
        await result.current.updateUsername('newusername');
      });
    }).rejects.toThrow();

    // User should remain unchanged
    expect(result.current.user?.username).toBe('testuser');
  });

  it('should restore session from localStorage on mount', async () => {
    localStorageMock.setItem('auth_token', 'stored-token');
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.token).toBe('stored-token');
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  it('should clear invalid token from localStorage', async () => {
    localStorageMock.setItem('auth_token', 'invalid-token');
    mockedAxios.get.mockRejectedValueOnce(new Error('Invalid token'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.user).toBeNull();
      expect(result.current.token).toBeNull();
      expect(localStorageMock.getItem('auth_token')).toBeNull();
    });
  });

  it('should update axios headers when token changes', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login('test-token');
    });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // Axios defaults should have Authorization header
    expect(mockedAxios.defaults.headers.common['Authorization']).toBe('Bearer test-token');

    // Logout
    act(() => {
      result.current.logout();
    });

    // Authorization header should be removed
    expect(mockedAxios.defaults.headers.common['Authorization']).toBeUndefined();
  });

  it('should update preferred language successfully', async () => {
    const updatedUser = { ...mockUser, preferredLanguage: 'de' };
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });
    mockedAxios.patch.mockResolvedValueOnce({ data: updatedUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // First login
    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user?.preferredLanguage).toBe('fr');
    });

    // Update language
    await act(async () => {
      await result.current.updateLanguage('de');
    });

    await waitFor(() => {
      expect(result.current.user?.preferredLanguage).toBe('de');
    });

    expect(mockedAxios.patch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/language'),
      { language: 'de' }
    );
  });

  it('should handle update language error', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockUser });
    mockedAxios.patch.mockRejectedValueOnce(new Error('Language update failed'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // First login
    await act(async () => {
      await result.current.login('fake-token');
    });

    await waitFor(() => {
      expect(result.current.user?.preferredLanguage).toBe('fr');
    });

    // Try to update language (should fail)
    await expect(async () => {
      await act(async () => {
        await result.current.updateLanguage('de');
      });
    }).rejects.toThrow();

    // User should remain unchanged
    expect(result.current.user?.preferredLanguage).toBe('fr');
  });
});
