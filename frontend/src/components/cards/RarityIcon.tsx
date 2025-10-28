import commonIcon from '@/assets/icons/rarity/common.webp';
import uncommonIcon from '@/assets/icons/rarity/uncommon.webp';
import rareIcon from '@/assets/icons/rarity/rare.webp';
import superRareIcon from '@/assets/icons/rarity/super_rare.webp';
import legendaryIcon from '@/assets/icons/rarity/legendary.webp';
import epicIcon from '@/assets/icons/rarity/epic.webp';
import enchantedIcon from '@/assets/icons/rarity/enchanted.png';
import iconicIcon from '@/assets/icons/rarity/iconic.png';
import specialIcon from '@/assets/icons/rarity/promo.webp';
import { useLanguage } from '@/i18n/LanguageContext';

interface RarityIconProps {
  rarity: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const RARITY_ICONS = {
  COMMON: commonIcon,
  UNCOMMON: uncommonIcon,
  RARE: rareIcon,
  SUPER_RARE: superRareIcon,
  LEGENDARY: legendaryIcon,
  EPIC: epicIcon,
  ENCHANTED: enchantedIcon,
  ICONIC: iconicIcon,
  SPECIAL: specialIcon,
};

const SIZE_MAP = {
  sm: 'w-5 h-5',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

export function RarityIcon({ rarity, size = 'md', className = '' }: RarityIconProps) {
  const { t } = useLanguage();
  const icon = RARITY_ICONS[rarity as keyof typeof RARITY_ICONS];
  const name = t.rarity[rarity as keyof typeof t.rarity] || rarity;
  const sizeClass = SIZE_MAP[size];

  if (!icon) return null;

  return (
    <img
      src={icon}
      alt={name}
      title={name}
      className={`${sizeClass} ${className}`}
    />
  );
}
