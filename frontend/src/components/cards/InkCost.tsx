import inkCostIcon from '@/assets/icons/inkcost.svg';
import inkwellIcon from '@/assets/icons/inkwell.svg';

interface InkCostProps {
  cost: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  inkwell?: boolean;
}

const SIZE_MAP = {
  sm: { container: 'w-8 h-8', text: 'text-sm' },
  md: { container: 'w-10 h-10', text: 'text-base' },
  lg: { container: 'w-12 h-12', text: 'text-lg' },
};

export function InkCost({ cost, size = 'md', className = '', inkwell = false }: InkCostProps) {
  const sizeConfig = SIZE_MAP[size];
  const icon = inkwell ? inkwellIcon : inkCostIcon;

  // Reduce text size for inkwell icon
  const textSize = inkwell
    ? (size === 'sm' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-base')
    : sizeConfig.text;

  // No vertical offset for inkwell icon
  const textStyle = inkwell ? {} : { top: '-1px' };

  return (
    <div
      className={`relative inline-flex items-center justify-center ${sizeConfig.container} ${className}`}
      style={{
        backgroundImage: `url(${icon})`,
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
      }}
    >
      <span className={`font-bold text-white ${textSize} relative z-10`} style={textStyle}>
        {cost}
      </span>
    </div>
  );
}
