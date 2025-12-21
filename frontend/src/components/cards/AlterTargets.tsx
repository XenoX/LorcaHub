import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { cardService } from '@/services/cardService';
import { CardReferencedText } from '../decks/CardReferencedText';
import { useLanguage } from '@/i18n/LanguageContext';

interface AlterTargetsProps {
  cardId: string;
  keywordAbilities: string[];
}

// Keywords that indicate Alter/Shift ability in all languages (case-insensitive)
// Can have a number suffix like "Shift 3", "Alter 2", etc.
// EN: Shift, FR: Alter, DE: Gestaltwandel, IT: Trasformazione
const ALTER_KEYWORD_PATTERN = /^(shift|alter|gestaltwandel|trasformazione)(\s+\d+)?$/i;

export function AlterTargets({ cardId, keywordAbilities }: AlterTargetsProps) {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);

  // Check if card has Alter keyword (case-insensitive)
  const hasAlterKeyword = keywordAbilities.some((keyword) =>
    ALTER_KEYWORD_PATTERN.test(keyword.trim())
  );

  // Fetch alter targets only if card has Alter keyword
  const { data: alterTargets, isLoading } = useQuery({
    queryKey: ['alter-targets', cardId, language],
    queryFn: () => cardService.getAlterTargets(cardId, language),
    enabled: hasAlterKeyword,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Don't render if no Alter keyword
  if (!hasAlterKeyword) {
    return null;
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
        <div className="flex items-center gap-2 text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{t.cardList?.loading || 'Loading...'}</span>
        </div>
      </div>
    );
  }

  // Don't render if no targets
  const totalTargets =
    (alterTargets?.coreCards.length || 0) + (alterTargets?.otherCards.length || 0);
  if (totalTargets === 0) {
    return null;
  }

  // Build text with card references for CardReferencedText
  const buildCardRefsText = (
    cardIds: Array<{ id: string }>
  ): string => {
    return cardIds.map((c) => `{#${c.id}}`).join('  •  ');
  };

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-300 hover:text-white transition-colors"
      >
        <span>
          {t.cardDetails.alterTargets} ({totalTargets})
        </span>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-3">
          {/* CORE cards */}
          {alterTargets?.coreCards && alterTargets.coreCards.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-green-400 uppercase tracking-wide mb-2">
                {t.cardDetails.coreFormat}
              </h4>
              <CardReferencedText
                text={buildCardRefsText(alterTargets.coreCards)}
                className="text-sm text-gray-300"
              />
            </div>
          )}

          {/* Non-CORE cards */}
          {alterTargets?.otherCards && alterTargets.otherCards.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-amber-400 uppercase tracking-wide mb-2">
                {t.cardDetails.infinityOnly}
              </h4>
              <CardReferencedText
                text={buildCardRefsText(alterTargets.otherCards)}
                className="text-sm text-gray-300"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
