import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  getDuels,
  closeDuelRoom,
  type AdminDuel,
  type Pagination,
  type DuelRoomStatus,
  type DeckFormatType,
  type MatchFormatType,
} from '../../services/adminService';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, BarChart3, Users, Filter, X } from 'lucide-react';

type SortByType = 'createdAt' | 'status';

const DUEL_STATUSES: { value: DuelRoomStatus | ''; label: string }[] = [
  { value: '', label: 'Tous les statuts' },
  { value: 'WAITING', label: 'En attente' },
  { value: 'DECK_SELECTION', label: 'Sélection deck' },
  { value: 'TOSS', label: 'Tirage au sort' },
  { value: 'STARTING_HANDS', label: 'Main de départ' },
  { value: 'MULLIGAN', label: 'Mulligan' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'BETWEEN_GAMES', label: 'Entre parties' },
  { value: 'COMPLETED', label: 'Terminé' },
  { value: 'ABANDONED', label: 'Abandonné' },
];

const DECK_FORMATS: { value: DeckFormatType | ''; label: string }[] = [
  { value: '', label: 'Tous les formats' },
  { value: 'INFINITY', label: 'Infinity' },
  { value: 'CORE', label: 'Core' },
];

const MATCH_FORMATS: { value: MatchFormatType | ''; label: string }[] = [
  { value: '', label: 'Tous les matchs' },
  { value: 'BO1', label: 'BO1' },
  { value: 'BO3', label: 'BO3' },
  { value: 'BO5', label: 'BO5' },
];

export function AdminDuelsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [duels, setDuels] = useState<AdminDuel[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [closingRoomId, setClosingRoomId] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<DuelRoomStatus | ''>('');
  const [formatFilter, setFormatFilter] = useState<DeckFormatType | ''>('');
  const [matchFormatFilter, setMatchFormatFilter] = useState<MatchFormatType | ''>('');

  // Sorting
  const [sortBy, setSortBy] = useState<SortByType>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const hasFilters = statusFilter || formatFilter || matchFormatFilter;

  useEffect(() => {
    loadDuels();
  }, [currentPage, sortBy, sortOrder, statusFilter, formatFilter, matchFormatFilter]);

  const loadDuels = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getDuels({
        page: currentPage,
        limit: 20,
        status: statusFilter || undefined,
        format: formatFilter || undefined,
        matchFormat: matchFormatFilter || undefined,
        sortBy,
        sortOrder,
      });
      setDuels(data.duels);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading duels:', err);
      setError(err.response?.data?.error || 'Erreur lors du chargement des duels');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (column: SortByType) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setStatusFilter('');
    setFormatFilter('');
    setMatchFormatFilter('');
    setCurrentPage(1);
  };

  const handleCloseRoom = async (roomId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir fermer cette room de duel ?')) {
      return;
    }

    try {
      setClosingRoomId(roomId);
      await closeDuelRoom(roomId);
      // Reload duels list
      await loadDuels();
    } catch (err: any) {
      console.error('Error closing room:', err);
      alert(err.response?.data?.error || 'Erreur lors de la fermeture de la room');
    } finally {
      setClosingRoomId(null);
    }
  };

  const isRoomOpen = (status: DuelRoomStatus) => {
    return status !== 'COMPLETED' && status !== 'ABANDONED';
  };

  const SortableHeader = ({ column, label }: { column: SortByType; label: string }) => (
    <th
      className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-700 select-none transition-colors"
      onClick={() => handleSort(column)}
    >
      <span className="flex items-center gap-1">
        {label}
        {sortBy === column && (
          <span className="text-purple-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
        )}
      </span>
    </th>
  );

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      WAITING: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      DECK_SELECTION: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      TOSS: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
      STARTING_HANDS: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/50',
      MULLIGAN: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
      IN_PROGRESS: 'bg-green-500/20 text-green-400 border-green-500/50',
      BETWEEN_GAMES: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
      COMPLETED: 'bg-gray-500/20 text-gray-400 border-gray-500/50',
      ABANDONED: 'bg-red-500/20 text-red-400 border-red-500/50',
    };
    return statusColors[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/50';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getColorBadge = (color: string) => {
    const colorMap: Record<string, string> = {
      Amber: 'bg-amber-500',
      Amethyst: 'bg-purple-500',
      Emerald: 'bg-emerald-500',
      Ruby: 'bg-red-500',
      Sapphire: 'bg-blue-500',
      Steel: 'bg-gray-400',
    };
    return colorMap[color] || 'bg-gray-500';
  };

  const getFormatBadge = (format: string) => {
    if (format === 'INFINITY') {
      return 'bg-purple-500/20 text-purple-400 border-purple-500/50';
    }
    return 'bg-amber-500/20 text-amber-400 border-amber-500/50';
  };

  const getMatchFormatBadge = (matchFormat: string) => {
    const matchFormatColors: Record<string, string> = {
      BO1: 'bg-gray-500/20 text-gray-300 border-gray-500/50',
      BO3: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      BO5: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
    };
    return matchFormatColors[matchFormat] || 'bg-gray-500/20 text-gray-300 border-gray-500/50';
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Duels</h1>
              <p className="text-gray-400">Liste de tous les duels</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              Retour au dashboard
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-400" />
              <span className="text-gray-400 text-sm">Filtres:</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as DuelRoomStatus | '');
                setCurrentPage(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {DUEL_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
            <select
              value={formatFilter}
              onChange={(e) => {
                setFormatFilter(e.target.value as DeckFormatType | '');
                setCurrentPage(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {DECK_FORMATS.map((format) => (
                <option key={format.value} value={format.value}>
                  {format.label}
                </option>
              ))}
            </select>
            <select
              value={matchFormatFilter}
              onChange={(e) => {
                setMatchFormatFilter(e.target.value as MatchFormatType | '');
                setCurrentPage(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {MATCH_FORMATS.map((matchFormat) => (
                <option key={matchFormat.value} value={matchFormat.value}>
                  {matchFormat.label}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                onClick={resetFilters}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                Réinitialiser
              </button>
            )}
          </div>
          {pagination && (
            <p className="text-gray-400 text-sm mt-3">
              Affichage de {duels.length} sur {pagination.total} duels
            </p>
          )}
        </div>

        {/* Duels Table */}
        {loading ? (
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
              <h2 className="mt-4 text-xl text-gray-400">Chargement...</h2>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadDuels}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              Réessayer
            </button>
          </div>
        ) : duels.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">Aucun duel trouvé</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <SortableHeader column="createdAt" label="Date" />
                    <SortableHeader column="status" label="Status" />
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Format
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Match
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Hôte
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Invité
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Options
                    </th>
                    {isAdmin && (
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {duels.map((duel) => (
                    <tr key={duel.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {formatDate(duel.createdAt)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded border ${getStatusBadge(duel.status)}`}>
                          {duel.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded border ${getFormatBadge(duel.format)}`}>
                          {duel.format}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded border ${getMatchFormatBadge(duel.matchFormat)}`}>
                          {duel.matchFormat}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {duel.host ? (
                          <div className="flex items-center gap-2">
                            {duel.host.avatar ? (
                              <img
                                src={duel.host.avatar}
                                alt={duel.host.displayName}
                                className="w-8 h-8 rounded-full"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                                <span className="text-amber-400 text-xs font-semibold">
                                  {duel.host.displayName[0].toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm text-white">{duel.host.displayName}</p>
                              {duel.hostDeck && (
                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-gray-400 truncate max-w-[120px]">
                                    {duel.hostDeck.name}
                                  </span>
                                  <div className="flex gap-0.5">
                                    {duel.hostDeck.colors.map((color) => (
                                      <span
                                        key={color}
                                        className={`w-2 h-2 rounded-full ${getColorBadge(color)}`}
                                        title={color}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {duel.guest ? (
                          <div className="flex items-center gap-2">
                            {duel.guest.avatar ? (
                              <img
                                src={duel.guest.avatar}
                                alt={duel.guest.displayName}
                                className="w-8 h-8 rounded-full"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                                <span className="text-blue-400 text-xs font-semibold">
                                  {duel.guest.displayName[0].toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm text-white">{duel.guest.displayName}</p>
                              {duel.guestDeck && (
                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-gray-400 truncate max-w-[120px]">
                                    {duel.guestDeck.name}
                                  </span>
                                  <div className="flex gap-0.5">
                                    {duel.guestDeck.colors.map((color) => (
                                      <span
                                        key={color}
                                        className={`w-2 h-2 rounded-full ${getColorBadge(color)}`}
                                        title={color}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">En attente...</span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {duel.options.allowSpectators ? (
                            <span title="Spectateurs autorisés">
                              <Users size={14} className="text-green-400" />
                            </span>
                          ) : (
                            <span title="Pas de spectateurs">
                              <Users size={14} className="text-gray-500" />
                            </span>
                          )}
                          {duel.options.spectatorCanSeeHands && (
                            <span title="Spectateurs voient les mains">
                              <Eye size={14} className="text-blue-400" />
                            </span>
                          )}
                          {duel.options.trainingMode && (
                            <span title="Mode entraînement">
                              <BarChart3 size={14} className="text-amber-400" />
                            </span>
                          )}
                          {duel.options.revealedHands && (
                            <span title="Mains révélées">
                              <Eye size={14} className="text-amber-400" />
                            </span>
                          )}
                        </div>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-4 whitespace-nowrap">
                          {isRoomOpen(duel.status) ? (
                            <button
                              onClick={() => handleCloseRoom(duel.id)}
                              disabled={closingRoomId === duel.id}
                              className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Fermer la room"
                            >
                              <X size={12} />
                              {closingRoomId === duel.id ? 'Fermeture...' : 'Fermer'}
                            </button>
                          ) : (
                            <span className="text-gray-500 text-xs">-</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Précédent
            </button>

            <span className="text-gray-400">
              Page {currentPage} sur {pagination.totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={currentPage === pagination.totalPages}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Suivant
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
