import { useLanguage } from '@/i18n/LanguageContext';
import { HelpCircle } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

interface ReprintModeFilterProps {
  value: boolean;
  onChange: (value: boolean) => void;
  className?: string;
  // Optional sub-option: also count promos, enchanted, epic, iconic... as the same card
  includeAlternateVersions?: boolean;
  onIncludeAlternateVersionsChange?: (value: boolean) => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor;
      const isMobileDevice = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
        userAgent.toLowerCase()
      );
      setIsMobile(isMobileDevice);
    };
    checkMobile();
  }, []);

  return isMobile;
}

export function ReprintModeFilter({ value, onChange, className = '', includeAlternateVersions = false, onIncludeAlternateVersionsChange }: ReprintModeFilterProps) {
  const { t } = useLanguage();
  const [showTooltip, setShowTooltip] = useState(false);
  const isMobile = useIsMobile();
  const tooltipRef = useRef<HTMLDivElement>(null);

  const tooltipText = t.collection?.considerReprintsHint || 'Count cards owned in other chapters with the same name';

  useEffect(() => {
    if (!isMobile || !showTooltip) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(e.target as Node)) {
        setShowTooltip(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobile, showTooltip]);

  const handleIconClick = (e: React.MouseEvent) => {
    if (isMobile) {
      e.preventDefault();
      e.stopPropagation();
      setShowTooltip(!showTooltip);
    }
  };

  const reprintToggle = (
    <div
      ref={tooltipRef}
      className={`relative flex items-center gap-2 ${onIncludeAlternateVersionsChange ? '' : className}`}
      onMouseEnter={() => !isMobile && setShowTooltip(true)}
      onMouseLeave={() => !isMobile && setShowTooltip(false)}
    >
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
      <button
        type="button"
        onClick={handleIconClick}
        className="p-1 -m-1 cursor-help"
        aria-label="Help"
      >
        <HelpCircle className="w-4 h-4 text-gray-500" />
      </button>
      {showTooltip && (
        <div className="absolute left-0 top-full mt-1 z-50 px-3 py-2 text-sm text-white bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-w-xs">
          {tooltipText}
        </div>
      )}
    </div>
  );

  if (!onIncludeAlternateVersionsChange) return reprintToggle;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {reprintToggle}
      {value && (
        <label
          className="flex items-center gap-2 cursor-pointer pl-6"
          title={t.collection?.includeAlternateVersionsHint || 'Also count promo, enchanted, epic and iconic versions as copies of the same card'}
        >
          <input
            type="checkbox"
            checked={includeAlternateVersions}
            onChange={(e) => onIncludeAlternateVersionsChange(e.target.checked)}
            className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800"
          />
          <span className="text-sm text-gray-300">
            {t.collection?.includeAlternateVersions || 'Include promos & special versions'}
          </span>
        </label>
      )}
    </div>
  );
}
