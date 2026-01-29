import amberIcon from '@/assets/icons/colors/amber.svg';
import amethystIcon from '@/assets/icons/colors/amethyst.svg';
import emeraldIcon from '@/assets/icons/colors/emerald.svg';
import rubyIcon from '@/assets/icons/colors/ruby.svg';
import sapphireIcon from '@/assets/icons/colors/sapphire.svg';
import steelIcon from '@/assets/icons/colors/steel.svg';
import { useLanguage } from '@/i18n/LanguageContext';

// Official color order for Lorcana
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

/**
 * Sort colors in official Lorcana order
 */
export function sortColors(colors: string[]): string[] {
  return [...colors].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));
}

interface ColorIconProps {
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}

const COLOR_ICONS = {
  Amber: amberIcon,
  Amethyst: amethystIcon,
  Emerald: emeraldIcon,
  Ruby: rubyIcon,
  Sapphire: sapphireIcon,
  Steel: steelIcon,
};

const SIZE_MAP = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

export function ColorIcon({ color, size = 'md', className = '', title: customTitle }: ColorIconProps) {
  const { t } = useLanguage();
  const icon = COLOR_ICONS[color as keyof typeof COLOR_ICONS];
  const name = t.color[color as keyof typeof t.color] || color;
  const sizeClass = SIZE_MAP[size];

  if (!icon) return null;

  return (
    <img
      src={icon}
      alt={name}
      title={customTitle ?? name}
      className={`${sizeClass} flex-shrink-0 ${className}`}
    />
  );
}

interface ColorIconsProps {
  colors: string[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ColorIcons({ colors, size = 'md', className = '' }: ColorIconsProps) {
  const sortedColors = sortColors(colors);
  return (
    <div className={`flex gap-1 flex-shrink-0 ${className}`}>
      {sortedColors.map((color) => (
        <ColorIcon key={color} color={color} size={size} />
      ))}
    </div>
  );
}
