import { useLanguage } from '@/i18n/LanguageContext';
import { HelpCircle } from 'lucide-react';

interface ReprintModeFilterProps {
  value: boolean;
  onChange: (value: boolean) => void;
  className?: string;
}

export function ReprintModeFilter({ value, onChange, className = '' }: ReprintModeFilterProps) {
  const { t } = useLanguage();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800"
        />
        <span className="text-sm text-gray-300">
          {t.collection?.considerReprints || 'Consider reprints'}
        </span>
      </label>
      <span title={t.collection?.considerReprintsHint || 'Count cards owned in other chapters with the same name'}>
        <HelpCircle className="w-4 h-4 text-gray-500 cursor-help" />
      </span>
    </div>
  );
}
