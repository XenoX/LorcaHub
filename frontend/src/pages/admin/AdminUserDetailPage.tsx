import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getUserById, toggleCardMarketBan } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { sortColors } from '../../components/cards/ColorIcon';

interface UserDetail {
  id: string;
  username: string | null;
  email: string | null;
  discordId: string | null;
  discordUsername: string | null;
  avatar: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  preferredLanguage: string;
  isPublicCollection: boolean;
  cardMarketBanned: boolean;
  createdAt: string;
  displayName: string;
  stats: {
    decksCount: number;
    likesCount: number;
    collectionCount: number;
    teamsCount: number;
  };
  decks?: Array<{
    id: string;
    name: string;
    format: string;
    colors: string[];
    isPublic: boolean;
    isOfficial: boolean;
    createdAt: string;
    _count: {
      likes: number;
    };
  }>;
  teamMemberships?: Array<{
    role: string;
    joinedAt: string;
    team: {
      id: string;
      name: string;
      tag: string;
      tagNumber: number;
    };
  }>;
}

export function AdminUserDetailPage() {
  const { t } = useLanguage();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banProcessing, setBanProcessing] = useState(false);

  useEffect(() => {
    if (id) {
      loadUserDetails(id);
    }
  }, [id]);

  const loadUserDetails = async (userId: string) => {
    try {
      setLoading(true);
      setError(null);

      const data = await getUserById(userId);
      setUser(data);
    } catch (err: any) {
      console.error('Error loading user details:', err);
      setError(err.response?.data?.error || 'Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCardMarketBan = async () => {
    if (!user || !id) return;
    try {
      setBanProcessing(true);
      const newBanned = !user.cardMarketBanned;
      await toggleCardMarketBan(id, newBanned);
      setUser({ ...user, cardMarketBanned: newBanned });
      showToast(
        newBanned ? t.admin.users.cardMarketBanEnabled : t.admin.users.cardMarketBanDisabled,
        'success'
      );
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.users.cardMarketBanFailed, 'error');
    } finally {
      setBanProcessing(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'MODERATOR':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/50';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  const getColorBadges = (colors: string[]) => {
    const colorMap: Record<string, string> = {
      Amber: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      Amethyst: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
      Emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
      Ruby: 'bg-red-500/20 text-red-400 border-red-500/50',
      Sapphire: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      Steel: 'bg-gray-500/20 text-gray-400 border-gray-500/50',
    };

    return sortColors(colors).map((color) => (
      <span
        key={color}
        className={`px-2 py-0.5 text-xs font-medium rounded border ${
          colorMap[color] || 'bg-gray-500/20 text-gray-400 border-gray-500/50'
        }`}
      >
        {color}
      </span>
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto">
                <svg
                  className="animate-spin text-purple-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.users.loading}</h2>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error || t.admin.users.userNotFound}</p>
            <Link
              to="/admin/users"
              className="mt-4 inline-block px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.users.backToUsers}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">{t.admin.users.userDetails}</h1>
          <Link
            to="/admin/users"
            className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.users.backToUsers}
          </Link>
        </div>

        {/* User Info Card */}
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
          <div className="flex items-start gap-6">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.displayName}
                className="w-24 h-24 rounded-full border-4 border-purple-500"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-3xl font-bold text-white">
                {user.displayName[0].toUpperCase()}
              </div>
            )}

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold text-white">{user.displayName}</h2>
                <span
                  className={`px-3 py-1 text-sm font-medium rounded-full border ${getRoleBadgeColor(
                    user.role
                  )}`}
                >
                  {user.role}
                </span>
                {user.cardMarketBanned && (
                  <span className="px-3 py-1 text-sm font-medium rounded-full border bg-red-500/20 text-red-400 border-red-500/50">
                    {t.admin.users.cardMarketBanned}
                  </span>
                )}
              </div>

              {/* CardMarket Ban Toggle - only visible for ADMIN viewing a USER */}
              {currentUser?.role === 'ADMIN' && user.role === 'USER' && (
                <div className="mt-2">
                  <button
                    onClick={handleToggleCardMarketBan}
                    disabled={banProcessing}
                    className={`px-3 py-1 text-xs font-medium rounded transition disabled:opacity-50 ${
                      user.cardMarketBanned
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                    }`}
                  >
                    {user.cardMarketBanned ? t.admin.users.unbanCardMarket : t.admin.users.banCardMarket}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                {user.username && (
                  <div>
                    <span className="text-gray-400">Username:</span>{' '}
                    <span className="text-white">{user.username}</span>
                  </div>
                )}
                {user.email && (
                  <div>
                    <span className="text-gray-400">Email:</span>{' '}
                    <span className="text-white">{user.email}</span>
                  </div>
                )}
                {user.discordUsername && (
                  <div>
                    <span className="text-gray-400">Discord:</span>{' '}
                    <span className="text-white">{user.discordUsername}</span>
                  </div>
                )}
                {user.discordId && (
                  <div>
                    <span className="text-gray-400">Discord ID:</span>{' '}
                    <span className="text-white font-mono text-xs">{user.discordId}</span>
                  </div>
                )}
                <div>
                  <span className="text-gray-400">Language:</span>{' '}
                  <span className="text-white">{user.preferredLanguage.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-gray-400">Collection:</span>{' '}
                  <span className={user.isPublicCollection ? 'text-green-400' : 'text-gray-400'}>
                    {user.isPublicCollection ? 'Public' : 'Private'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Joined:</span>{' '}
                  <span className="text-white">
                    {new Date(user.createdAt).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">User ID:</span>{' '}
                  <span className="text-white font-mono text-xs">{user.id}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">Decks</p>
            <p className="text-3xl font-bold text-purple-400">{user.stats.decksCount}</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">Likes Given</p>
            <p className="text-3xl font-bold text-pink-400">{user.stats.likesCount}</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">Collection Size</p>
            <p className="text-3xl font-bold text-amber-400">{user.stats.collectionCount}</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">Teams</p>
            <p className="text-3xl font-bold text-green-400">{user.stats.teamsCount}</p>
          </div>
        </div>

        {/* Teams */}
        {user.teamMemberships && user.teamMemberships.length > 0 && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 mb-6">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-xl font-semibold text-white">Teams</h3>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {user.teamMemberships.map((membership) => (
                  <div
                    key={membership.team.id}
                    className="flex items-center justify-between p-3 bg-gray-750 rounded-lg"
                  >
                    <div>
                      <p className="text-white font-medium">
                        {membership.team.name}{' '}
                        <span className="text-gray-400">
                          [{membership.team.tag}#{membership.team.tagNumber}]
                        </span>
                      </p>
                      <p className="text-sm text-gray-400">
                        Role: {membership.role} • Joined{' '}
                        {new Date(membership.joinedAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <Link
                      to={`/teams/${membership.team.id}`}
                      className="text-purple-400 hover:text-purple-300 text-sm transition-colors"
                      target="_blank"
                    >
                      View Team
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Recent Decks */}
        {user.decks && user.decks.length > 0 && (
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-xl font-semibold text-white">Recent Decks</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Format
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Colors
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Likes
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {user.decks.map((deck) => (
                    <tr key={deck.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4 text-sm text-white font-medium">{deck.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/50">
                          {deck.format}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">{getColorBadges(deck.colors)}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">{deck._count.likes}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          {deck.isOfficial && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-amber-500/20 text-amber-400 border-amber-500/50">
                              Official
                            </span>
                          )}
                          {deck.isPublic ? (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-green-500/20 text-green-400 border-green-500/50">
                              Public
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-gray-500/20 text-gray-400 border-gray-500/50">
                              Private
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <Link
                          to={`/decks/${deck.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                          target="_blank"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
