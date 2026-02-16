import { useState, useRef, useEffect, ReactNode } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

interface FilterDropdownProps {
  label: string;
  options: FilterOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  buttonClassName?: string;
}

export function FilterDropdown({
  label,
  options,
  value,
  onChange,
  multiple = false,
  placeholder,
  buttonClassName = '',
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const hasSelection = selectedValues.length > 0 && selectedValues[0] !== '';

  const getDisplayLabel = () => {
    if (!hasSelection) {
      return placeholder || label;
    }
    if (multiple) {
      if (selectedValues.length === 1) {
        const option = options.find(o => o.value === selectedValues[0]);
        return option?.label || selectedValues[0];
      }
      return `${selectedValues.length} ${label.toLowerCase()}`;
    }
    const option = options.find(o => o.value === selectedValues[0]);
    return option?.label || selectedValues[0];
  };

  const handleOptionClick = (optionValue: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter(v => v !== optionValue)
        : [...selectedValues, optionValue];
      onChange(newValues);
    } else {
      onChange(optionValue);
      setIsOpen(false);
    }
  };

  const isSelected = (optionValue: string) => selectedValues.includes(optionValue);

  return (
    <div ref={dropdownRef} className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all
          ${hasSelection
            ? 'bg-gray-800 border border-purple-500/50 text-white'
            : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
          }
          ${buttonClassName}
        `}
      >
        <span>{getDisplayLabel()}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="absolute z-50 mt-1 min-w-[180px] max-h-64 overflow-y-auto bg-gray-800 border border-gray-700 rounded-lg shadow-xl">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleOptionClick(option.value)}
              className={`
                w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors
                ${isSelected(option.value)
                  ? 'bg-purple-600/20 text-white'
                  : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }
              `}
            >
              {multiple && (
                <div className={`
                  w-4 h-4 rounded border flex items-center justify-center flex-shrink-0
                  ${isSelected(option.value)
                    ? 'bg-purple-600 border-purple-600'
                    : 'border-gray-500'
                  }
                `}>
                  {isSelected(option.value) && <Check className="w-3 h-3 text-white" />}
                </div>
              )}
              {option.icon && <span className="flex-shrink-0">{option.icon}</span>}
              <span className="flex-1">{option.label}</span>
              {!multiple && isSelected(option.value) && (
                <Check className="w-4 h-4 text-purple-400" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
