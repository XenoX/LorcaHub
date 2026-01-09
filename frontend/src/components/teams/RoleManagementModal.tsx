import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Crown, Star, Shield, ClipboardList, User, ArrowRightLeft, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { teamService } from '../../services/teamService';
import { mapTeamError } from '../../utils/teamErrorMapper';
import type { TeamMember } from '../../types/team.types';
import { TeamMemberRole, ROLE_HIERARCHY } from '../../types/team.types';

interface RoleManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamId: string;
  member: TeamMember;
  currentUserRole: TeamMemberRole;
  isCreator: boolean;
}

const ROLE_CONFIG: Record<TeamMemberRole, { icon: typeof Crown; color: string; gradient: string; bgColor: string; iconColor: string }> = {
  [TeamMemberRole.CREATOR]: { icon: Crown, color: 'amber', gradient: 'from-amber-500 to-yellow-500', bgColor: 'bg-amber-500/20', iconColor: 'text-amber-400' },
  [TeamMemberRole.ADMINISTRATOR]: { icon: Star, color: 'red', gradient: 'from-red-500 to-red-600', bgColor: 'bg-red-500/20', iconColor: 'text-red-400' },
  [TeamMemberRole.MODERATOR]: { icon: Shield, color: 'blue', gradient: 'from-blue-500 to-blue-600', bgColor: 'bg-blue-500/20', iconColor: 'text-blue-400' },
  [TeamMemberRole.RECRUITER]: { icon: ClipboardList, color: 'green', gradient: 'from-green-500 to-green-600', bgColor: 'bg-green-500/20', iconColor: 'text-green-400' },
  [TeamMemberRole.MEMBER]: { icon: User, color: 'gray', gradient: 'from-gray-500 to-gray-600', bgColor: 'bg-gray-500/20', iconColor: 'text-gray-400' },
};

// Permission definitions for the table
const PERMISSIONS = [
  { key: 'manageApplications', roles: ['RECRUITER', 'MODERATOR', 'ADMINISTRATOR', 'CREATOR'] },
  { key: 'manageInvites', roles: ['RECRUITER', 'MODERATOR', 'ADMINISTRATOR', 'CREATOR'] },
  { key: 'removeMembers', roles: ['MODERATOR', 'ADMINISTRATOR', 'CREATOR'] },
  { key: 'removeDecks', roles: ['MODERATOR', 'ADMINISTRATOR', 'CREATOR'] },
  { key: 'editTeamInfo', roles: ['MODERATOR', 'ADMINISTRATOR', 'CREATOR'] },
  { key: 'manageRoles', roles: ['ADMINISTRATOR', 'CREATOR'] },
  { key: 'deleteTeam', roles: ['CREATOR'] },
] as const;

export function RoleManagementModal({
  isOpen,
  onClose,
  teamId,
  member,
  currentUserRole,
  isCreator,
}: RoleManagementModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<TeamMemberRole>(member.role);
  const [showTransferConfirm, setShowTransferConfirm] = useState(false);

  const assignRoleMutation = useMutation({
    mutationFn: (role: TeamMemberRole) => teamService.assignMemberRole(teamId, member.id, role),
    onSuccess: () => {
      showToast(t.teams.roleAssigned, 'success');
      queryClient.invalidateQueries({ queryKey: ['team', teamId] });
      onClose();
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const transferOwnershipMutation = useMutation({
    mutationFn: () => teamService.transferOwnership(teamId, member.userId),
    onSuccess: () => {
      showToast(t.teams.ownershipTransferred || 'Ownership transferred successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['team', teamId] });
      onClose();
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
      setShowTransferConfirm(false);
    },
  });

  const getDisplayUsername = (user: TeamMember['user']) => {
    return user.username || user.discordUsername || 'Unknown';
  };

  // Get available roles the current user can assign
  const getAvailableRoles = (): TeamMemberRole[] => {
    const roles: TeamMemberRole[] = [];
    const currentRoleLevel = ROLE_HIERARCHY[currentUserRole];

    // Can assign ADMINISTRATOR only if user is CREATOR
    if (isCreator) {
      roles.push(TeamMemberRole.ADMINISTRATOR);
    }

    // Can assign roles strictly lower than own role
    if (currentRoleLevel > ROLE_HIERARCHY[TeamMemberRole.MODERATOR]) {
      roles.push(TeamMemberRole.MODERATOR);
    }
    if (currentRoleLevel > ROLE_HIERARCHY[TeamMemberRole.RECRUITER]) {
      roles.push(TeamMemberRole.RECRUITER);
    }
    if (currentRoleLevel > ROLE_HIERARCHY[TeamMemberRole.MEMBER]) {
      roles.push(TeamMemberRole.MEMBER);
    }

    return roles;
  };

  const availableRoles = getAvailableRoles();

  const getRoleName = (role: TeamMemberRole | string): string => {
    let name: string;
    switch (role) {
      case TeamMemberRole.CREATOR:
      case 'CREATOR':
        name = t.teams.creator;
        break;
      case TeamMemberRole.ADMINISTRATOR:
      case 'ADMINISTRATOR':
        name = t.teams.administrator;
        break;
      case TeamMemberRole.MODERATOR:
      case 'MODERATOR':
        name = t.teams.moderator;
        break;
      case TeamMemberRole.RECRUITER:
      case 'RECRUITER':
        name = t.teams.recruiter;
        break;
      case TeamMemberRole.MEMBER:
      case 'MEMBER':
        name = t.teams.member;
        break;
      default:
        name = String(role);
    }
    // Capitalize first letter
    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  const getPermissionLabel = (key: string): string => {
    const labels: Record<string, string> = {
      manageApplications: t.teams.manageApplications,
      manageInvites: t.teams.generateInvite,
      removeMembers: t.teams.removeMember,
      removeDecks: t.teams.removeDeck,
      editTeamInfo: t.teams.editTeam,
      manageRoles: t.teams.manageRoles,
      deleteTeam: t.teams.deleteTeam,
    };
    return labels[key] || key;
  };

  const DISPLAY_ROLES = [
    TeamMemberRole.MEMBER,
    TeamMemberRole.RECRUITER,
    TeamMemberRole.MODERATOR,
    TeamMemberRole.ADMINISTRATOR,
    TeamMemberRole.CREATOR,
  ];

  const handleConfirm = () => {
    if (selectedRole !== member.role) {
      assignRoleMutation.mutate(selectedRole);
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl p-6 max-w-6xl w-full border border-blue-600 shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600 mb-6 pr-8">
          {t.teams.manageRoles}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column - Member Info and Role Selection */}
          <div className="lg:col-span-2">
            {/* Member Info */}
            <div className="mb-6 p-4 bg-gray-700 rounded-lg flex items-center gap-4">
              {member.user.avatar ? (
                <img
                  src={member.user.avatar}
                  alt={getDisplayUsername(member.user)}
                  className="w-14 h-14 rounded-full ring-2 ring-gray-600"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center ring-2 ring-gray-600">
                  <span className="text-white font-bold text-2xl">
                    {getDisplayUsername(member.user).charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                <p className="text-white font-semibold text-lg">{getDisplayUsername(member.user)}</p>
                <p className="text-sm text-gray-400 flex items-center gap-1">
                  {(() => { const Icon = ROLE_CONFIG[member.role].icon; return <Icon size={14} className={ROLE_CONFIG[member.role].iconColor} />; })()}
                  {getRoleName(member.role)}
                </p>
              </div>
            </div>

            {/* Role Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                {t.teams.assignRole}
              </label>
              <div className="space-y-2">
                {availableRoles.map((role) => {
                  const config = ROLE_CONFIG[role];
                  const isSelected = selectedRole === role;
                  const isCurrent = member.role === role;

                  return (
                    <button
                      key={role}
                      onClick={() => setSelectedRole(role)}
                      className={`w-full p-3 rounded-lg flex items-center gap-3 transition-all ${
                        isSelected
                          ? `bg-gradient-to-r ${config.gradient} text-white`
                          : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                      }`}
                    >
                      <config.icon size={20} className={isSelected ? 'text-white' : config.iconColor} />
                      <span className="font-semibold">{getRoleName(role)}</span>
                      {isCurrent && (
                        <span className="ml-auto text-xs bg-gray-800/50 px-2 py-1 rounded">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
              >
                {t.teams.cancel}
              </button>
              <button
                onClick={handleConfirm}
                disabled={assignRoleMutation.isPending || selectedRole === member.role}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {assignRoleMutation.isPending ? '...' : t.teams.update}
              </button>
            </div>

            {/* Transfer Ownership Button - Only visible for creator and not on creator member */}
            {isCreator && member.role !== TeamMemberRole.CREATOR && (
              <div className="mt-4 pt-4 border-t border-gray-700">
                <button
                  onClick={() => setShowTransferConfirm(true)}
                  className="w-full px-4 py-3 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-400 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
                >
                  <ArrowRightLeft size={18} />
                  {t.teams.transferOwnership || 'Transfer Ownership'}
                </button>
              </div>
            )}
          </div>

          {/* Right Column - Permissions Table */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">
              Permissions
            </h3>
            <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-700">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left p-3 text-gray-400 font-medium min-w-[140px]"></th>
                      {DISPLAY_ROLES.map((role) => (
                        <th
                          key={role}
                          className={`p-3 text-center min-w-[60px] ${
                            selectedRole === role ? ROLE_CONFIG[role].bgColor : ''
                          }`}
                        >
                          {(() => { const Icon = ROLE_CONFIG[role].icon; return <Icon size={24} className={`mx-auto ${ROLE_CONFIG[role].iconColor}`} />; })()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {PERMISSIONS.map((permission, idx) => (
                      <tr
                        key={permission.key}
                        className={idx % 2 === 0 ? 'bg-gray-800/50' : ''}
                      >
                        <td className="p-3 text-gray-300 text-sm whitespace-nowrap">
                          {getPermissionLabel(permission.key)}
                        </td>
                        {DISPLAY_ROLES.map((role) => {
                          const hasPermission = permission.roles.includes(role as any);
                          return (
                            <td
                              key={role}
                              className={`p-3 text-center ${
                                selectedRole === role ? ROLE_CONFIG[role].bgColor : ''
                              }`}
                            >
                              {hasPermission ? (
                                <span className="text-green-400 text-xl">✓</span>
                              ) : (
                                <span className="text-gray-600 text-lg">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Transfer Ownership Confirmation Dialog */}
        {showTransferConfirm && (
          <div className="absolute inset-0 bg-gray-900/95 rounded-xl flex items-center justify-center p-6">
            <div className="max-w-md w-full text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle size={32} className="text-amber-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                {t.teams.transferOwnershipTitle || 'Transfer Ownership'}
              </h3>
              <p className="text-gray-400 mb-6">
                {(t.teams.transferOwnershipConfirm || 'Are you sure you want to transfer ownership to {username}? You will become an Administrator.').replace('{username}', getDisplayUsername(member.user))}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowTransferConfirm(false)}
                  disabled={transferOwnershipMutation.isPending}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                >
                  {t.common.cancel}
                </button>
                <button
                  onClick={() => transferOwnershipMutation.mutate()}
                  disabled={transferOwnershipMutation.isPending}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50"
                >
                  {transferOwnershipMutation.isPending ? '...' : (t.teams.confirmTransfer || 'Transfer')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
