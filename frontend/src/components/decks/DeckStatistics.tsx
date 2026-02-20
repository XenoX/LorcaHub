import { useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckCard } from '@/types/deck.types.ts';
import type { Set } from '@/services/setService';
import { RarityIcon } from '../cards/RarityIcon';
import { ColorIcon } from '../cards/ColorIcon';
import { getSetAcronym } from '@/utils/sets';
import strengthIcon from '../../assets/icons/strength.png';
import willpowerIcon from '../../assets/icons/willpower.png';
import loreIcon from '../../assets/icons/lore.png';

interface DeckStatisticsProps {
  deckCards: DeckCard[];
  sets?: Set[];
}

// Collapsible section header component
function SectionHeader({
  title,
  isExpanded,
  onToggle,
  showDivider = true
}: {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  showDivider?: boolean;
}) {
  return (
    <>
      {showDivider && <hr className="mx-auto w-3/4 border-gray-700 mb-2" />}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-300 mb-2 hover:text-white transition-colors"
      >
        <span>{title}</span>
{!isExpanded && (
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>
    </>
  );
}

const STORAGE_KEY = 'deckStatistics.collapsedSections';

type SectionKey = 'costCurve' | 'characterAverages' | 'colors' | 'keywords' | 'classifications' | 'rarities' | 'licenses' | 'chapters';

function getInitialExpandedState(): Record<SectionKey, boolean> {
  const allExpanded: Record<SectionKey, boolean> = {
    costCurve: true,
    characterAverages: true,
    colors: true,
    keywords: true,
    classifications: true,
    rarities: true,
    licenses: false,
    chapters: true,
  };

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const collapsedSections: SectionKey[] = JSON.parse(stored);
      collapsedSections.forEach(section => {
        if (section in allExpanded) {
          allExpanded[section] = false;
        }
      });
    }
  } catch {
    // Ignore localStorage errors
  }

  return allExpanded;
}

export function DeckStatistics({ deckCards, sets = [] }: DeckStatisticsProps) {
  const { t, language } = useLanguage();

  // Expanded state for each section (all expanded by default, collapsed ones stored in localStorage)
  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>(getInitialExpandedState);

  // Save collapsed sections to localStorage
  useEffect(() => {
    const collapsedSections = (Object.keys(expanded) as SectionKey[]).filter(key => !expanded[key]);
    try {
      if (collapsedSections.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(collapsedSections));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [expanded]);

  const toggleSection = (section: SectionKey) => {
    setExpanded(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const charactersCount = deckCards
    .filter(dc => dc.card.type === 'CHARACTER')
    .reduce((sum, dc) => sum + dc.quantity, 0);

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

  // Calculate keywords using keywordAbilities (already translated)
  const keywords: Record<string, number> = {};
  deckCards.forEach((dc) => {
    const translation = dc.card.translations.find(t => t.language === language) || dc.card.translations[0];
    const keywordAbilities = translation?.keywordAbilities || [];

    keywordAbilities.forEach((keyword) => {
      keywords[keyword] = (keywords[keyword] || 0) + dc.quantity;
    });
  });

  const hasKeywords = Object.keys(keywords).length > 0;

  // Calculate character subtypes (use translated subtypes from current language)
  const subtypes: Record<string, number> = {};
  deckCards.forEach((dc) => {
    if (dc.card.type === 'CHARACTER') {
      const translation = dc.card.translations.find(t => t.language === language) || dc.card.translations[0];
      if (translation?.subtypes && translation.subtypes.length > 0) {
        translation.subtypes.forEach((subtype) => {
          subtypes[subtype] = (subtypes[subtype] || 0) + dc.quantity;
        });
      }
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

  // Calculate cards by license (story/franchise)
  const byLicense: Record<string, number> = {};
  deckCards.forEach((dc) => {
    const translation = dc.card.translations.find(t => t.language === language) || dc.card.translations[0];
    const license = translation?.story;
    if (license) {
      byLicense[license] = (byLicense[license] || 0) + dc.quantity;
    }
  });

  const hasLicenses = Object.keys(byLicense).length > 0;

  // Calculate cards by color (bi-color cards are treated as a separate "color")
  const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
  const byColor: Record<string, number> = {};
  deckCards.forEach((dc) => {
    // Sort colors according to official order to ensure consistent key
    const sortedColors = [...dc.card.colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
    const colorKey = sortedColors.join('/');
    byColor[colorKey] = (byColor[colorKey] || 0) + dc.quantity;
  });

  const hasColors = Object.keys(byColor).length > 0;

  // Special origin classifications to display separately (EN/FR + DE + IT)
  const originTypes = new Set([
    'Dreamborn', 'Storyborn', 'Floodborn', // EN & FR
    'Traumgestalt', 'Sagengestalt', 'Flutgestalt', // DE
    'Immaginato', 'Classico', 'Imbevuto', // IT
  ]);

  const regularSubtypes = Object.entries(subtypes).filter(([s]) => !originTypes.has(s));
  const originSubtypes = Object.entries(subtypes).filter(([s]) => originTypes.has(s));

  return (
    <>
      {/* Cost curve */}
      <div>
        <SectionHeader
          title={t.decks.costCurve}
          isExpanded={expanded.costCurve}
          onToggle={() => toggleSection('costCurve')}
          showDivider={false}
        />
        {expanded.costCurve && (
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
        )}
      </div>

      {/* Character averages */}
      {charactersCount > 0 && (
        <div>
          <SectionHeader
            title={t.decks.characterAverages}
            isExpanded={expanded.characterAverages}
            onToggle={() => toggleSection('characterAverages')}
          />
          {expanded.characterAverages && (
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
          )}
        </div>
      )}

      {/* Cards by color */}
      {hasColors && (
        <div>
          <SectionHeader
            title={t.decks.cardsByColor}
            isExpanded={expanded.colors}
            onToggle={() => toggleSection('colors')}
          />
          {expanded.colors && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(byColor)
                .sort(([a], [b]) => {
                  // Sort by first color in official order
                  const aColors = a.split('/');
                  const bColors = b.split('/');
                  const aIndex = colorOrder.indexOf(aColors[0]);
                  const bIndex = colorOrder.indexOf(bColors[0]);
                  if (aIndex !== bIndex) return aIndex - bIndex;
                  // If same first color, single colors come before bi-colors
                  if (aColors.length !== bColors.length) return aColors.length - bColors.length;
                  // If both bi-color with same first, sort by second color
                  if (aColors.length > 1 && bColors.length > 1) {
                    return colorOrder.indexOf(aColors[1]) - colorOrder.indexOf(bColors[1]);
                  }
                  return 0;
                })
                .map(([colorKey, count]) => {
                  const colors = colorKey.split('/');
                  return (
                    <div key={colorKey} className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {colors.map((color) => (
                          <ColorIcon key={color} color={color} size="sm" className="!w-4 !h-4" />
                        ))}
                      </div>
                      <span className="text-white font-semibold">{count}</span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Keywords */}
      {hasKeywords && (
        <div>
          <SectionHeader
            title={t.decks.keywords}
            isExpanded={expanded.keywords}
            onToggle={() => toggleSection('keywords')}
          />
          {expanded.keywords && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(keywords)
                .sort(([, a], [, b]) => b - a)
                .map(([keyword, count]) => (
                  <div key={keyword} className="flex justify-between">
                    <span className="text-gray-400">{keyword}</span>
                    <span className="text-white font-semibold">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Character subtypes */}
      {hasSubtypes && (
        <div>
          <SectionHeader
            title={t.decks.characterSubtypes}
            isExpanded={expanded.classifications}
            onToggle={() => toggleSection('classifications')}
          />
          {expanded.classifications && (
            <>
              {regularSubtypes.length > 0 && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {regularSubtypes
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([subtype, count]) => (
                      <div key={subtype} className="flex justify-between">
                        <span className="text-gray-400 truncate">{subtype}</span>
                        <span className="text-white font-semibold">{count}</span>
                      </div>
                    ))}
                </div>
              )}
              {originSubtypes.length > 0 && (
                <div className="mt-3 pt-2 border-t border-gray-700/50">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-500">
                    {originSubtypes
                      .sort(([, a], [, b]) => b - a)
                      .map(([subtype, count]) => (
                        <span key={subtype}>{subtype}: {count}</span>
                      ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Cards by rarity */}
      {hasRarities && (
        <div>
          <SectionHeader
            title={t.decks.cardsByRarity}
            isExpanded={expanded.rarities}
            onToggle={() => toggleSection('rarities')}
          />
          {expanded.rarities && (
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
          )}
        </div>
      )}

      {/* Cards by set */}
      <div>
        <SectionHeader
          title={t.decks.cardsBySet}
          isExpanded={expanded.chapters}
          onToggle={() => toggleSection('chapters')}
        />
        {expanded.chapters && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(bySet)
              .sort(([a], [b]) => {
                const numA = parseInt(a, 10);
                const numB = parseInt(b, 10);
                if (!isNaN(numA) && !isNaN(numB)) {
                  return numA - numB;
                }
                return a.localeCompare(b);
              })
              .map(([setCode, count]) => {
                const set = sets.find(s => s.setCode === setCode);
                return (
                  <div key={setCode} className="flex justify-between" title={set?.name || ''}>
                    <span className="text-gray-400 cursor-help">
                      {setCode} {getSetAcronym(setCode)}
                    </span>
                    <span className="text-white font-semibold">{count}</span>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Cards by license */}
      {hasLicenses && (
        <div>
          <SectionHeader
            title={t.decks.cardsByLicense}
            isExpanded={expanded.licenses}
            onToggle={() => toggleSection('licenses')}
          />
          {expanded.licenses && (
            <div className="grid grid-cols-1 gap-1 text-xs">
              {Object.entries(byLicense)
                .sort(([, a], [, b]) => b - a)
                .map(([license, count]) => (
                  <div key={license} className="flex justify-between">
                    <span className="text-gray-400 truncate">{license}</span>
                    <span className="text-white font-semibold ml-2">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
