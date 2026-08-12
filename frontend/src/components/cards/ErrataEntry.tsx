import { AlertTriangle, ExternalLink } from 'lucide-react';
import type { Errata, ErrataTextType } from '../../types/errata.types';
import { useTranslation } from '../../i18n/LanguageContext';
import { ErrataTextDiff } from './ErrataTextDiff';
import loreIcon from '../../assets/icons/lore.png';

interface ErrataEntryProps {
  errata: Errata;
}

export function ErrataEntry({ errata }: ErrataEntryProps) {
  const t = useTranslation();

  const getTextTypeLabel = (textType: ErrataTextType): string => {
    switch (textType) {
      case 'NAME':
        return t.errata.textType.NAME;
      case 'CLASSIFICATION':
        return t.errata.textType.CLASSIFICATION;
      case 'EFFECT':
        return t.errata.textType.EFFECT;
      case 'ABILITY':
        return t.errata.textType.ABILITY;
      case 'KEYWORD_REMINDER':
        return t.errata.textType.KEYWORD_REMINDER;
      case 'LORE_VALUE':
        return t.errata.textType.LORE_VALUE;
      case 'FLAVOR_TEXT':
        return t.errata.textType.FLAVOR_TEXT;
      case 'OTHER':
        return t.errata.textType.OTHER;
      default:
        return textType;
    }
  };

  return (
    <div className="bg-gray-900/40 border border-red-500/20 rounded-lg p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2 py-0.5 text-xs font-semibold text-white rounded bg-red-600/80">
          {getTextTypeLabel(errata.textType)}
        </span>
        <span
          className={`px-2 py-0.5 text-xs font-semibold text-white rounded ${
            errata.isOfficial ? 'bg-green-600/80' : 'bg-gray-600'
          }`}
        >
          {errata.isOfficial ? t.errata.official : t.errata.community}
        </span>
        {errata.gameplayImpact && (
          <span className="px-2 py-0.5 text-xs font-semibold text-white rounded bg-orange-600/80 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {t.errata.filters.gameplayImpact}
          </span>
        )}
      </div>

      <div className="flex items-start gap-2">
        {errata.textType === 'LORE_VALUE' && (
          <img src={loreIcon} alt={t.errata.textType.LORE_VALUE} className="w-4 h-4 flex-shrink-0 mt-0.5 invert opacity-80" />
        )}
        <ErrataTextDiff before={errata.originalText} after={errata.correctedText} />
      </div>

      {errata.notes && <p className="text-xs text-gray-400 italic">{errata.notes}</p>}

      {errata.sourceUrl && (
        <a
          href={errata.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
        >
          <ExternalLink className="w-3 h-3" />
          {t.errata.sourceLabel}
        </a>
      )}
    </div>
  );
}
