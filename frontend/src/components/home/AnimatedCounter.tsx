import { useState, useEffect, useRef } from 'react';
import { useScrollAnimation } from '../../hooks/useScrollAnimation';
import { LucideIcon } from 'lucide-react';

interface AnimatedCounterProps {
  end: number;
  label: string;
  icon?: LucideIcon;
  duration?: number;
  prefix?: string;
  suffix?: string;
}

export function AnimatedCounter({
  end,
  label,
  icon: Icon,
  duration = 2000,
  prefix = '',
  suffix = '',
}: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.3, triggerOnce: true });
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isVisible || hasAnimated.current) return;
    hasAnimated.current = true;

    const startTime = Date.now();
    const step = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);

      setCount(Math.floor(easeOutQuart * end));

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(step);
  }, [isVisible, end, duration]);

  // Format number with thousand separators
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US');
  };

  return (
    <div
      ref={ref}
      className="flex flex-col items-center p-6 text-center"
    >
      {/* Icon */}
      {Icon && (
        <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-amber-500/10 border border-amber-500/20">
          <Icon className="w-5 h-5 text-amber-400" />
        </div>
      )}

      {/* Counter - min-width prevents CLS when numbers change */}
      <div className="text-4xl md:text-5xl font-bold mb-2 text-amber-400 min-w-[80px] md:min-w-[100px]">
        {prefix}{formatNumber(count)}{suffix}
      </div>

      {/* Label */}
      <div className="text-gray-400 text-sm md:text-base uppercase tracking-wider">
        {label}
      </div>
    </div>
  );
}

interface StatsGridProps {
  stats: Array<{
    end: number;
    label: string;
    icon?: LucideIcon;
    prefix?: string;
    suffix?: string;
  }>;
  className?: string;
}

export function StatsGrid({ stats, className = '' }: StatsGridProps) {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 ${className}`}>
      {stats.map((stat, index) => (
        <AnimatedCounter
          key={index}
          {...stat}
        />
      ))}
    </div>
  );
}
