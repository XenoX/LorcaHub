import { useMemo, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcon, ColorIcons, sortColors } from '@/components/cards/ColorIcon';
import { ParticipantRole, ParticipantStatus } from '@/types/tournament.types';
import type { Tournament } from '@/types/tournament.types';
import { Users, Palette } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import amberIcon from '@/assets/icons/colors/amber.svg';
import amethystIcon from '@/assets/icons/colors/amethyst.svg';
import emeraldIcon from '@/assets/icons/colors/emerald.svg';
import rubyIcon from '@/assets/icons/colors/ruby.svg';
import sapphireIcon from '@/assets/icons/colors/sapphire.svg';
import steelIcon from '@/assets/icons/colors/steel.svg';

const COLOR_ICON_SRC: Record<string, string> = {
  Amber: amberIcon,
  Amethyst: amethystIcon,
  Emerald: emeraldIcon,
  Ruby: rubyIcon,
  Sapphire: sapphireIcon,
  Steel: steelIcon,
};

const COLOR_HEX: Record<string, string> = {
  Amber: '#f59e0b',
  Amethyst: '#8b5cf6',
  Emerald: '#10b981',
  Ruby: '#ef4444',
  Sapphire: '#3b82f6',
  Steel: '#6b7280',
};

const ALL_COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

interface TournamentStatsViewProps {
  tournament: Tournament;
}

export function TournamentStatsView({ tournament }: TournamentStatsViewProps) {
  const { t } = useLanguage();

  const stats = useMemo(() => {
    const participants = tournament.participants || [];
    const approvedPlayers = participants.filter(
      (p) => p.status === ParticipantStatus.APPROVED && p.role === ParticipantRole.PLAYER
    );

    const playersWithColors = approvedPlayers
      .map((p) => {
        const colors = p.tournamentDeck?.colors || p.colors;
        return colors && colors.length > 0 ? colors : null;
      })
      .filter((c): c is string[] => c !== null);

    // Color presence counts
    const colorPresence: Record<string, number> = {};
    for (const color of ALL_COLORS) {
      colorPresence[color] = 0;
    }
    for (const colors of playersWithColors) {
      for (const color of colors) {
        if (colorPresence[color] !== undefined) {
          colorPresence[color]++;
        }
      }
    }

    // Category counts
    let mono = 0;
    let bi = 0;
    for (const colors of playersWithColors) {
      const count = colors.length;
      if (count === 1) mono++;
      else if (count >= 2) bi++;
    }

    // Color combination counts
    const combinationMap = new Map<string, { colors: string[]; count: number }>();
    for (const colors of playersWithColors) {
      const sorted = sortColors(colors);
      const key = sorted.join('/');
      const existing = combinationMap.get(key);
      if (existing) {
        existing.count++;
      } else {
        combinationMap.set(key, { colors: sorted, count: 1 });
      }
    }
    const combinations = Array.from(combinationMap.values()).sort(
      (a, b) => b.count - a.count
    );

    return {
      totalApproved: approvedPlayers.length,
      totalWithColors: playersWithColors.length,
      mono,
      bi,
      colorPresence,
      combinations,
    };
  }, [tournament]);

  const ts = t.tournaments.detail.stats;

  const [hoveredComboIndex, setHoveredComboIndex] = useState<number | null>(null);
  const [hoveredColorIndex, setHoveredColorIndex] = useState<number | null>(null);

  if (stats.totalWithColors === 0) {
    return (
      <div className="text-center py-16">
        <Palette size={48} className="mx-auto mb-4 text-gray-600" />
        <p className="text-gray-400 text-lg">{ts.noColorData}</p>
      </div>
    );
  }

  const sortedPresenceColors = useMemo(
    () => [...ALL_COLORS].sort((a, b) => stats.colorPresence[b] - stats.colorPresence[a]),
    [stats.colorPresence]
  );
  const maxPresence = Math.max(...Object.values(stats.colorPresence));
  const maxCombination = stats.combinations.length > 0 ? stats.combinations[0].count : 0;

  return (
    <div className="p-3 mb-4 md:p-6 md:mb-6 space-y-6">
      <h2 className="text-2xl font-bold text-white">{ts.title}</h2>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 border-l-4 border-indigo-500 shadow-lg">
          <div className="flex items-center gap-2 mb-1">
            <Users size={16} className="text-indigo-400" />
            <span className="text-xs text-gray-400">{ts.totalPlayers}</span>
          </div>
          <p className="text-2xl font-bold text-white">
            {stats.totalWithColors}
            <span className="text-sm font-normal text-gray-500 ml-1">
              / {stats.totalApproved}
            </span>
          </p>
        </div>
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 border-l-4 border-amber-500 shadow-lg">
          <span className="text-xs text-gray-400">{ts.monoColor}</span>
          <p className="text-2xl font-bold text-white">{stats.mono}</p>
        </div>
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 border-l-4 border-purple-500 shadow-lg">
          <span className="text-xs text-gray-400">{ts.biColor}</span>
          <p className="text-2xl font-bold text-white">{stats.bi}</p>
        </div>
      </div>

      {/* Color presence */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border-l-4 border-amber-500 shadow-lg">
        <h3 className="text-xl font-semibold text-white mb-6">{ts.colorPresence}</h3>
        <div className="flex flex-col xl:flex-row gap-6">
          {/* Bars */}
          <div className="flex-1 space-y-3">
            {sortedPresenceColors.map((color, index) => {
              const count = stats.colorPresence[color];
              const pct = stats.totalWithColors > 0
                ? Math.round((count / stats.totalWithColors) * 100)
                : 0;
              const isHovered = hoveredColorIndex === index;
              return (
                <div
                  key={color}
                  className={`rounded-lg p-3 transition-all duration-200 cursor-pointer ${
                    isHovered
                      ? 'bg-gray-700/60 ring-1 ring-white/20 scale-[1.01]'
                      : hoveredColorIndex !== null
                        ? 'bg-gray-800/20 opacity-50'
                        : 'bg-gray-800/30'
                  }`}
                  onMouseEnter={() => setHoveredColorIndex(index)}
                  onMouseLeave={() => setHoveredColorIndex(null)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <ColorIcon color={color} size="sm" />
                      <span className="text-sm text-gray-300">
                        {t.color[color as keyof typeof t.color] || color}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-gray-400">
                        {count} {count === 1 ? ts.player : ts.players}
                      </span>
                      <span className="text-amber-400 font-medium">{pct}%</span>
                    </div>
                  </div>
                  <div className="relative h-4 bg-gray-700/50 rounded overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 rounded transition-all duration-500"
                      style={{
                        width: `${maxPresence > 0 ? (count / maxPresence) * 100 : 0}%`,
                        backgroundColor: COLOR_HEX[color] || '#6b7280',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pie chart */}
          <div className="xl:w-[600px] flex-shrink-0">
            <ResponsiveContainer width="100%" height={560}>
              <PieChart style={{ overflow: 'visible' }}>
                <Pie
                  data={sortedPresenceColors.map((color) => ({
                    name: t.color[color as keyof typeof t.color] || color,
                    value: stats.colorPresence[color],
                    color,
                  }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={220}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="rgba(31,41,55,0.8)"
                  strokeWidth={2}
                  isAnimationActive={false}
                  label={(props: any) => {
                    const { cx, cy, midAngle, innerRadius, outerRadius, color, percent, index } = props;
                    if (!midAngle && midAngle !== 0) return null;
                    const pctValue = Math.round((percent ?? 0) * 100);
                    if (pctValue === 0) return null;
                    const RADIAN = Math.PI / 180;
                    const midRadius = innerRadius + (outerRadius - innerRadius) / 2;
                    const ix = cx + midRadius * Math.cos(-midAngle * RADIAN);
                    const iy = cy + midRadius * Math.sin(-midAngle * RADIAN);
                    const sliceThickness = outerRadius - innerRadius;
                    const arcLength = 2 * Math.PI * midRadius * (percent ?? 0);
                    const iconSize = 24;
                    const hasIconSpace = arcLength > iconSize + 8 && sliceThickness > iconSize + 20;
                    const hasPctInside = arcLength > 30 && sliceThickness > 16;

                    const isActive = hoveredColorIndex === index;
                    const isDimmed = hoveredColorIndex !== null && !isActive;

                    if (hasPctInside) {
                      return (
                        <g style={{ opacity: isDimmed ? 0.3 : 1, transition: 'opacity 0.2s' }}>
                          {hasIconSpace && color && (
                            <image
                              href={COLOR_ICON_SRC[color]}
                              x={ix - iconSize / 2}
                              y={iy - iconSize / 2 - 8}
                              width={iconSize}
                              height={iconSize}
                            />
                          )}
                          <text
                            x={ix}
                            y={hasIconSpace && color ? iy + iconSize / 2 + 4 : iy}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="white"
                            fontSize={13}
                            fontWeight={600}
                            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                          >
                            {pctValue}%
                          </text>
                        </g>
                      );
                    }

                    const outerLabelRadius = outerRadius + 18;
                    const ox = cx + outerLabelRadius * Math.cos(-midAngle * RADIAN);
                    const oy = cy + outerLabelRadius * Math.sin(-midAngle * RADIAN);
                    const edgeX = cx + outerRadius * Math.cos(-midAngle * RADIAN);
                    const edgeY = cy + outerRadius * Math.sin(-midAngle * RADIAN);
                    return (
                      <g style={{ opacity: isDimmed ? 0.3 : 1, transition: 'opacity 0.2s' }}>
                        <line x1={edgeX} y1={edgeY} x2={ox} y2={oy} stroke="#9ca3af" strokeWidth={1} />
                        <text
                          x={ox}
                          y={oy}
                          textAnchor={ox > cx ? 'start' : 'end'}
                          dominantBaseline="central"
                          fill="#d1d5db"
                          fontSize={11}
                          fontWeight={500}
                        >
                          {' '}{pctValue}%
                        </text>
                      </g>
                    );
                  }}
                  labelLine={false}
                  onMouseEnter={(_, index) => setHoveredColorIndex(index)}
                  onMouseLeave={() => setHoveredColorIndex(null)}
                >
                  {sortedPresenceColors.map((color, index) => {
                    const isActive = hoveredColorIndex === index;
                    const isDimmed = hoveredColorIndex !== null && !isActive;
                    return (
                      <Cell
                        key={color}
                        fill={COLOR_HEX[color] || '#6b7280'}
                        fillOpacity={isDimmed ? 0.25 : 0.9}
                        stroke={isActive ? 'rgba(255,255,255,0.6)' : 'rgba(31,41,55,0.8)'}
                        strokeWidth={isActive ? 3 : 2}
                        style={{
                          transition: 'fill-opacity 0.2s, stroke 0.2s, stroke-width 0.2s, filter 0.2s',
                          filter: isActive ? 'brightness(1.25) drop-shadow(0 0 8px rgba(255,255,255,0.25))' : 'none',
                          cursor: 'pointer',
                        }}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#e5e7eb',
                  }}
                  formatter={(value: number | undefined) => {
                    const v = value ?? 0;
                    const pct = stats.totalWithColors > 0
                      ? Math.round((v / stats.totalWithColors) * 100)
                      : 0;
                    return [`${v} (${pct}%)`, ts.players];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Color combinations */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border-l-4 border-purple-500 shadow-lg">
        <h3 className="text-xl font-semibold text-white mb-6">{ts.colorCombinations}</h3>
        <div className="flex flex-col xl:flex-row gap-6">
          {/* Bars */}
          <div className="flex-1 space-y-3">
            {stats.combinations.map((combo, index) => {
              const pct = stats.totalWithColors > 0
                ? Math.round((combo.count / stats.totalWithColors) * 100)
                : 0;
              const label = combo.colors
                .map((c) => t.color[c as keyof typeof t.color] || c)
                .join(' / ');
              const gradientColors = combo.colors.map((c) => COLOR_HEX[c] || '#6b7280');
              const gradient =
                gradientColors.length === 1
                  ? gradientColors[0]
                  : `linear-gradient(to right, ${gradientColors.join(', ')})`;
              const isHovered = hoveredComboIndex === index;

              return (
                <div
                  key={combo.colors.join('/')}
                  className={`rounded-lg p-3 transition-all duration-200 cursor-pointer ${
                    isHovered
                      ? 'bg-gray-700/60 ring-1 ring-white/20 scale-[1.01]'
                      : hoveredComboIndex !== null
                        ? 'bg-gray-800/20 opacity-50'
                        : 'bg-gray-800/30'
                  }`}
                  onMouseEnter={() => setHoveredComboIndex(index)}
                  onMouseLeave={() => setHoveredComboIndex(null)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <ColorIcons colors={combo.colors} size="sm" />
                      <span className="text-sm text-gray-300">{label}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-gray-400">
                        {combo.count} {combo.count === 1 ? ts.player : ts.players}
                      </span>
                      <span className="text-purple-400 font-medium">{pct}%</span>
                    </div>
                  </div>
                  <div className="relative h-4 bg-gray-700/50 rounded overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 rounded transition-all duration-500"
                      style={{
                        width: `${maxCombination > 0 ? (combo.count / maxCombination) * 100 : 0}%`,
                        background: gradient,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pie chart */}
          <div className="xl:w-[600px] flex-shrink-0">
            <ResponsiveContainer width="100%" height={560}>
              <PieChart style={{ overflow: 'visible' }}>
                <defs>
                  {stats.combinations.map((combo, index) => {
                    const hexColors = combo.colors.map((c) => COLOR_HEX[c] || '#6b7280');
                    return (
                      <linearGradient key={index} id={`combo-gradient-${index}`} x1="0" y1="0" x2="1" y2="1">
                        {hexColors.length === 1 ? (
                          <>
                            <stop offset="0%" stopColor={hexColors[0]} />
                            <stop offset="100%" stopColor={hexColors[0]} stopOpacity={0.7} />
                          </>
                        ) : (
                          hexColors.map((hex, i) => (
                            <stop key={i} offset={`${(i / (hexColors.length - 1)) * 100}%`} stopColor={hex} />
                          ))
                        )}
                      </linearGradient>
                    );
                  })}
                </defs>
                <Pie
                  data={stats.combinations.map((combo) => {
                    const label = combo.colors
                      .map((c) => t.color[c as keyof typeof t.color] || c)
                      .join(' / ');
                    return {
                      name: label,
                      value: combo.count,
                      colors: combo.colors,
                    };
                  })}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={220}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="rgba(31,41,55,0.8)"
                  strokeWidth={2}
                  isAnimationActive={false}
                  label={(props: any) => {
                    const { cx, cy, midAngle, innerRadius, outerRadius, colors, percent, index } = props;
                    if (!midAngle && midAngle !== 0) return null;
                    const pctValue = Math.round((percent ?? 0) * 100);
                    if (pctValue === 0) return null;
                    const RADIAN = Math.PI / 180;
                    const midRadius = innerRadius + (outerRadius - innerRadius) / 2;
                    const ix = cx + midRadius * Math.cos(-midAngle * RADIAN);
                    const iy = cy + midRadius * Math.sin(-midAngle * RADIAN);
                    const sliceThickness = outerRadius - innerRadius;
                    const arcLength = 2 * Math.PI * midRadius * (percent ?? 0);
                    const iconSize = 22;
                    const totalIconWidth = (colors?.length ?? 0) * iconSize + ((colors?.length ?? 1) - 1) * 2;
                    const hasIconSpace = arcLength > totalIconWidth + 8 && sliceThickness > iconSize + 20;
                    const hasPctInside = arcLength > 30 && sliceThickness > 16;

                    const isActive = hoveredComboIndex === index;
                    const isDimmed = hoveredComboIndex !== null && !isActive;

                    // Inside label
                    if (hasPctInside) {
                      const startX = ix - totalIconWidth / 2;
                      return (
                        <g style={{ opacity: isDimmed ? 0.3 : 1, transition: 'opacity 0.2s' }}>
                          {hasIconSpace && colors && colors.map((color: string, i: number) => (
                            <image
                              key={i}
                              href={COLOR_ICON_SRC[color]}
                              x={startX + i * (iconSize + 2)}
                              y={iy - iconSize / 2 - 8}
                              width={iconSize}
                              height={iconSize}
                            />
                          ))}
                          <text
                            x={ix}
                            y={hasIconSpace && colors ? iy + iconSize / 2 + 4 : iy}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="white"
                            fontSize={12}
                            fontWeight={600}
                            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                          >
                            {pctValue}%
                          </text>
                        </g>
                      );
                    }

                    // Outside label for small sections
                    const outerLabelRadius = outerRadius + 18;
                    const ox = cx + outerLabelRadius * Math.cos(-midAngle * RADIAN);
                    const oy = cy + outerLabelRadius * Math.sin(-midAngle * RADIAN);
                    const edgeX = cx + outerRadius * Math.cos(-midAngle * RADIAN);
                    const edgeY = cy + outerRadius * Math.sin(-midAngle * RADIAN);
                    return (
                      <g style={{ opacity: isDimmed ? 0.3 : 1, transition: 'opacity 0.2s' }}>
                        <line x1={edgeX} y1={edgeY} x2={ox} y2={oy} stroke="#9ca3af" strokeWidth={1} />
                        <text
                          x={ox}
                          y={oy}
                          textAnchor={ox > cx ? 'start' : 'end'}
                          dominantBaseline="central"
                          fill="#d1d5db"
                          fontSize={11}
                          fontWeight={500}
                        >
                          {' '}{pctValue}%
                        </text>
                      </g>
                    );
                  }}
                  labelLine={false}
                  onMouseEnter={(_, index) => setHoveredComboIndex(index)}
                  onMouseLeave={() => setHoveredComboIndex(null)}
                >
                  {stats.combinations.map((_combo, index) => {
                    const isActive = hoveredComboIndex === index;
                    const isDimmed = hoveredComboIndex !== null && !isActive;
                    return (
                      <Cell
                        key={index}
                        fill={`url(#combo-gradient-${index})`}
                        fillOpacity={isDimmed ? 0.25 : 0.9}
                        stroke={isActive ? 'rgba(255,255,255,0.6)' : 'rgba(31,41,55,0.8)'}
                        strokeWidth={isActive ? 3 : 2}
                        style={{
                          transition: 'fill-opacity 0.2s, stroke 0.2s, stroke-width 0.2s, filter 0.2s',
                          filter: isActive ? 'brightness(1.25) drop-shadow(0 0 8px rgba(255,255,255,0.25))' : 'none',
                          cursor: 'pointer',
                        }}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#e5e7eb',
                  }}
                  formatter={(value: number | undefined) => {
                    const v = value ?? 0;
                    const pct = stats.totalWithColors > 0
                      ? Math.round((v / stats.totalWithColors) * 100)
                      : 0;
                    return [`${v} (${pct}%)`, ts.players];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
