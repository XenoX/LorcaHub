import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';
import { api } from '../services/api';

// Types
export type UserRole = 'USER' | 'MODERATOR' | 'ADMIN';

interface User {
  id: string;
  username: string | null;
  email: string | null;
  discordId: string | null;
  discordUsername: string | null;
  avatar: string | null;
  preferredLanguage: string;
  preferredCurrency: string;
  isPublicCollection: boolean;
  isPublicWishlist: boolean;
  isPublicForTrade: boolean;
  displayName: string;
  createdAt: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string) => Promise<void>;
  loginWithToken: (token: string, user: User) => void;
  logout: () => void;
  updateUsername: (username: string | null) => Promise<void>;
  updateLanguage: (language: string) => Promise<void>;
  updateCurrency: (currency: string) => Promise<void>;
  toggleCollectionVisibility: (isPublic: boolean) => Promise<void>;
  toggleWishlistVisibility: (isPublic: boolean) => Promise<void>;
  toggleTradeVisibility: (isPublic: boolean) => Promise<void>;
  refreshUser: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  restoreAccount: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isModerator: boolean;
}

// Créer le contexte
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Configuration axios
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Provider
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Charger le token depuis localStorage au démarrage
  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token');
    if (storedToken) {
      login(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  // Configurer axios avec le token
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Connexion : stocker le token et récupérer les infos utilisateur
  const login = async (newToken: string) => {
    try {
      setLoading(true);

      // Stocker le token
      localStorage.setItem('auth_token', newToken);
      setToken(newToken);

      // Récupérer les informations utilisateur
      const response = await axios.get<User>(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${newToken}`,
        },
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error fetching user info:', error);
      // En cas d'erreur, déconnecter l'utilisateur
      logout();
    } finally {
      setLoading(false);
    }
  };

  // Connexion directe avec token et données utilisateur (pour impersonation dev)
  const loginWithToken = (newToken: string, userData: User) => {
    // Stocker le token
    localStorage.setItem('auth_token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  // Déconnexion : supprimer le token et les infos utilisateur
  const logout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  // Mettre à jour le username
  const updateUsername = async (username: string | null) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/username`, {
        username,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error updating username:', error);
      throw error;
    }
  };

  // Mettre à jour la langue préférée
  const updateLanguage = async (language: string) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/language`, {
        language,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error updating language:', error);
      throw error;
    }
  };

  // Mettre à jour la devise préférée
  const updateCurrency = async (currency: string) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/currency`, {
        currency,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error updating currency:', error);
      throw error;
    }
  };

  // Toggle collection visibility
  const toggleCollectionVisibility = async (isPublic: boolean) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/collection-visibility`, {
        isPublic,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error toggling collection visibility:', error);
      throw error;
    }
  };

  // Toggle wishlist visibility
  const toggleWishlistVisibility = async (isPublic: boolean) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/wishlist-visibility`, {
        isPublic,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error toggling wishlist visibility:', error);
      throw error;
    }
  };

  // Toggle trade list visibility
  const toggleTradeVisibility = async (isPublic: boolean) => {
    try {
      const response = await axios.patch<User>(`${API_URL}/api/auth/trade-visibility`, {
        isPublic,
      });

      setUser(response.data);
    } catch (error) {
      console.error('Error toggling trade list visibility:', error);
      throw error;
    }
  };

  // Refresh user data
  const refreshUser = async () => {
    if (!token) return;
    try {
      const response = await axios.get<User>(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUser(response.data);
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  // Delete account (GDPR - Right to erasure)
  const deleteAccount = async () => {
    try {
      await api.delete('/users/me');
      // Logout after successful deletion
      logout();
    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    }
  };

  // Restore a soft-deleted account
  const restoreAccount = async () => {
    try {
      const response = await axios.post<{ user: User }>(`${API_URL}/api/auth/restore-account`);
      setUser(response.data.user);
    } catch (error) {
      console.error('Error restoring account:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    token,
    loading,
    login,
    loginWithToken,
    logout,
    updateUsername,
    updateLanguage,
    updateCurrency,
    toggleCollectionVisibility,
    toggleWishlistVisibility,
    toggleTradeVisibility,
    refreshUser,
    deleteAccount,
    restoreAccount,
    isAuthenticated: !!user && !!token,
    isAdmin: user?.role === 'ADMIN',
    isModerator: user?.role === 'MODERATOR' || user?.role === 'ADMIN',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook personnalisé pour utiliser le contexte
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
