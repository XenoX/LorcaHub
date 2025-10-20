import { Link } from 'react-router-dom';
import { SetCollectionStats } from '@/types/collection.types';
import { CollectionProgressBar } from './CollectionProgressBar';
import { useLanguage } from '@/i18n/LanguageContext';

interface SetCollectionBlockProps {
  stats: SetCollectionStats;
  userId?: string; // For public collection view
}

// Mapping des setNumber vers les codes de sets
const SET_CODE_MAP: Record<number, string> = {
  1: 'TFC',
  2: 'ROF',
  3: 'ITI',
  4: 'UR',
  5: 'SS',
  6: 'AS',
  7: 'AI',
  8: 'ROJ',
  9: 'F',
  10: 'WW',
  11: 'W',
};

export function SetCollectionBlock({ stats, userId }: SetCollectionBlockProps) {
  const { t, language } = useLanguage();
  const { setName, setNumber, setCode, standardOwned, standardTotal, specialOwned, specialTotal, isActive, coreAllowed } =
    stats;

  // Construire le chemin du logo (ne pas afficher pour Q1 et Q2)
  const setCodeShort = SET_CODE_MAP[setNumber];
  let logoSrc: string | null = null;

  if (setCodeShort && setCode !== 'Q1' && setCode !== 'Q2') {
    logoSrc = `/src/assets/logo/sets/${String(setNumber).padStart(2, '0')}_${setCodeShort}_${language}.png`;
  }

  // Calculate completion percentage
  const totalOwned = standardOwned + specialOwned;
  const totalCards = standardTotal + specialTotal;
  const completionPercentage = totalCards > 0 ? Math.round((totalOwned / totalCards) * 100) : 0;

  // Always show both bars if they have cards (foilMode filtering is handled by backend counts)
  const showStandardBar = standardTotal > 0;
  const showSpecialBar = specialTotal > 0;

  // Determine the link URL based on whether this is a public view or not
  const linkTo = userId
    ? `/collection/public/${userId}/chapter/${setCode}`
    : `/collection/chapter/${setCode}`;

  return (
    <Link
      to={linkTo}
      className={`block bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-6 shadow-xl border border-gray-700 transition-all hover:scale-105 hover:border-gray-600 flex flex-col ${
        isActive ? 'opacity-100' : 'opacity-50'
      }`}
    >
      {/* Logo */}
      {logoSrc && (
        <div className="flex justify-center mb-4">
          <img
            src={logoSrc}
            alt={setName}
            className="max-h-20 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-white">{setCode} - {setName}</h3>
            {coreAllowed && (
              <span className="px-2 py-0.5 text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/50 rounded">
                CORE
              </span>
            )}
          </div>
          <p className="text-sm text-gray-400 mt-1">
            {totalOwned}/{totalCards} {t.collection?.cards || 'cartes'}
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
            {completionPercentage}%
          </div>
        </div>
      </div>

      {/* Spacer pour pousser les progress bars en bas */}
      <div className="flex-grow"></div>

      {/* Progress bars */}
      <div className="space-y-3 mt-4">
        {showStandardBar && (
          <CollectionProgressBar
            owned={standardOwned}
            total={standardTotal}
            label={t.collection?.standardCards || 'Cartes standard'}
            color="blue"
          />
        )}

        {showSpecialBar && (
          <CollectionProgressBar
            owned={specialOwned}
            total={specialTotal}
            label={t.collection?.specialCards || 'Cartes spéciales'}
            color="purple"
          />
        )}
      </div>

      {/* Message when set is not active */}
      {!isActive && (
        <div className="mt-3 text-center text-sm text-gray-500 italic">
          {t.collection?.noMatchingCards || 'Aucune carte correspondante'}
        </div>
      )}
    </Link>
  );
}
