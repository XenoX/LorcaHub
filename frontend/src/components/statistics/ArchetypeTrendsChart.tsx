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
import type { ArchetypeTrendStats } from '@/services/statisticsService';

interface ArchetypeTrendsChartProps {
  data: ArchetypeTrendStats[];
}

// Color palette for archetypes
const ARCHETYPE_COLORS: Record<string, string> = {
  Aggro: '#ef4444',      // red
  Control: '#3b82f6',    // blue
  Midrange: '#10b981',   // green
  Combo: '#f59e0b',      // amber
  Tempo: '#8b5cf6',      // purple
  Ramp: '#14b8a6',       // teal
  Mill: '#6366f1',       // indigo
  Discard: '#ec4899',    // pink
  Bounce: '#06b6d4',     // cyan
  Evasive: '#84cc16',    // lime
  Fun: '#a855f7',        // violet
  Competitive: '#9ca3af', // gray
};

// Default color for unknown archetypes
const DEFAULT_COLOR = '#6b7280';

export function ArchetypeTrendsChart({ data }: ArchetypeTrendsChartProps) {
  const { t, language } = useLanguage();
  const [highlightedLine, setHighlightedLine] = useState<string | null>(null);

  // Determine period type from data
  const periodType = data.length > 0 ? data[0].periodType : 'week';

  // Get all unique archetypes across all periods and their total counts
  const { archetypeList, chartData } = useMemo(() => {
    const archetypeTotals: Record<string, number> = {};

    // Sum up all archetype counts
    for (const period of data) {
      for (const [archetype, count] of Object.entries(period.archetypes)) {
        archetypeTotals[archetype] = (archetypeTotals[archetype] || 0) + count;
      }
    }

    // Sort by total count and take top 6
    const topArchetypes = Object.entries(archetypeTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([name]) => name);

    // Format period for display
    const formatPeriod = (periodStart: string, periodType: 'week' | 'month') => {
      const date = new Date(periodStart);
      if (periodType === 'month') {
        return date.toLocaleDateString(language, { month: 'short', year: '2-digit' });
      }
      return date.toLocaleDateString(language, { day: 'numeric', month: 'short' });
    };

    // Prepare chart data with archetype percentages
    const formattedData = data.map((item) => {
      const periodData: Record<string, any> = {
        periodLabel: formatPeriod(item.periodStart, item.periodType),
        period: item.period,
      };

      // Calculate total archetypes for this period
      const totalArchetypes = Object.values(item.archetypes).reduce((sum, count) => sum + count, 0);

      // Calculate percentages for each archetype
      for (const archetype of topArchetypes) {
        const count = item.archetypes[archetype] || 0;
        periodData[archetype] = totalArchetypes > 0
          ? Math.round((count / totalArchetypes) * 1000) / 10  // Round to 1 decimal
          : 0;
      }

      return periodData;
    });

    return {
      archetypeList: topArchetypes,
      chartData: formattedData,
    };
  }, [data, language]);

  if (!data || data.length === 0 || archetypeList.length === 0) {
    return (
      <div className="bg-gray-800/30 rounded-xl p-4 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.archetypeTrends}
        </h3>
        <p className="text-center py-8 text-gray-500">
          {t.statistics.noArchetypes}
        </p>
      </div>
    );
  }

  // Get dynamic description based on period type
  const description = periodType === 'month'
    ? t.statistics.archetypeTrendsDescriptionMonthly
    : t.statistics.archetypeTrendsDescription;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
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
        {t.statistics.archetypeTrends}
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
            {archetypeList.map((archetype) => {
              const isHighlighted = highlightedLine === null || highlightedLine === archetype;
              const color = ARCHETYPE_COLORS[archetype] || DEFAULT_COLOR;
              return (
                <Line
                  key={archetype}
                  type="monotone"
                  dataKey={archetype}
                  name={archetype}
                  stroke={color}
                  strokeWidth={isHighlighted ? (highlightedLine === archetype ? 4 : 2) : 1}
                  strokeOpacity={isHighlighted ? 1 : 0.2}
                  dot={{
                    fill: color,
                    strokeWidth: 0,
                    r: isHighlighted ? (highlightedLine === archetype ? 5 : 4) : 2,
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
