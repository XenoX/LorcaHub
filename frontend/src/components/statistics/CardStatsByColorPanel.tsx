import { useState, useMemo } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { StatRangeBar } from './StatRangeBar';
import strengthIcon from '@/assets/icons/strength.png';
import willpowerIcon from '@/assets/icons/willpower.png';
import loreIcon from '@/assets/icons/lore.png';
import inkCostIcon from '@/assets/icons/inkcost.svg';
import type { ColorCardStats, StatisticsRefData } from '@/services/statisticsService';

interface CardStatsByColorPanelProps {
  data: ColorCardStats[];
  refData?: StatisticsRefData;
}

const COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const CARD_TYPES = ['CHARACTER', 'ACTION', 'SONG', 'ITEM', 'LOCATION'];


export function CardStatsByColorPanel({ data, refData }: CardStatsByColorPanelProps) {
  const { t, language } = useLanguage();
  const [selectedColor, setSelectedColor] = useState<string>('Amber');

  const selectedColorStats = data.find((d) => d.color === selectedColor);

  // Create translation lookup maps from refData
  const translations = useMemo(() => {
    const abilityMap: Record<string, string> = {};
    const subtypeMap: Record<string, string> = {};

    if (refData) {
      for (const ability of refData.abilities) {
        // Use translated name if available, otherwise fallback to keyEn
        abilityMap[ability.keyEn] = ability.translations[language] || ability.keyEn;
      }
      for (const subtype of refData.subtypes) {
        subtypeMap[subtype.keyEn] = subtype.translations[language] || subtype.keyEn;
      }
    }

    return { abilityMap, subtypeMap };
  }, [refData, language]);

  // Helper to translate ability/subtype keyEn to current language
  const translateAbility = (keyEn: string) => translations.abilityMap[keyEn] || keyEn;
  const translateSubtype = (keyEn: string) => translations.subtypeMap[keyEn] || keyEn;

  // Pre-calculate min/max for all stats across all colors
  const statsRanges = useMemo(() => {
    // Average character stats
    const inkCosts = data.map((d) => d.averageInkCost);
    const strengths = data.map((d) => d.averageStrength);
    const willpowers = data.map((d) => d.averageWillpower);
    const lores = data.map((d) => d.averageLore);

    // Type distribution
    const typeRanges: Record<string, { min: number; max: number }> = {};
    CARD_TYPES.forEach((type) => {
      const counts = data.map((d) => d.typeDistribution[type] || 0);
      typeRanges[type] = {
        min: Math.min(...counts),
        max: Math.max(...counts),
      };
    });

    // Keyword abilities - calculate ranges for all abilities across all colors
    const allAbilities = new Set<string>();
    data.forEach((d) => {
      Object.keys(d.keywordAbilities).forEach((ability) => {
        allAbilities.add(ability);
      });
    });

    const abilityRanges: Record<string, { min: number; max: number }> = {};
    allAbilities.forEach((ability) => {
      const counts = data.map((d) => d.keywordAbilities[ability] || 0);
      abilityRanges[ability] = {
        min: Math.min(...counts),
        max: Math.max(...counts),
      };
    });

    // Subtypes - calculate ranges for all subtypes across all colors
    const allSubtypes = new Set<string>();
    data.forEach((d) => {
      Object.keys(d.subtypes).forEach((subtype) => {
        allSubtypes.add(subtype);
      });
    });

    const subtypeRanges: Record<string, { min: number; max: number }> = {};
    allSubtypes.forEach((subtype) => {
      const counts = data.map((d) => d.subtypes[subtype] || 0);
      subtypeRanges[subtype] = {
        min: Math.min(...counts),
        max: Math.max(...counts),
      };
    });

    return {
      inkCost: { min: Math.min(...inkCosts), max: Math.max(...inkCosts) },
      strength: { min: Math.min(...strengths), max: Math.max(...strengths) },
      willpower: { min: Math.min(...willpowers), max: Math.max(...willpowers) },
      lore: { min: Math.min(...lores), max: Math.max(...lores) },
      types: typeRanges,
      abilities: abilityRanges,
      subtypes: subtypeRanges,
    };
  }, [data]);

  const getColorKey = (color: string): keyof typeof t.statistics => {
    return color as keyof typeof t.statistics;
  };

  const getTypeKey = (type: string): keyof typeof t.statistics => {
    return type as keyof typeof t.statistics;
  };

  const formatDecimal = (value: number) => value.toFixed(1);

  // Helper to create marker with value as tooltip
  const createMarker = (value: number, format?: (v: number) => string) => (
    <ColorIcon color={selectedColor} size="sm" title={(format || String)(value)} />
  );

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 md:p-6 border border-gray-700/50">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.cardStatsByColor}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {t.statistics.cardStatsByColorDescription}
      </p>

      {/* Color tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {COLORS.map((color) => (
          <button
            key={color}
            onClick={() => setSelectedColor(color)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
              selectedColor === color
                ? 'bg-amber-600/20 border-amber-500/50 border text-amber-300'
                : 'bg-gray-700/50 border-gray-600/50 border text-gray-400 hover:text-white hover:border-gray-500'
            }`}
          >
            <ColorIcon color={color} size="sm" />
            <span className="text-sm font-medium hidden sm:inline">
              {t.statistics[getColorKey(color)] || color}
            </span>
          </button>
        ))}
      </div>

      {selectedColorStats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Average character stats */}
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-400 mb-4">
              {t.statistics.averageCharacterStats}
            </h4>
            <div className="space-y-4">
              <StatRangeBar
                label={t.statistics.ink}
                value={selectedColorStats.averageInkCost}
                min={statsRanges.inkCost.min}
                max={statsRanges.inkCost.max}
                marker={createMarker(selectedColorStats.averageInkCost, formatDecimal)}
                formatValue={formatDecimal}
                icon={
                  <img
                    src={inkCostIcon}
                    alt={t.statistics.ink}
                    className="w-5 h-5"
                  />
                }
              />
              <StatRangeBar
                label={t.statistics.strength}
                value={selectedColorStats.averageStrength}
                min={statsRanges.strength.min}
                max={statsRanges.strength.max}
                marker={createMarker(selectedColorStats.averageStrength, formatDecimal)}
                formatValue={formatDecimal}
                icon={
                  <img
                    src={strengthIcon}
                    alt={t.statistics.strength}
                    className="w-5 h-5"
                  />
                }
              />
              <StatRangeBar
                label={t.statistics.willpower}
                value={selectedColorStats.averageWillpower}
                min={statsRanges.willpower.min}
                max={statsRanges.willpower.max}
                marker={createMarker(selectedColorStats.averageWillpower, formatDecimal)}
                formatValue={formatDecimal}
                icon={
                  <img
                    src={willpowerIcon}
                    alt={t.statistics.willpower}
                    className="w-5 h-5"
                  />
                }
              />
              <StatRangeBar
                label={t.statistics.lore}
                value={selectedColorStats.averageLore}
                min={statsRanges.lore.min}
                max={statsRanges.lore.max}
                marker={createMarker(selectedColorStats.averageLore, formatDecimal)}
                formatValue={formatDecimal}
                icon={
                  <img
                    src={loreIcon}
                    alt={t.statistics.lore}
                    className="w-5 h-5 opacity-60"
                  />
                }
              />
            </div>
          </div>

          {/* Type distribution */}
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-400 mb-4">
              {t.statistics.typeDistribution}
            </h4>
            <div className="space-y-4">
              {CARD_TYPES.map((type) => {
                const count = selectedColorStats.typeDistribution[type] || 0;
                const range = statsRanges.types[type];
                return (
                  <StatRangeBar
                    key={type}
                    label={t.statistics[getTypeKey(type)] || type}
                    value={count}
                    min={range.min}
                    max={range.max}
                    marker={createMarker(count)}
                  />
                );
              })}
            </div>
          </div>

          {/* Keyword abilities */}
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-400 mb-4">
              {t.statistics.keywordAbilities}
            </h4>
            {Object.keys(selectedColorStats.keywordAbilities).length > 0 ? (
              <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                {Object.entries(selectedColorStats.keywordAbilities)
                  .sort(([, a], [, b]) => b - a)
                  .map(([abilityKey, count]) => {
                    const range = statsRanges.abilities[abilityKey];
                    return (
                      <StatRangeBar
                        key={abilityKey}
                        label={translateAbility(abilityKey)}
                        value={count}
                        min={range.min}
                        max={range.max}
                        marker={createMarker(count)}
                      />
                    );
                  })}
              </div>
            ) : (
              <p className="text-sm text-gray-500">{t.statistics.noKeywordAbilities}</p>
            )}
          </div>

          {/* Subtypes */}
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-400 mb-4">
              {t.statistics.subtypes}
            </h4>
            {Object.keys(selectedColorStats.subtypes).length > 0 ? (
              <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                {Object.entries(selectedColorStats.subtypes)
                  .sort(([, a], [, b]) => b - a)
                  .map(([subtypeKey, count]) => {
                    const range = statsRanges.subtypes[subtypeKey];
                    return (
                      <StatRangeBar
                        key={subtypeKey}
                        label={translateSubtype(subtypeKey)}
                        value={count}
                        min={range.min}
                        max={range.max}
                        marker={createMarker(count)}
                      />
                    );
                  })}
              </div>
            ) : (
              <p className="text-sm text-gray-500">{t.statistics.noSubtypes}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
