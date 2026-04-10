import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { Trophy } from 'lucide-react';
import { getTournaments } from '../../services/adminService';
import type { Tournament, TournamentStatus, TournamentFormat, TournamentPlayType } from '../../types/tournament.types';
import { slugify } from '../../utils/slugUtils';

export function AdminTournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TournamentStatus | 'all'>('all');
  const [formatFilter, setFormatFilter] = useState<TournamentFormat | 'all'>('all');
  const [playTypeFilter, setPlayTypeFilter] = useState<TournamentPlayType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'startDate'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(0);
  const limit = 20;

  useEffect(() => {
    loadTournaments();
  }, [search, statusFilter, formatFilter, playTypeFilter, sortBy, sortOrder, currentPage]);

  const loadTournaments = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: any = {
        limit,
        offset: currentPage * limit,
        sortBy,
        sortOrder,
      };

      if (search) filters.query = search;
      if (statusFilter !== 'all') filters.status = statusFilter;
      if (formatFilter !== 'all') filters.format = formatFilter;
      if (playTypeFilter !== 'all') filters.playType = playTypeFilter;

      const response = await getTournaments(filters);
      setTournaments(response.tournaments);
      setTotal(response.total);
    } catch (err: any) {
      console.error('Error loading tournaments:', err);
      setError(err.response?.data?.error || 'Failed to load tournaments');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (column: 'createdAt' | 'startDate') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(0);
  };

  const getSortIcon = (column: 'createdAt' | 'startDate') => {
    if (sortBy !== column) return '↕';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(0);
  };

  const getStatusBadge = (status: TournamentStatus) => {
    const colors: Record<TournamentStatus, string> = {
      DRAFT: 'bg-gray-500/20 text-gray-400 border-gray-500/50',
      PUBLISHED: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      ONGOING: 'bg-green-500/20 text-green-400 border-green-500/50',
      COMPLETED: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
      CANCELLED: 'bg-red-500/20 text-red-400 border-red-500/50',
    };

    const labels: Record<TournamentStatus, string> = {
      DRAFT: 'Brouillon',
      PUBLISHED: 'Publié',
      ONGOING: 'En cours',
      COMPLETED: 'Terminé',
      CANCELLED: 'Annulé',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded border ${colors[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const getFormatBadge = (format: TournamentFormat) => {
    const color = format === 'CORE' ? 'text-amber-400' : format === 'UNRESTRICTED' ? 'text-orange-400' : 'text-cyan-400';
    return <span className={`text-xs font-medium ${color}`}>{format}</span>;
  };

  const getPlayTypeBadge = (playType: TournamentPlayType) => {
    return playType === 'PHYSICAL' ? '📍' : '💻';
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Trophy size={32} className="text-yellow-400" />
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">Tournois</h1>
                <p className="text-gray-400">Gérer les tournois de la plateforme</p>
              </div>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              Retour au tableau de bord
            </Link>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Recherche</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Nom du tournoi..."
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Statut</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setCurrentPage(0);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">Tous</option>
                <option value="DRAFT">Brouillon</option>
                <option value="PUBLISHED">Publié</option>
                <option value="ONGOING">En cours</option>
                <option value="COMPLETED">Terminé</option>
                <option value="CANCELLED">Annulé</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Format</label>
              <select
                value={formatFilter}
                onChange={(e) => {
                  setFormatFilter(e.target.value as any);
                  setCurrentPage(0);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">Tous</option>
                <option value="CORE">CORE</option>
                <option value="INFINITY">INFINITY</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Type</label>
              <select
                value={playTypeFilter}
                onChange={(e) => {
                  setPlayTypeFilter(e.target.value as any);
                  setCurrentPage(0);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">Tous</option>
                <option value="PHYSICAL">Physique</option>
                <option value="REMOTE">Distance</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400">
            Affichage de {tournaments.length} sur {total} tournois
          </p>
        </div>

        {/* Tournaments Table */}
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
              onClick={loadTournaments}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              Réessayer
            </button>
          </div>
        ) : tournaments.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">Aucun tournoi trouvé</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Tournoi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Format
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Participants
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                      onClick={() => handleSort('startDate')}
                    >
                      Date début {getSortIcon('startDate')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {tournaments.map((tournament) => (
                    <tr key={tournament.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Trophy size={20} className="text-yellow-400 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{tournament.name}</p>
                            <p className="text-xs text-gray-400">
                              Par {tournament.creator.username || tournament.creator.discordUsername || 'User'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(tournament.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getFormatBadge(tournament.format)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-lg">
                        {getPlayTypeBadge(tournament.playType)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {tournament.approvedPlayers || 0} / {tournament.maxPlayers}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        {new Date(tournament.startDate).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                        <Link
                          to={`/tournaments/${tournament.id}/${slugify(tournament.name)}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                          target="_blank"
                        >
                          Voir
                        </Link>
                        <Link
                          to={`/tournaments/${tournament.id}/${slugify(tournament.name)}/admin`}
                          className="text-yellow-400 hover:text-yellow-300 transition-colors"
                          target="_blank"
                        >
                          Admin
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Précédent
            </button>

            <span className="text-gray-400">
              Page {currentPage + 1} sur {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage === totalPages - 1}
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
