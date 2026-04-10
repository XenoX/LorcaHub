import { useLanguage } from '@/i18n/LanguageContext';
import { TournamentFormat, TournamentPlayType } from '@/types/tournament.types';
import { MapPin, Store, Wifi, Printer } from 'lucide-react';

interface TournamentFiltersContentProps {
  locationFilter: string;
  onLocationChange: (value: string) => void;
  formatFilter: TournamentFormat | '';
  onFormatChange: (value: TournamentFormat | '') => void;
  playTypeFilter: TournamentPlayType | '';
  onPlayTypeChange: (value: TournamentPlayType | '') => void;
  proxiesFilter: '' | 'true' | 'false';
  onProxiesChange: (value: '' | 'true' | 'false') => void;
}

export function TournamentFiltersContent({
  locationFilter,
  onLocationChange,
  formatFilter,
  onFormatChange,
  playTypeFilter,
  onPlayTypeChange,
  proxiesFilter,
  onProxiesChange,
}: TournamentFiltersContentProps) {
  const { t } = useLanguage();

  return (
    <div className="p-4 space-y-6">
      {/* Location */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.tournaments?.list?.locationPlaceholder || 'Lieu'}
        </label>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder={t.tournaments?.list?.locationPlaceholder || 'Rechercher un lieu...'}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Format */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          Format
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onFormatChange('')}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              formatFilter === ''
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.common?.all || 'Tous'}
          </button>
          <button
            type="button"
            onClick={() => onFormatChange(TournamentFormat.INFINITY)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              formatFilter === TournamentFormat.INFINITY
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Infinity
          </button>
          <button
            type="button"
            onClick={() => onFormatChange(TournamentFormat.CORE)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              formatFilter === TournamentFormat.CORE
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Core
          </button>
          <button
            type="button"
            onClick={() => onFormatChange(TournamentFormat.UNRESTRICTED)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              formatFilter === TournamentFormat.UNRESTRICTED
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Unrestricted
          </button>
        </div>
      </div>

      {/* Play Type */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.tournaments?.list?.allTypes || 'Type de jeu'}
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onPlayTypeChange('')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              playTypeFilter === ''
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.common?.all || 'Tous'}
          </button>
          <button
            type="button"
            onClick={() => onPlayTypeChange(TournamentPlayType.PHYSICAL)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              playTypeFilter === TournamentPlayType.PHYSICAL
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <Store className="w-4 h-4" />
            {t.tournaments?.list?.physical || 'Physique'}
          </button>
          <button
            type="button"
            onClick={() => onPlayTypeChange(TournamentPlayType.REMOTE)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              playTypeFilter === TournamentPlayType.REMOTE
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <Wifi className="w-4 h-4" />
            {t.tournaments?.list?.remote || 'En ligne'}
          </button>
        </div>
      </div>

      {/* Proxies */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4" />
            Proxies
          </div>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onProxiesChange('')}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              proxiesFilter === ''
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.common?.all || 'Tous'}
          </button>
          <button
            type="button"
            onClick={() => onProxiesChange('true')}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              proxiesFilter === 'true'
                ? 'bg-green-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.tournaments?.list?.proxiesAllowed || 'Autorisés'}
          </button>
          <button
            type="button"
            onClick={() => onProxiesChange('false')}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              proxiesFilter === 'false'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.tournaments?.list?.proxiesForbidden || 'Interdits'}
          </button>
        </div>
      </div>

    </div>
  );
}
