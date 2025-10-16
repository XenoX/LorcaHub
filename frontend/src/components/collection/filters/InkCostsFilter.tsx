import { InkCost } from '@/components/cards/InkCost';
import { useLanguage } from '@/i18n/LanguageContext';

interface InkCostsFilterProps {
  value: number[];
  onChange: (costs: number[]) => void;
  className?: string;
}

export function InkCostsFilter({ value, onChange, className = '' }: InkCostsFilterProps) {
  const { t } = useLanguage();

  const handleCostToggle = (cost: number) => {
    const newCosts = value.includes(cost)
      ? value.filter((c) => c !== cost)
      : [...value, cost];
    onChange(newCosts);
  };

  return (
    <div className={className}>
      <label className="sr-only">
        {t.filters.inkCost}
      </label>
      <div className="flex flex-wrap gap-2 justify-start md:justify-end">
        {[...Array(10)].map((_, i) => {
          const cost = i + 1;
          return (
            <button
              key={cost}
              onClick={() => handleCostToggle(cost)}
              className={`p-1 rounded transition relative ${
                value.includes(cost)
                  ? 'ring-2 ring-blue-400'
                  : 'hover:bg-gray-700'
              }`}
            >
              <InkCost cost={cost === 10 ? 10 : cost} size="sm" />
              {cost === 10 && (
                <span className="absolute -top-1 -right-1 text-xs text-white bg-blue-600 rounded-full w-4 h-4 flex items-center justify-center">
                  +
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
