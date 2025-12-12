import { useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { Role } from '../../hooks/useLoreCounterSocket';
import { User, Users, Eye } from 'lucide-react';

interface RoleSelectionModalProps {
  availableRoles: { player1: boolean; player2: boolean; spectator: boolean };
  onSelect: (role: Role, displayName: string) => void;
  onClose: () => void;
  cardClasses: string;
  theme: 'dark' | 'light';
}

export function RoleSelectionModal({
  availableRoles,
  onSelect,
  onClose,
  cardClasses,
  theme,
}: RoleSelectionModalProps) {
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [error, setError] = useState<string | null>(null);

  // Update displayName when user becomes available
  useEffect(() => {
    if (user?.displayName && !displayName) {
      setDisplayName(user.displayName);
    }
  }, [user?.displayName, displayName]);

  const handleJoin = () => {
    if (!selectedRole) {
      setError(t.loreCounter?.selectRoleFirst || 'Please select a role');
      return;
    }
    if (!displayName.trim()) {
      setError(t.loreCounter?.pseudoRequired || 'Name is required');
      return;
    }
    onSelect(selectedRole, displayName.trim());
  };

  const roleButtons = [
    {
      role: 'player1' as Role,
      label: t.loreCounter?.rolePlayer1 || 'Player 1',
      description: t.loreCounter?.rolePlayer1Desc || 'Control your own score',
      icon: User,
      available: availableRoles.player1,
    },
    {
      role: 'player2' as Role,
      label: t.loreCounter?.rolePlayer2 || 'Player 2',
      description: t.loreCounter?.rolePlayer2Desc || 'Control your own score',
      icon: User,
      available: availableRoles.player2,
    },
    {
      role: 'spectator' as Role,
      label: t.loreCounter?.roleSpectator || 'Spectator',
      description: t.loreCounter?.roleSpectatorDesc || 'Can modify both scores (referee mode)',
      icon: Eye,
      available: availableRoles.spectator,
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className={`${cardClasses} rounded-xl p-6 max-w-md w-full border`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-purple-500/20">
            <Users className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold">{t.loreCounter?.selectRole || 'Select Your Role'}</h3>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              {t.loreCounter?.selectRoleDesc || 'Choose how you want to participate'}
            </p>
          </div>
        </div>

        {/* Role Selection */}
        <div className="space-y-3 mb-6">
          {roleButtons.map(({ role, label, description, icon: Icon, available }) => (
            <button
              key={role}
              onClick={() => available && setSelectedRole(role)}
              disabled={!available}
              className={`w-full p-4 rounded-xl border transition-all text-left flex items-center gap-4 ${
                selectedRole === role
                  ? 'bg-purple-500/20 border-purple-500 ring-2 ring-purple-500'
                  : available
                  ? `${cardClasses} hover:border-purple-500/50`
                  : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <div className={`p-2 rounded-lg ${selectedRole === role ? 'bg-purple-500/30' : theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
                <Icon className={`w-5 h-5 ${selectedRole === role ? 'text-purple-400' : ''}`} />
              </div>
              <div className="flex-1">
                <div className="font-semibold flex items-center gap-2">
                  {label}
                  {!available && (
                    <span className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-400">
                      {t.loreCounter?.roleTaken || 'Taken'}
                    </span>
                  )}
                </div>
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {description}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Display Name Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">
            {t.loreCounter?.enterPseudo || 'Your Name'}
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleJoin();
              }
            }}
            className={`w-full px-4 py-3 rounded-lg border ${cardClasses} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
            placeholder={isAuthenticated && user?.displayName ? user.displayName : (t.loreCounter?.pseudoPlaceholder || 'Enter your name')}
          />
          {error && (
            <p className="text-red-400 text-sm mt-2">{error}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 px-4 py-3 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition font-medium`}
          >
            {t.loreCounter?.cancel || 'Cancel'}
          </button>
          <button
            onClick={handleJoin}
            disabled={!selectedRole || !displayName.trim()}
            className="flex-1 px-4 py-3 rounded-lg bg-purple-500 text-white hover:bg-purple-600 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t.loreCounter?.joinSession || 'Join Session'}
          </button>
        </div>
      </div>
    </div>
  );
}
