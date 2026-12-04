import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../contexts/AuthContext';
import { Users, LogIn, Loader2 } from 'lucide-react';

interface DevUser {
  id: string;
  username: string | null;
  email: string;
  discordUsername: string | null;
  avatar: string | null;
  role: string;
  displayName: string;
  createdAt: string;
}

export function DevImpersonatePage() {
  // Only show this page in development (the dev content and its hooks are never mounted in production)
  if (import.meta.env.PROD) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center">
        <div className="text-white text-center">
          <h1 className="text-2xl font-bold mb-4">404 - Page Not Found</h1>
          <p>This page is only available in development mode.</p>
        </div>
      </div>
    );
  }

  return <DevImpersonateContent />;
}

function DevImpersonateContent() {
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<DevUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load all users on mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/auth/dev-users');
        if (response.ok) {
          const data = await response.json();
          setUsers(data);
        }
      } catch (err) {
        console.error('Failed to fetch users:', err);
      } finally {
        setLoadingUsers(false);
      }
    };

    fetchUsers();
  }, []);

  // Auto-focus the input field on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleImpersonate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/dev-impersonate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ identifier }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to impersonate user');
      }

      // Use the loginWithToken function from AuthContext
      loginWithToken(data.token, data.user);

      // Redirect to home page
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickImpersonate = async (username: string) => {
    setIdentifier(username);
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/dev-impersonate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ identifier: username }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to impersonate user');
      }

      loginWithToken(data.token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen page-bg flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto py-8 max-w-4xl">
        <div className="mb-8">
          <div className="bg-amber-900/30 border border-amber-700 rounded-lg p-4 mb-6">
            <h1 className="text-2xl font-bold text-amber-400 mb-2 flex items-center gap-2">
              <Users size={28} />
              Development: Impersonate User
            </h1>
            <p className="text-amber-200 text-sm">
              This page is only available in development mode. Use it to quickly test different user accounts.
            </p>
          </div>

          {/* Manual Impersonation Form */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4">Impersonate by Identifier</h2>
            <form onSubmit={handleImpersonate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  User ID, Email, Username, or Discord Username
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g., Player1, player1@test.com, or user ID"
                  className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-200 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <LogIn size={20} />
                {loading ? 'Impersonating...' : 'Impersonate User'}
              </button>
            </form>
          </div>

          {/* Quick Access Buttons */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-xl font-semibold text-white mb-4">Quick Access</h2>
            <p className="text-gray-400 text-sm mb-4">Click to quickly impersonate any user:</p>

            {loadingUsers ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-indigo-400" size={32} />
              </div>
            ) : users.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No users found</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {users.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => quickImpersonate(user.id)}
                    disabled={loading}
                    className="px-4 py-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.displayName} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-xs font-bold">
                          {user.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{user.displayName}</div>
                        <div className="text-xs text-gray-400 truncate">
                          {user.role === 'ADMIN' && '👑 '}
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mt-6">
            <h2 className="text-xl font-semibold text-white mb-4">How to Use</h2>
            <ul className="text-gray-300 space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span>Enter any user identifier (ID, email, username, or Discord username) in the form above</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span>Or click one of the quick access buttons to instantly log in as that user (all users from the database are listed)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span>You'll be automatically logged in and redirected to the home page</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span className="text-amber-400">This feature is disabled in production for security</span>
              </li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
