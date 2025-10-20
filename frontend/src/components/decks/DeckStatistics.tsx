import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckCard } from '@/types/deck.types.ts';
import { RarityIcon } from '../cards/RarityIcon';
import strengthIcon from '../../assets/icons/strength.png';
import willpowerIcon from '../../assets/icons/willpower.png';
import loreIcon from '../../assets/icons/lore.png';

interface DeckStatisticsProps {
  deckCards: DeckCard[];
}

export function DeckStatistics({ deckCards }: DeckStatisticsProps) {
  const { t, language } = useLanguage();

  const charactersCount = deckCards
    .filter(dc => dc.card.type === 'CHARACTER')
    .reduce((sum, dc) => sum + dc.quantity, 0);

  // Helper functions for keyword detection
  const hasKeywordAtLineStart = (text: string, keyword: string): boolean => {
    const pattern = new RegExp(`(^|\\n)${keyword}(?:\\s|$)`, 'm');
    return pattern.test(text);
  };

  const hasKeywordWithValue = (text: string, keyword: string): boolean => {
    const pattern = new RegExp(`(^|\\n)${keyword}\\s*[+]?\\d`, 'm');
    return pattern.test(text);
  };

  // Calculate cost curve (from 1 to 7+)
  const costCurve = Array.from({ length: 7 }, (_, i) => {
    const cost = i + 1; // Start from 1 instead of 0
    const count = deckCards.reduce((sum, dc) => {
      const cardCost = dc.card.cost;
      if (cost === 7) {
        return cardCost >= 7 ? sum + dc.quantity : sum;
      }
      return cardCost === cost ? sum + dc.quantity : sum;
    }, 0);
    return { cost, count };
  });

  const maxCostCount = Math.max(...costCurve.map(c => c.count), 1);

  // Calculate character averages
  const avgStrength = charactersCount > 0
    ? (deckCards
        .filter(dc => dc.card.type === 'CHARACTER' && dc.card.strength !== null)
        .reduce((sum, dc) => sum + (dc.card.strength || 0) * dc.quantity, 0) / charactersCount).toFixed(1)
    : '0.0';

  const avgWillpower = charactersCount > 0
    ? (deckCards
        .filter(dc => dc.card.type === 'CHARACTER' && dc.card.willpower !== null)
        .reduce((sum, dc) => sum + (dc.card.willpower || 0) * dc.quantity, 0) / charactersCount).toFixed(1)
    : '0.0';

  const avgLore = charactersCount > 0
    ? (deckCards
        .filter(dc => dc.card.type === 'CHARACTER' && dc.card.lore !== null)
        .reduce((sum, dc) => sum + (dc.card.lore || 0) * dc.quantity, 0) / charactersCount).toFixed(1)
    : '0.0';

  // Calculate keywords
  const keywords: Record<string, number> = {
    rush: 0, ward: 0, evasive: 0, shift: 0, reckless: 0,
    support: 0, challenger: 0, singer: 0, bodyguard: 0, resist: 0, vanish: 0
  };

  deckCards.forEach((dc) => {
    const translation = dc.card.translations.find(t => t.language === language) || dc.card.translations[0];
    const text = translation?.text || '';

    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.rush)) keywords.rush += dc.quantity;
    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.ward)) keywords.ward += dc.quantity;
    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.evasive)) keywords.evasive += dc.quantity;
    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.reckless)) keywords.reckless += dc.quantity;
    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.bodyguard)) keywords.bodyguard += dc.quantity;
    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.vanish)) keywords.vanish += dc.quantity;
    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.shift)) keywords.shift += dc.quantity;
    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.challenger)) keywords.challenger += dc.quantity;
    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.support)) keywords.support += dc.quantity;
    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.singer)) keywords.singer += dc.quantity;
    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.resist)) keywords.resist += dc.quantity;
  });

  const hasKeywords = Object.values(keywords).some(count => count > 0);

  // Calculate character subtypes
  const subtypes: Record<string, number> = {};
  deckCards.forEach((dc) => {
    if (dc.card.type === 'CHARACTER' && dc.card.subtypes && dc.card.subtypes.length > 0) {
      dc.card.subtypes.forEach((subtype) => {
        subtypes[subtype] = (subtypes[subtype] || 0) + dc.quantity;
      });
    }
  });

  const hasSubtypes = Object.keys(subtypes).length > 0;

  // Calculate cards by rarity
  const byRarity: Record<string, number> = {};
  deckCards.forEach((dc) => {
    const rarity = dc.card.rarity;
    byRarity[rarity] = (byRarity[rarity] || 0) + dc.quantity;
  });

  const hasRarities = Object.keys(byRarity).length > 0;

  // Calculate cards by set
  const bySet: Record<string, number> = {};
  deckCards.forEach((dc) => {
    const setCode = dc.card.setCode;
    bySet[setCode] = (bySet[setCode] || 0) + dc.quantity;
  });

  // Map set codes to their English acronyms
  const setAcronyms: Record<string, string> = {
    '1': 'TFC',  // The First Chapter
    '2': 'ROF',  // Rise of the Floodborn
    '3': 'INK',  // Into the Inklands
    '4': 'URS',  // Ursula's Return
    '5': 'SSK',  // Shimmering Skies
    '6': 'AZS',  // Azurite Sea
    '7': 'ARI',  // Archazia's Island
    '8': 'JAF',  // Reign of Jafar
    '9': 'FAB',  // Fabled
    '10': 'WHI', // Whispers In The Well
  };

  return (
    <>
      {/* Cost curve */}
      <div>
        <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.costCurve}</div>
        <div className="grid grid-cols-7 gap-1">
          {costCurve.map((item) => {
            const heightPercent = maxCostCount > 0 ? (item.count / maxCostCount) * 100 : 0;
            return (
              <div key={item.cost} className="flex flex-col items-center">
                <div className="w-full h-[50px] bg-gray-700 rounded-sm flex items-end">
                  <div
                    className="bg-purple-500 w-full rounded-sm transition-all"
                    style={{ height: `${heightPercent}%` }}
                  ></div>
                </div>
                <span className="text-[10px] text-gray-400 mt-1">{item.cost === 7 ? '7+' : item.cost}</span>
                <span className="text-[10px] text-white font-semibold">{item.count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Character averages */}
      {charactersCount > 0 && (
        <div>
          <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
          <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.characterAverages}</div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="flex items-center justify-center gap-1">
              <img src={strengthIcon} alt="Strength" className="w-5 h-5" />
              <span className="text-white font-semibold">{avgStrength}</span>
            </div>
            <div className="flex items-center justify-center gap-1">
              <img src={willpowerIcon} alt="Willpower" className="w-5 h-5" />
              <span className="text-white font-semibold">{avgWillpower}</span>
            </div>
            <div className="flex items-center justify-center gap-1">
              <img src={loreIcon} alt="Lore" className="w-5 h-5" />
              <span className="text-white font-semibold">{avgLore}</span>
            </div>
          </div>
        </div>
      )}

      {/* Keywords */}
      {hasKeywords && (
        <div>
          <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
          <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.keywords}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {keywords.rush > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordRush}</span>
                <span className="text-white font-semibold">{keywords.rush}</span>
              </div>
            )}
            {keywords.ward > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordWard}</span>
                <span className="text-white font-semibold">{keywords.ward}</span>
              </div>
            )}
            {keywords.evasive > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordEvasive}</span>
                <span className="text-white font-semibold">{keywords.evasive}</span>
              </div>
            )}
            {keywords.shift > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordShift}</span>
                <span className="text-white font-semibold">{keywords.shift}</span>
              </div>
            )}
            {keywords.challenger > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordChallenger}</span>
                <span className="text-white font-semibold">{keywords.challenger}</span>
              </div>
            )}
            {keywords.support > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordSupport}</span>
                <span className="text-white font-semibold">{keywords.support}</span>
              </div>
            )}
            {keywords.reckless > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordReckless}</span>
                <span className="text-white font-semibold">{keywords.reckless}</span>
              </div>
            )}
            {keywords.singer > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordSinger}</span>
                <span className="text-white font-semibold">{keywords.singer}</span>
              </div>
            )}
            {keywords.bodyguard > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordBodyguard}</span>
                <span className="text-white font-semibold">{keywords.bodyguard}</span>
              </div>
            )}
            {keywords.resist > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordResist}</span>
                <span className="text-white font-semibold">{keywords.resist}</span>
              </div>
            )}
            {keywords.vanish > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-400">{t.decks.keywordVanish}</span>
                <span className="text-white font-semibold">{keywords.vanish}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Character subtypes */}
      {hasSubtypes && (
        <div>
          <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
          <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.characterSubtypes}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(subtypes)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([subtype, count]) => (
                <div key={subtype} className="flex justify-between">
                  <span className="text-gray-400 truncate">{(t.decks.subtypes as Record<string, string>)[subtype] || subtype}</span>
                  <span className="text-white font-semibold">{count}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Cards by rarity */}
      {hasRarities && (
        <div>
          <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
          <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.cardsByRarity}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {Object.entries(byRarity)
              .sort(([a], [b]) => {
                // Sort by rarity order: COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY, EPIC, ENCHANTED, ICONIC, SPECIAL
                const rarityOrder = ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL'];
                return rarityOrder.indexOf(a) - rarityOrder.indexOf(b);
              })
              .map(([rarity, count]) => (
                <div key={rarity} className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <RarityIcon rarity={rarity} size="sm" className="!w-3 !h-3" />
                    <span className="text-gray-400">{t.rarity[rarity as keyof typeof t.rarity] || rarity}</span>
                  </div>
                  <span className="text-white font-semibold">{count}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Cards by set */}
      <div>
        <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
        <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.cardsBySet}</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {Object.entries(bySet)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([setCode, count]) => (
              <div key={setCode} className="flex justify-between">
                <span className="text-gray-400">
                  {setCode} {setAcronyms[setCode] || ''}
                </span>
                <span className="text-white font-semibold">{count}</span>
              </div>
            ))}
        </div>
      </div>
    </>
  );
}
