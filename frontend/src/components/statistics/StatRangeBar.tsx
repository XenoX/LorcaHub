import { ReactNode } from 'react';

interface StatRangeBarProps {
  label: string;
  value: number;
  min: number;
  max: number;
  icon?: ReactNode;
  marker?: ReactNode;
  formatValue?: (value: number) => string;
}

export function StatRangeBar({
  label,
  value,
  min,
  max,
  icon,
  marker,
  formatValue = (v) => v.toString(),
}: StatRangeBarProps) {
  // Calculate position as percentage (0-100)
  const range = max - min;
  const position = range > 0 ? ((value - min) / range) * 100 : 50;

  // Clamp position between 0 and 100
  const clampedPosition = Math.max(0, Math.min(100, position));

  return (
    <div>
      {/* Label and value row */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          {icon && <span className="w-5 h-5 flex items-center justify-center">{icon}</span>}
          <span className="text-sm text-gray-300">{label}</span>
        </div>
        <span className="text-base font-semibold text-white">{formatValue(value)}</span>
      </div>

      {/* Bar container */}
      <div className="relative h-5">
        {/* Background track with gradient from red (min) to green (max) */}
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 rounded-full"
          style={{
            background: 'linear-gradient(to right, #ef4444 0%, #eab308 50%, #22c55e 100%)',
            opacity: 0.3,
          }}
        />

        {/* Marker */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300 ease-out cursor-default"
          style={{ left: `${clampedPosition}%` }}
        >
          {marker ? (
            <div className="w-5 h-5 flex items-center justify-center drop-shadow-lg">
              {marker}
            </div>
          ) : (
            <div className="w-3 h-3 rounded-full bg-amber-500 shadow-lg ring-2 ring-white/20" />
          )}
        </div>
      </div>

      {/* Min/Max labels with colors */}
      <div className="flex justify-between text-xs">
        <span className="text-red-400">{formatValue(min)}</span>
        <span className="text-green-400">{formatValue(max)}</span>
      </div>
    </div>
  );
}
