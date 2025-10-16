import { CardRarity } from '@/types/card.types';
import { RarityIcon } from '@/components/cards/RarityIcon';
import { useLanguage } from '@/i18n/LanguageContext';

interface RaritiesFilterProps {
  value: CardRarity[];
  onChange: (rarities: CardRarity[]) => void;
  className?: string;
}

export function RaritiesFilter({ value, onChange, className = '' }: RaritiesFilterProps) {
  const { t } = useLanguage();

  const handleRarityToggle = (rarity: CardRarity) => {
    const newRarities = value.includes(rarity)
      ? value.filter((r) => r !== rarity)
      : [...value, rarity];
    onChange(newRarities);
  };

  const rarities: CardRarity[] = [
    CardRarity.COMMON,
    CardRarity.UNCOMMON,
    CardRarity.RARE,
    CardRarity.SUPER_RARE,
    CardRarity.LEGENDARY,
    CardRarity.EPIC,
    CardRarity.ENCHANTED,
    CardRarity.ICONIC,
    CardRarity.SPECIAL
  ];

  return (
    <div className={className}>
      <label className="sr-only">
        {t.filters.rarities}
      </label>
      <div className="flex flex-wrap gap-2 justify-start md:justify-center">
        {rarities.map((rarity) => (
          <button
            key={rarity}
            onClick={() => handleRarityToggle(rarity)}
            className={`p-2 rounded transition ${
              value.includes(rarity)
                ? 'ring-2 ring-purple-400'
                : 'hover:bg-gray-700'
            }`}
          >
            <RarityIcon rarity={rarity} size="md" />
          </button>
        ))}
      </div>
    </div>
  );
}
