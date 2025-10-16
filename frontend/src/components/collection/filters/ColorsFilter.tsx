import { LORCANA_COLORS } from '@/types/card.types';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { useLanguage } from '@/i18n/LanguageContext';

interface ColorsFilterProps {
  value: string[];
  onChange: (colors: string[]) => void;
  className?: string;
}

export function ColorsFilter({ value, onChange, className = '' }: ColorsFilterProps) {
  const { t } = useLanguage();

  const handleColorToggle = (color: string) => {
    const newColors = value.includes(color)
      ? value.filter((c) => c !== color)
      : [...value, color];
    onChange(newColors);
  };

  return (
    <div className={className}>
      <label className="sr-only">
        {t.filters.colors}
      </label>
      <div className="flex flex-wrap gap-2">
        {LORCANA_COLORS.map((color) => (
          <button
            key={color}
            onClick={() => handleColorToggle(color)}
            className={`p-1 rounded transition ${
              value.includes(color)
                ? 'ring-2 ring-amber-400'
                : 'hover:bg-gray-700'
            }`}
          >
            <ColorIcon color={color} size="md" />
          </button>
        ))}
      </div>
    </div>
  );
}
