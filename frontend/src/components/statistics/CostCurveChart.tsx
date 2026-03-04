import { useMemo, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { ColorCardStats } from '@/services/statisticsService';

interface CostCurveChartProps {
  data: ColorCardStats[];
}

const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'] as const;

const COLOR_HEX: Record<string, string> = {
  Amber: '#f59e0b',
  Amethyst: '#8b5cf6',
  Emerald: '#10b981',
  Ruby: '#ef4444',
  Sapphire: '#3b82f6',
  Steel: '#6b7280',
};

export function CostCurveChart({ data }: CostCurveChartProps) {
  const { t } = useLanguage();
  const [highlightedBar, setHighlightedBar] = useState<string | null>(null);

  // Transform data into Recharts format: [{ cost: "0", Amber: 2.1, Amethyst: 1.5, ... }, ...]
  const chartData = useMemo(() => {
    // Collect all possible costs (0 through 10)
    const costs = Array.from({ length: 11 }, (_, i) => i);

    return costs.map((cost) => {
      const point: Record<string, string | number> = {
        cost: cost === 10 ? (t.statistics.costGrouped as string) : String(cost),
      };

      for (const colorStats of data) {
        const distribution = colorStats.costDistribution || [];
        const entry = distribution.find((d) => d.cost === cost);
        point[colorStats.color] = entry ? entry.percentage : 0;
      }

      return point;
    });
  }, [data, t.statistics.costGrouped]);

  if (!data || data.length === 0 || data.every((d) => !d.costDistribution?.length)) {
    return (
      <div className="bg-gray-800/30 rounded-xl p-4 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.costCurve}
        </h3>
        <p className="text-center py-8 text-gray-500">
          {t.statistics.matchupNoData}
        </p>
      </div>
    );
  }

  // Handle legend click to highlight a bar group
  const handleLegendClick = (legendData: any) => {
    const clickedKey = legendData.dataKey;
    setHighlightedBar((prev) => (prev === clickedKey ? null : clickedKey));
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const sortedPayload = [...payload].sort((a: any, b: any) => b.value - a.value);
      return (
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">
            {t.statistics.costLabel} {label}
          </p>
          {sortedPayload.map((entry: any, index: number) => (
            <p key={index} className="text-sm flex items-center gap-2" style={{ color: entry.color }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}: {entry.value}%
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gray-800/30 rounded-xl p-4 md:p-6">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.costCurve}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {t.statistics.costCurveDescription}
      </p>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="cost"
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={45}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: '10px' }}
              onClick={handleLegendClick}
              formatter={(value, entry: any) => {
                const isHighlighted = highlightedBar === null || highlightedBar === entry.dataKey;
                return (
                  <span
                    className={`text-sm cursor-pointer transition-opacity ${
                      isHighlighted ? 'text-gray-300' : 'text-gray-500 opacity-50'
                    }`}
                  >
                    {value}
                  </span>
                );
              }}
            />
            {COLOR_ORDER.map((color) => {
              const isHighlighted = highlightedBar === null || highlightedBar === color;
              return (
                <Bar
                  key={color}
                  dataKey={color}
                  name={t.statistics[color as keyof typeof t.statistics] || color}
                  fill={COLOR_HEX[color]}
                  fillOpacity={isHighlighted ? (highlightedBar === color ? 1 : 0.8) : 0.15}
                  radius={[2, 2, 0, 0]}
                />
              );
            })}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
