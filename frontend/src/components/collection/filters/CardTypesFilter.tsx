import { CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface CardTypesFilterProps {
  value: CardType[];
  onChange: (types: CardType[]) => void;
  className?: string;
}

export function CardTypesFilter({ value, onChange, className = '' }: CardTypesFilterProps) {
  const { t } = useLanguage();

  const handleTypeToggle = (type: CardType) => {
    const newTypes = value.includes(type)
      ? value.filter((t) => t !== type)
      : [...value, type];
    onChange(newTypes);
  };

  const types: CardType[] = [
    CardType.CHARACTER,
    CardType.ACTION,
    CardType.ITEM,
    CardType.LOCATION
  ];

  return (
    <div className={className}>
      <label className="sr-only">
        {t.filters.types}
      </label>
      <div className="flex flex-wrap gap-2 justify-start md:justify-end w-full">
        {types.map((type) => (
          <button
            key={type}
            onClick={() => handleTypeToggle(type)}
            className={`px-3 py-2 rounded text-sm transition ${
              value.includes(type)
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {t.cardType[type as keyof typeof t.cardType]}
          </button>
        ))}
      </div>
    </div>
  );
}
