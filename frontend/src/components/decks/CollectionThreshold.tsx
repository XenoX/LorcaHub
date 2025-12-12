import { useLanguage } from '@/i18n/LanguageContext';

interface CollectionThresholdProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  fullWidth?: boolean;
}

export function CollectionThreshold({ value, onChange, disabled = false, fullWidth = false }: CollectionThresholdProps) {
  const { t } = useLanguage();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value));
  };

  const handleReset = () => {
    onChange(0);
  };

  const isActive = value > 0;

  const containerClass = `flex items-center gap-2 ${fullWidth ? 'w-full' : ''}`;
  const innerClass = `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${fullWidth ? 'flex-1' : ''} ${isActive ? 'bg-gray-800 border border-purple-500/50' : 'bg-gray-800 border border-gray-700'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
  const labelClass = `font-medium whitespace-nowrap ${isActive ? 'text-white' : 'text-gray-300'}`;
  const inputClass = `${fullWidth ? 'flex-1' : 'w-20'} h-1.5 bg-gray-600 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-purple-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:hover:bg-purple-400 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:bg-purple-500 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer disabled:cursor-not-allowed`;
  const valueClass = `font-bold w-10 text-right ${isActive ? 'text-purple-400' : 'text-gray-400'}`;

  return (
    <div className={containerClass}>
      <div className={innerClass}>
        <span className={labelClass}>
          {t.filters?.collectionPercent || '% collection'} ≥
        </span>
        <input
          type="range"
          min="0"
          max="100"
          step="10"
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className={inputClass}
        />
        <span className={valueClass}>
          {value}%
        </span>
      </div>
      {isActive && (
        <button
          type="button"
          onClick={handleReset}
          className="text-xs text-gray-400 hover:text-white transition-colors"
          title={t.common?.reset || 'Reset'}
        >
          ×
        </button>
      )}
    </div>
  );
}
