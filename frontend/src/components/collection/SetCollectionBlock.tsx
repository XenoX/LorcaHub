import { Link } from 'react-router-dom';
import { SetCollectionStats } from '@/types/collection.types';
import { CollectionProgressBar } from './CollectionProgressBar';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';

interface SetCollectionBlockProps {
  stats: SetCollectionStats;
  userId?: string; // For public collection view
}

// Mapping des setCode vers les codes de logos et numéros pour les fichiers
const SET_LOGO_MAP: Record<string, { code: string; logoNumber: number } | null> = {
  '1': { code: 'TFC', logoNumber: 1 },
  '2': { code: 'ROF', logoNumber: 2 },
  '3': { code: 'ITI', logoNumber: 3 },
  '4': { code: 'UR', logoNumber: 4 },
  '5': { code: 'SS', logoNumber: 5 },
  '6': { code: 'AS', logoNumber: 6 },
  '7': { code: 'AI', logoNumber: 7 },
  '8': { code: 'ROJ', logoNumber: 8 },
  '9': { code: 'F', logoNumber: 9 },
  '10': { code: 'WW', logoNumber: 10 },
  '11': { code: 'W', logoNumber: 11 },
  '12': { code: 'WIL', logoNumber: 12 },
  '13': { code: 'ATV', logoNumber: 13 },
  '14': { code: 'HPC', logoNumber: 14 },
  'gateway1': { code: 'GW', logoNumber: 7 },
  'quest1': null, // Pas de logo pour les quêtes
  'quest2': null, // Pas de logo pour les quêtes
};

export function SetCollectionBlock({ stats, userId }: SetCollectionBlockProps) {
  const { t, cardLanguage } = useLanguage();
  const { formatPrice } = useCurrency();
  const { setName, setCode, standardOwned, standardTotal, specialOwned, specialTotal, isActive, coreAllowed, totalPrice } =
    stats;

  // Construire le chemin du logo en se basant sur setCode
  const logoInfo = SET_LOGO_MAP[setCode];
  let logoSrc: string | null = null;
  let enLogoSrc: string | null = null;

  if (logoInfo) {
    const paddedNumber = String(logoInfo.logoNumber).padStart(2, '0');
    logoSrc = `/logo/sets/${paddedNumber}_${logoInfo.code}_${cardLanguage}.png`;
    // Some locales may not have a localized logo yet (e.g. DE for a freshly added set).
    enLogoSrc = `/logo/sets/${paddedNumber}_${logoInfo.code}_en.png`;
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
      className={`relative block rounded-xl overflow-hidden shadow-xl border border-gray-700/50 transition-all duration-300 hover:scale-[1.03] hover:border-purple-500/50 hover:shadow-purple-500/20 hover:shadow-2xl ${
        isActive ? 'opacity-100' : 'opacity-50'
      }`}
    >
      {/* Background logo with blur effect */}
      {logoSrc && (
        <div
          className="absolute inset-0 flex items-start justify-center overflow-hidden pointer-events-none pt-1"
          aria-hidden="true"
        >
          <img
            src={logoSrc}
            alt=""
            className="h-24 w-auto opacity-10"
            onError={(e) => {
              const img = e.currentTarget;
              // Fall back to the EN logo when the localized one is missing, then hide.
              if (enLogoSrc && !img.src.endsWith(enLogoSrc)) {
                img.src = enLogoSrc;
              } else {
                img.style.display = 'none';
              }
            }}
          />
        </div>
      )}

      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/40 via-gray-900/20 to-gray-900/60" />

      {/* Fallback background for sets without logo */}
      {!logoSrc && (
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-gray-900 to-gray-900" />
      )}

      {/* Content */}
      <div className="relative z-10 p-3 flex flex-col min-h-[140px]">
        {/* Header: Title + Percentage */}
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {/^\d+$/.test(setCode) && (
                  <span className="text-xs font-semibold text-gray-400 bg-gray-800/80 px-1.5 py-0.5 rounded [text-shadow:none]">
                    {setCode}
                  </span>
                )}
                <h3 className="text-base font-bold text-white truncate [text-shadow:_-1px_-1px_0_rgb(0_0_0_/_60%),_1px_-1px_0_rgb(0_0_0_/_60%),_-1px_1px_0_rgb(0_0_0_/_60%),_1px_1px_0_rgb(0_0_0_/_60%),_0_2px_8px_rgb(0_0_0_/_50%)]">
                  {setName}
                </h3>
                {coreAllowed && (
                  <span className="text-[10px] font-medium text-blue-400/80 [text-shadow:_0_1px_4px_rgb(0_0_0_/_60%)]">
                    • CORE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-300 mt-0.5 [text-shadow:_-1px_-1px_0_rgb(0_0_0_/_50%),_1px_-1px_0_rgb(0_0_0_/_50%),_-1px_1px_0_rgb(0_0_0_/_50%),_1px_1px_0_rgb(0_0_0_/_50%)]">
              {totalOwned}/{totalCards} {t.collection?.cards || 'cartes'}
            </p>
            {totalPrice !== null && totalPrice > 0 && (
              <p className="text-xs text-amber-400 font-medium mt-0.5 [text-shadow:_-1px_-1px_0_rgb(0_0_0_/_50%),_1px_-1px_0_rgb(0_0_0_/_50%),_-1px_1px_0_rgb(0_0_0_/_50%),_1px_1px_0_rgb(0_0_0_/_50%)]">
                {formatPrice(totalPrice, { decimals: false })}
              </p>
            )}
          </div>
          <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 flex-shrink-0 [filter:_drop-shadow(0_2px_4px_rgb(0_0_0_/_50%))]">
            {completionPercentage}%
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-grow"></div>

        {/* Progress bars */}
        <div className="space-y-1.5 mt-4">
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
          <div className="mt-3 text-center text-sm text-gray-400 italic">
            {t.collection?.noMatchingCards || 'Aucune carte correspondante'}
          </div>
        )}
      </div>
    </Link>
  );
}
