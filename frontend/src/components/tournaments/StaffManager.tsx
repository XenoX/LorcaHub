import { useState, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Shield, Gavel, User, Search, X, Crown, ChevronDown, Check } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { userService, UserSearchResult } from '../../services/userService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';
import type { TournamentStaff, Tournament } from '../../types/tournament.types';
import { TournamentRole } from '../../types/tournament.types';

interface StaffManagerProps {
  tournament: Tournament;
  canEdit: boolean;
}

export function StaffManager({ tournament, canEdit }: StaffManagerProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();

  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<TournamentRole[]>([TournamentRole.JUDGE]);
  const [isSearching, setIsSearching] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editingRoles, setEditingRoles] = useState<TournamentRole[]>([]);
  const [editingCreatorRoles, setEditingCreatorRoles] = useState(false);
  const [creatorRoles, setCreatorRoles] = useState<TournamentRole[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const allStaff = tournament.staff || [];
  // Find if creator has a staff entry
  const creatorStaffEntry = allStaff.find(s => s.userId === tournament.creatorId);
  // Filter out creator from staff list to avoid duplicates
  const staff = allStaff.filter(s => s.userId !== tournament.creatorId);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setSearchResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search users
  const searchUsers = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await userService.searchUsers(query);
      // Filter out users who are already staff or the creator
      const existingUserIds = new Set([
        tournament.creatorId,
        ...staff.map(s => s.userId),
      ]);
      const filteredResults = results.filter(u => !existingUserIds.has(u.id));
      setSearchResults(filteredResults);
    } catch (error) {
      console.error('Error searching users:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [tournament.creatorId, staff]);

  const handleSearchInput = (value: string) => {
    setSearchQuery(value);
    setSelectedUser(null);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      searchUsers(value);
    }, 300);
  };

  const toggleRole = (role: TournamentRole) => {
    setSelectedRoles(prev => {
      if (prev.includes(role)) {
        // Don't allow removing the last role
        if (prev.length === 1) return prev;
        return prev.filter(r => r !== role);
      }
      return [...prev, role];
    });
  };

  const toggleEditingRole = (role: TournamentRole) => {
    setEditingRoles(prev => {
      if (prev.includes(role)) {
        // Don't allow removing the last role
        if (prev.length === 1) return prev;
        return prev.filter(r => r !== role);
      }
      return [...prev, role];
    });
  };

  const toggleCreatorRole = (role: TournamentRole) => {
    setCreatorRoles(prev => {
      if (prev.includes(role)) {
        // Allow removing all roles (creator can have no additional roles)
        return prev.filter(r => r !== role);
      }
      return [...prev, role];
    });
  };

  const startEditingCreatorRoles = () => {
    setEditingCreatorRoles(true);
    setCreatorRoles(creatorStaffEntry?.roles || []);
  };

  const saveCreatorRoles = () => {
    if (creatorRoles.length === 0 && creatorStaffEntry) {
      // Remove creator from staff if no roles selected
      removeStaffMutation.mutate(creatorStaffEntry.id);
    } else if (creatorRoles.length > 0) {
      if (creatorStaffEntry) {
        // Update existing staff entry
        updateRolesMutation.mutate({ staffId: creatorStaffEntry.id, roles: creatorRoles });
      } else {
        // Add creator as staff
        addCreatorAsStaffMutation.mutate();
      }
    }
    setEditingCreatorRoles(false);
  };

  // Add creator as staff mutation
  const addCreatorAsStaffMutation = useMutation({
    mutationFn: () => tournamentService.addStaff(tournament.id, tournament.creatorId, creatorRoles),
    onSuccess: () => {
      showToast(t.tournaments.staffManager?.updateSuccess || 'Roles updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setEditingCreatorRoles(false);
      setCreatorRoles([]);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.staffManager?.updateError || 'Failed to update roles', 'error');
    },
  });

  // Add staff mutation
  const addStaffMutation = useMutation({
    mutationFn: () => tournamentService.addStaff(tournament.id, selectedUser!.id, selectedRoles),
    onSuccess: () => {
      showToast(t.tournaments.staffManager?.addSuccess || 'Staff member added successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setShowAddModal(false);
      setSelectedUser(null);
      setSearchQuery('');
      setSelectedRoles([TournamentRole.JUDGE]);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.staffManager?.addError || 'Failed to add staff member', 'error');
    },
  });

  // Update staff roles mutation
  const updateRolesMutation = useMutation({
    mutationFn: ({ staffId, roles }: { staffId: string; roles: TournamentRole[] }) =>
      tournamentService.updateStaffRoles(tournament.id, staffId, roles),
    onSuccess: () => {
      showToast(t.tournaments.staffManager?.updateSuccess || 'Roles updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setEditingStaffId(null);
      setEditingRoles([]);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.staffManager?.updateError || 'Failed to update roles', 'error');
    },
  });

  // Remove staff mutation
  const removeStaffMutation = useMutation({
    mutationFn: (staffId: string) => tournamentService.removeStaff(tournament.id, staffId),
    onSuccess: () => {
      showToast(t.tournaments.staffManager?.removeSuccess || 'Staff member removed successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.staffManager?.removeError || 'Failed to remove staff member', 'error');
    },
  });

  const getRoleLabel = (role: TournamentRole): string => {
    switch (role) {
      case TournamentRole.ADMIN:
        return t.tournaments.roles?.admin || 'Admin';
      case TournamentRole.HEAD_JUDGE:
        return t.tournaments.roles?.headJudge || 'Head Judge';
      case TournamentRole.JUDGE:
        return t.tournaments.roles?.judge || 'Judge';
      default:
        return role;
    }
  };

  const getRoleIcon = (role: TournamentRole) => {
    switch (role) {
      case TournamentRole.ADMIN:
        return <Shield size={16} className="text-blue-400" />;
      case TournamentRole.HEAD_JUDGE:
        return <Gavel size={16} className="text-amber-400" />;
      case TournamentRole.JUDGE:
        return <Gavel size={16} className="text-yellow-400" />;
      default:
        return <User size={16} className="text-gray-400" />;
    }
  };

  const getPrimaryRoleBgColor = (roles: TournamentRole[]): string => {
    // Priority: ADMIN > HEAD_JUDGE > JUDGE
    if (roles.includes(TournamentRole.ADMIN)) {
      return 'bg-blue-900/30 border-blue-700';
    }
    if (roles.includes(TournamentRole.HEAD_JUDGE)) {
      return 'bg-amber-900/30 border-amber-700';
    }
    if (roles.includes(TournamentRole.JUDGE)) {
      return 'bg-yellow-900/30 border-yellow-700';
    }
    return 'bg-gray-800 border-gray-700';
  };

  const startEditing = (staffMember: TournamentStaff) => {
    setEditingStaffId(staffMember.id);
    setEditingRoles([...staffMember.roles]);
  };

  const saveRoles = (staffId: string) => {
    updateRolesMutation.mutate({ staffId, roles: editingRoles });
  };

  const renderStaffMember = (staffMember: TournamentStaff) => (
    <div
      key={staffMember.id}
      className={`flex items-center justify-between p-3 rounded-lg border ${getPrimaryRoleBgColor(staffMember.roles)}`}
    >
      <div className="flex items-center gap-3">
        <Avatar
          src={staffMember.user.avatar}
          alt={staffMember.user.username || staffMember.user.discordUsername || 'User'}
          size="sm"
        />
        <div>
          <p className="text-white font-medium">
            {staffMember.user.username || staffMember.user.discordUsername || 'Unknown'}
          </p>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            {staffMember.roles.map(role => (
              <span key={role} className="flex items-center gap-1">
                {getRoleIcon(role)}
                <span>{getRoleLabel(role)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {canEdit && (
        <div className="flex items-center gap-2">
          {/* Role edit dropdown */}
          {editingStaffId === staffMember.id ? (
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-1 bg-gray-800 rounded-lg p-2 border border-gray-600">
                {[TournamentRole.ADMIN, TournamentRole.HEAD_JUDGE, TournamentRole.JUDGE].map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 px-2 py-1 hover:bg-gray-700 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editingRoles.includes(role)}
                      onChange={() => toggleEditingRole(role)}
                      className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="flex items-center gap-1 text-sm text-white">
                      {getRoleIcon(role)}
                      {getRoleLabel(role)}
                    </span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => saveRoles(staffMember.id)}
                disabled={updateRolesMutation.isPending}
                className="p-1.5 text-green-400 hover:text-green-300 hover:bg-green-900/30 rounded transition"
                title={t.common?.confirm || 'Save'}
              >
                <Check size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingStaffId(null);
                  setEditingRoles([]);
                }}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition"
                title={t.common?.cancel || 'Cancel'}
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startEditing(staffMember)}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition"
              title={t.tournaments.staffManager?.changeRole || 'Change roles'}
            >
              <ChevronDown size={16} />
            </button>
          )}

          {/* Remove button */}
          {editingStaffId !== staffMember.id && (
            <button
              type="button"
              onClick={() => {
                if (confirm(t.tournaments.staffManager?.confirmRemove || 'Remove this staff member?')) {
                  removeStaffMutation.mutate(staffMember.id);
                }
              }}
              className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded transition"
              title={t.tournaments.staffManager?.remove || 'Remove'}
              disabled={removeStaffMutation.isPending}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header with Add button */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Shield size={20} className="text-purple-400" />
          {t.tournaments.staffManager?.title || 'Tournament Staff'}
        </h3>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition text-sm font-medium"
          >
            <Plus size={16} />
            {t.tournaments.staffManager?.addStaff || 'Add Staff'}
          </button>
        )}
      </div>

      {/* Staff list */}
      <div className="space-y-2">
        {/* Creator (always first) */}
        <div className="flex items-center justify-between p-3 bg-purple-900/30 border border-purple-700 rounded-lg">
          <div className="flex items-center gap-3">
            <Avatar
              src={tournament.creator.avatar}
              alt={tournament.creator.username || tournament.creator.discordUsername || 'Creator'}
              size="sm"
            />
            <div>
              <p className="text-white font-medium">
                {tournament.creator.username || tournament.creator.discordUsername || 'Unknown'}
              </p>
              <div className="flex items-center gap-2 text-sm">
                <span className="flex items-center gap-1 text-purple-300">
                  <Crown size={14} />
                  <span>{t.tournaments.staffManager?.creatorRole || 'Tournament Creator'}</span>
                </span>
                {/* Show creator's additional roles */}
                {creatorStaffEntry && creatorStaffEntry.roles.length > 0 && !editingCreatorRoles && (
                  <>
                    <span className="text-gray-500">•</span>
                    {creatorStaffEntry.roles.map(role => (
                      <span key={role} className="flex items-center gap-1 text-gray-400">
                        {getRoleIcon(role)}
                        <span>{getRoleLabel(role)}</span>
                      </span>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Edit creator roles button */}
          {canEdit && (
            <div className="flex items-center gap-2">
              {editingCreatorRoles ? (
                <div className="flex items-center gap-2">
                  <div className="flex flex-col gap-1 bg-gray-800 rounded-lg p-2 border border-gray-600">
                    {[TournamentRole.HEAD_JUDGE, TournamentRole.JUDGE].map((role) => (
                      <label
                        key={role}
                        className="flex items-center gap-2 px-2 py-1 hover:bg-gray-700 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={creatorRoles.includes(role)}
                          onChange={() => toggleCreatorRole(role)}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="flex items-center gap-1 text-sm text-white">
                          {getRoleIcon(role)}
                          {getRoleLabel(role)}
                        </span>
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={saveCreatorRoles}
                    disabled={updateRolesMutation.isPending || addCreatorAsStaffMutation.isPending}
                    className="p-1.5 text-green-400 hover:text-green-300 hover:bg-green-900/30 rounded transition"
                    title={t.common?.confirm || 'Save'}
                  >
                    <Check size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCreatorRoles(false);
                      setCreatorRoles([]);
                    }}
                    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition"
                    title={t.common?.cancel || 'Cancel'}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startEditingCreatorRoles}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition"
                  title={t.tournaments.staffManager?.changeRole || 'Change roles'}
                >
                  <ChevronDown size={16} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Staff members */}
        {staff.map(renderStaffMember)}

        {/* Empty state (only creator, no additional staff) */}
        {staff.length === 0 && (
          <div className="text-center py-4 text-gray-400">
            <p className="text-sm">
              {t.tournaments.staffManager?.addStaffHint || 'Click "Add Staff" to add admins or judges'}
            </p>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-xl max-w-md w-full">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h3 className="text-lg font-semibold text-white">
                {t.tournaments.staffManager?.addStaffTitle || 'Add Staff Member'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedUser(null);
                  setSearchQuery('');
                  setSearchResults([]);
                  setSelectedRoles([TournamentRole.JUDGE]);
                }}
                className="text-gray-400 hover:text-white transition"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 space-y-4">
              {/* User Search */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.tournaments.staffManager?.searchUser || 'Search User'}
                </label>
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={selectedUser ? (selectedUser.displayName) : searchQuery}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    placeholder={t.tournaments.staffManager?.searchPlaceholder || 'Search by username...'}
                    className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    disabled={!!selectedUser}
                  />
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                  {selectedUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setSearchQuery('');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  )}

                  {/* Search Results Dropdown */}
                  {searchResults.length > 0 && !selectedUser && (
                    <div
                      ref={dropdownRef}
                      className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                    >
                      {searchResults.map((user) => (
                        <button
                          type="button"
                          key={user.id}
                          onClick={() => {
                            setSelectedUser(user);
                            setSearchResults([]);
                          }}
                          className="w-full flex items-center gap-3 p-3 hover:bg-gray-700 transition text-left"
                        >
                          <Avatar
                            src={user.avatar}
                            alt={user.displayName}
                            size="sm"
                          />
                          <span className="text-white">{user.displayName}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {isSearching && (
                    <div className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg p-3 text-center text-gray-400">
                      {t.common?.loading || 'Loading...'}
                    </div>
                  )}
                </div>
              </div>

              {/* Role Selection (Checkboxes) */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.tournaments.staffManager?.selectRole || 'Select Roles'}
                </label>
                <div className="space-y-2">
                  {[TournamentRole.ADMIN, TournamentRole.HEAD_JUDGE, TournamentRole.JUDGE].map((role) => (
                    <label
                      key={role}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${
                        selectedRoles.includes(role)
                          ? getPrimaryRoleBgColor([role]) + ' ring-2 ring-purple-500'
                          : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedRoles.includes(role)}
                        onChange={() => toggleRole(role)}
                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                      />
                      <div className="flex items-center gap-2">
                        {getRoleIcon(role)}
                        <span className="text-white">{getRoleLabel(role)}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex gap-3 p-4 border-t border-gray-800">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedUser(null);
                  setSearchQuery('');
                  setSearchResults([]);
                  setSelectedRoles([TournamentRole.JUDGE]);
                }}
                className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition"
              >
                {t.common?.cancel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => addStaffMutation.mutate()}
                disabled={!selectedUser || selectedRoles.length === 0 || addStaffMutation.isPending}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {addStaffMutation.isPending
                  ? (t.common?.loading || 'Loading...')
                  : (t.tournaments.staffManager?.add || 'Add')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
