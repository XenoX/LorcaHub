interface CollectionProgressBarProps {
  owned: number;
  total: number;
  label: string;
  color?: 'blue' | 'purple' | 'amber';
}

export function CollectionProgressBar({
  owned,
  total,
  label,
  color = 'blue',
}: CollectionProgressBarProps) {
  const percentage = total > 0 ? (owned / total) * 100 : 0;
  const isComplete = owned === total && total > 0;

  const colorClasses = {
    blue: {
      bg: 'bg-blue-600',
      text: 'text-blue-400',
      ring: 'ring-blue-500',
    },
    purple: {
      bg: 'bg-purple-600',
      text: 'text-purple-400',
      ring: 'ring-purple-500',
    },
    amber: {
      bg: 'bg-amber-600',
      text: 'text-amber-400',
      ring: 'ring-amber-500',
    },
  };

  const colors = colorClasses[color];

  return (
    <div className="space-y-0.5">
      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-300 font-medium">{label}</span>
        <span
          className={`font-semibold ${
            isComplete ? 'text-green-400' : colors.text
          }`}
        >
          {owned}/{total} ({Math.round(percentage)}%)
        </span>
      </div>
      <div className="relative w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${
            isComplete ? 'bg-green-600' : colors.bg
          } transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
        {isComplete && (
          <div className="absolute inset-0 flex items-center justify-center">
            <svg
              className="w-3 h-3 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
