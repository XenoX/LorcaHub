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
  /** compact: smaller inline layout used in the hero */
  variant?: 'default' | 'compact';
}

export function AnimatedCounter({
  end,
  label,
  icon: Icon,
  duration = 2000,
  prefix = '',
  suffix = '',
  variant = 'default',
}: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.3, triggerOnce: true });
  const countRef = useRef(0);

  // Animate towards `end` once visible, and again whenever `end` changes
  // (stats are often still loading when the counter first appears).
  useEffect(() => {
    if (!isVisible || countRef.current === end) return;

    const from = countRef.current;
    const startTime = Date.now();
    let frame = 0;

    const step = () => {
      const progress = Math.min((Date.now() - startTime) / duration, 1);
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const value = progress < 1 ? Math.floor(from + (end - from) * easeOutQuart) : end;
      countRef.current = value;
      setCount(value);
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isVisible, end, duration]);

  // Format number with thousand separators
  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US');
  };

  if (variant === 'compact') {
    return (
      <div ref={ref} className="flex flex-col">
        <span className="text-2xl font-bold text-white md:text-3xl tabular-nums">
          {prefix}{formatNumber(count)}{suffix}
        </span>
        <span className="text-xs uppercase tracking-wider text-gray-500 md:text-sm">{label}</span>
      </div>
    );
  }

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
