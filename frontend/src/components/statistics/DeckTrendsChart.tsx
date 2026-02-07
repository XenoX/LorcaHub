import { useMemo, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { DeckTrendStats } from '@/services/statisticsService';

interface DeckTrendsChartProps {
  data: DeckTrendStats[];
}

// Color mapping for each Lorcana color (in Ravensburger order)
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'] as const;

const COLOR_CONFIG: Record<string, { stroke: string; name: string }> = {
  Amber: { stroke: '#f59e0b', name: 'Amber' },
  Amethyst: { stroke: '#8b5cf6', name: 'Amethyst' },
  Emerald: { stroke: '#10b981', name: 'Emerald' },
  Ruby: { stroke: '#ef4444', name: 'Ruby' },
  Sapphire: { stroke: '#3b82f6', name: 'Sapphire' },
  Steel: { stroke: '#6b7280', name: 'Steel' },
};

export function DeckTrendsChart({ data }: DeckTrendsChartProps) {
  const { t, language } = useLanguage();
  const [highlightedLine, setHighlightedLine] = useState<string | null>(null);

  // Determine period type from data
  const periodType = data.length > 0 ? data[0].periodType : 'week';

  // Prepare chart data with formatted labels and percentages
  const chartData = useMemo(() => {
    return data.map((item) => {
      const date = new Date(item.periodStart);
      let periodLabel: string;

      if (item.periodType === 'month') {
        periodLabel = date.toLocaleDateString(language, { month: 'short', year: '2-digit' });
      } else {
        periodLabel = date.toLocaleDateString(language, { day: 'numeric', month: 'short' });
      }

      // Calculate total color occurrences for this period
      const totalColors = COLOR_ORDER.reduce((sum, color) => sum + (item[color] || 0), 0);

      // Calculate percentages for each color
      const percentages: Record<string, number> = {};
      for (const color of COLOR_ORDER) {
        percentages[color] = totalColors > 0
          ? Math.round((item[color] / totalColors) * 1000) / 10  // Round to 1 decimal
          : 0;
      }

      return {
        ...item,
        ...percentages,
        periodLabel,
      };
    });
  }, [data, language]);

  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-800/30 rounded-xl p-4 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.deckTrends}
        </h3>
        <p className="text-center py-8 text-gray-500">
          {t.statistics.noTrendData}
        </p>
      </div>
    );
  }

  // Get dynamic description based on period type
  const description = periodType === 'month'
    ? t.statistics.deckTrendsDescriptionMonthly
    : t.statistics.deckTrendsDescription;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      // Sort payload by value descending
      const sortedPayload = [...payload].sort((a: any, b: any) => b.value - a.value);
      return (
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">{label}</p>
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

  // Handle legend click to highlight a line
  const handleLegendClick = (data: any) => {
    const clickedKey = data.dataKey;
    setHighlightedLine((prev) => (prev === clickedKey ? null : clickedKey));
  };

  // Calculate tick interval for monthly view to avoid overcrowding
  const tickInterval = periodType === 'month' && chartData.length > 12 ? Math.floor(chartData.length / 12) : 0;

  return (
    <div className="bg-gray-800/30 rounded-xl p-4 md:p-6">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.deckTrends}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {description}
      </p>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="periodLabel"
              stroke="#6b7280"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              interval={tickInterval}
              angle={-45}
              textAnchor="end"
              height={50}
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
              wrapperStyle={{ paddingTop: '20px' }}
              onClick={handleLegendClick}
              formatter={(value, entry: any) => {
                const isHighlighted = highlightedLine === null || highlightedLine === entry.dataKey;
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
              const config = COLOR_CONFIG[color];
              const isHighlighted = highlightedLine === null || highlightedLine === color;
              return (
                <Line
                  key={color}
                  type="monotone"
                  dataKey={color}
                  name={t.statistics[color as keyof typeof t.statistics] || config.name}
                  stroke={config.stroke}
                  strokeWidth={isHighlighted ? (highlightedLine === color ? 4 : 2) : 1}
                  strokeOpacity={isHighlighted ? 1 : 0.2}
                  dot={{
                    fill: config.stroke,
                    strokeWidth: 0,
                    r: isHighlighted ? (highlightedLine === color ? 5 : 4) : 2,
                    fillOpacity: isHighlighted ? 1 : 0.2,
                  }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
