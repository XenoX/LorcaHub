import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplet, ExternalLink, Layers, BarChart3, ListChecks } from 'lucide-react';
import type { DeckWithCards } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { compareDeckCards, calculateDeckStats, getManaCurveData } from '../../utils/deckComparison';
import type { CardComparison, DeckStats } from '../../utils/deckComparison';
import { ColorIcon, sortColors } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';
import { CardDetailsModal } from '../cards/CardDetailsModal';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../../utils/cardThumbnail';

interface DeckCompareViewProps {
  deck1: DeckWithCards;
  deck2: DeckWithCards;
}

type Side = 'a' | 'b';
type Tab = 'cards' | 'stats';
type CardFilter = 'all' | 'onlyA' | 'onlyB' | 'common' | 'quantity';

/**
 * Identity of each deck. Purple / pink pass the palette validator on the gray-800 surface
 * (CVD ΔE 15.5); the A / B letter keeps identity from relying on color alone.
 */
const SIDE_STYLE: Record<Side, { letter: string; bar: string; text: string; border: string; soft: string; badge: string }> = {
  a: {
    letter: 'A',
    bar: 'bg-purple-500',
    text: 'text-purple-300',
    border: 'border-purple-500/60',
    soft: 'bg-purple-500/15',
    badge: 'bg-purple-500 text-white',
  },
  b: {
    letter: 'B',
    bar: 'bg-pink-500',
    text: 'text-pink-300',
    border: 'border-pink-500/60',
    soft: 'bg-pink-500/15',
    badge: 'bg-pink-500 text-white',
  },
};

const fill = (template: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)), template);

type CompareCard = CardComparison['card'];

function cardImage(card: CompareCard): string {
  return getCardThumbnailUrl(card.translations?.[0]?.imageUrl || card.imageUrl || '');
}

/** Card shown behind a deck header: the most played main-deck card, highest cost first on ties. */
function signatureCard(deck: DeckWithCards): CompareCard | null {
  const main = deck.deckCards.filter((dc) => !dc.isSideboard && dc.card);
  if (main.length === 0) return null;
  const best = [...main].sort((x, y) => y.quantity - x.quantity || y.card.cost - x.card.cost)[0];
  return best.card;
}

function SideBadge({ side, size = 'sm' }: { side: Side; size?: 'sm' | 'md' }) {
  const style = SIDE_STYLE[side];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-bold shrink-0 ${style.badge} ${
        size === 'md' ? 'w-7 h-7 text-sm' : 'w-5 h-5 text-[11px]'
      }`}
      aria-hidden
    >
      {style.letter}
    </span>
  );
}

function DeckPanel({ deck, side, stats }: { deck: DeckWithCards; side: Side; stats: DeckStats }) {
  const { t } = useLanguage();
  const style = SIDE_STYLE[side];
  const art = signatureCard(deck);
  const isList = deck.kind === 'LIST';

  return (
    <div className={`relative isolate overflow-hidden rounded-xl bg-gray-800 border-2 ${style.border} p-5`}>
      {art && (
        <img
          src={cardImage(art)}
          alt=""
          aria-hidden
          loading="lazy"
          onError={fallbackToOriginalImage}
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-2/3 object-cover opacity-20 select-none"
          style={{
            objectPosition: '50% 22%',
            maskImage: 'linear-gradient(to left, black 30%, transparent)',
            WebkitMaskImage: 'linear-gradient(to left, black 30%, transparent)',
          }}
        />
      )}
      <div className="flex items-start gap-3">
        <SideBadge side={side} size="md" />
        <div className="min-w-0 flex-1">
          <Link
            to={`/decks/${deck.id}`}
            className="group inline-flex items-center gap-2 text-xl md:text-2xl font-bold text-white hover:text-gray-200 transition max-w-full"
          >
            <span className="truncate">{deck.name}</span>
            <ExternalLink className="w-4 h-4 shrink-0 text-gray-500 group-hover:text-gray-300" />
          </Link>
          {deck.user && (
            <div className="text-sm text-gray-400 truncate">@{deck.user.username || deck.user.discordUsername}</div>
          )}
          <div className="flex flex-wrap items-center gap-3 mt-3">
            {deck.colors.length > 0 && (
              <div className="flex gap-1.5">
                {sortColors(deck.colors).map((color) => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 text-gray-300 text-sm">
              <CardStackIcon className="w-4 h-4" />
              <span className="font-semibold">{stats.totalCards}</span>
            </div>
            {isList && (
              <span className="inline-flex items-center gap-1 px-2 h-6 rounded-full border text-[11px] font-bold uppercase bg-teal-500/20 text-teal-300 border-teal-500/40">
                <ListChecks className="w-3.5 h-3.5" />
                {t.decks.lists.badge}
              </span>
            )}
            {deck.archetypes.map((archetype) => (
              <span
                key={archetype}
                className="px-2 py-0.5 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
              >
                {archetype}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Tinted column of one deck, running the full height of a cost group so A / B read as columns. */
const SIDE_COLUMN: Record<Side, string> = {
  a: 'bg-purple-500/10 border-r border-purple-500/30',
  b: 'bg-pink-500/10 border-l border-pink-500/30',
};

/** Quantity of one deck in a card row: side-colored number, stronger when this deck plays more copies. */
function QuantityCell({ side, quantity, emphasize }: { side: Side; quantity: number | null; emphasize: boolean }) {
  const style = SIDE_STYLE[side];
  return (
    <span className={`flex items-center justify-center self-stretch ${SIDE_COLUMN[side]}`}>
      {quantity ? (
        <span
          className={`w-8 h-8 inline-flex items-center justify-center rounded-md font-bold tabular-nums ${
            emphasize ? `${style.badge}` : style.text
          }`}
        >
          {quantity}
        </span>
      ) : (
        <span className="text-gray-600">—</span>
      )}
    </span>
  );
}

export function DeckCompareView({ deck1, deck2 }: DeckCompareViewProps) {
  const { t } = useLanguage();
  const c = t.decks.compare;
  const [tab, setTab] = useState<Tab>('cards');
  const [filter, setFilter] = useState<CardFilter>('all');
  const [showAllSubtypes, setShowAllSubtypes] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CompareCard | null>(null);

  const comparison = useMemo(() => {
    const raw = compareDeckCards(deck1, deck2);
    return {
      onlyA: raw.onlyInDeck1.filter((x) => x.card),
      onlyB: raw.onlyInDeck2.filter((x) => x.card),
      common: raw.common.filter((x) => x.card),
      quantity: raw.quantityDiffs.filter((x) => x.card),
    };
  }, [deck1, deck2]);

  const stats1 = useMemo(() => calculateDeckStats(deck1), [deck1]);
  const stats2 = useMemo(() => calculateDeckStats(deck2), [deck2]);

  // Copies both decks share (min of the two quantities), against the bigger deck
  const sharedCopies = comparison.common.reduce((sum, x) => sum + Math.min(x.deck1Quantity ?? 0, x.deck2Quantity ?? 0), 0);
  const similarity = Math.round((sharedCopies / Math.max(stats1.totalCards, stats2.totalCards, 1)) * 100);

  const filteredCards = useMemo(() => {
    const byFilter: Record<CardFilter, CardComparison[]> = {
      all: [...comparison.onlyA, ...comparison.common, ...comparison.onlyB],
      onlyA: comparison.onlyA,
      onlyB: comparison.onlyB,
      common: comparison.common,
      quantity: comparison.quantity,
    };
    return [...byFilter[filter]].sort(
      (x, y) =>
        x.card.cost - y.card.cost ||
        (x.card.translations[0]?.name || '').localeCompare(y.card.translations[0]?.name || '')
    );
  }, [comparison, filter]);

  // Group rows by ink cost
  const costGroups = useMemo(() => {
    const groups = new Map<number, CardComparison[]>();
    filteredCards.forEach((x) => {
      const list = groups.get(x.card.cost) ?? [];
      list.push(x);
      groups.set(x.card.cost, list);
    });
    return [...groups.entries()];
  }, [filteredCards]);

  const filters: Array<{ value: CardFilter; label: string; count: number; side?: Side }> = [
    { value: 'all', label: c.allCards, count: comparison.onlyA.length + comparison.common.length + comparison.onlyB.length },
    { value: 'onlyA', label: c.onlyInA, count: comparison.onlyA.length, side: 'a' },
    { value: 'onlyB', label: c.onlyInB, count: comparison.onlyB.length, side: 'b' },
    { value: 'common', label: c.common, count: comparison.common.length },
    { value: 'quantity', label: c.quantityDiffs, count: comparison.quantity.length },
  ];

  const overlapTotal = comparison.onlyA.length + comparison.common.length + comparison.onlyB.length || 1;

  return (
    <div className="space-y-6">
      {/* Matchup header */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-stretch">
        <DeckPanel deck={deck1} side="a" stats={stats1} />
        <div className="hidden md:flex items-center justify-center">
          <span className="w-12 h-12 rounded-full bg-gray-900 border border-gray-700 flex items-center justify-center text-sm font-black text-gray-400">
            VS
          </span>
        </div>
        <DeckPanel deck={deck2} side="b" stats={stats2} />
      </div>

      {/* Overlap summary */}
      <div className="rounded-xl bg-gray-800 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
          <div title={c.similarityHint}>
            <div className="text-sm text-gray-400">{c.similarity}</div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-white tabular-nums">{similarity}%</span>
              <span className="text-sm text-gray-400">{fill(c.sharedCopies, { shared: sharedCopies })}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-300">
            <span className="flex items-center gap-1.5">
              <SideBadge side="a" /> {c.onlyInA} <b className="text-white tabular-nums">{comparison.onlyA.length}</b>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-gray-400" aria-hidden /> {c.common}{' '}
              <b className="text-white tabular-nums">{comparison.common.length}</b>
            </span>
            <span className="flex items-center gap-1.5">
              <SideBadge side="b" /> {c.onlyInB} <b className="text-white tabular-nums">{comparison.onlyB.length}</b>
            </span>
          </div>
        </div>
        {/* Distinct cards split: only A | common | only B (2px surface gaps between segments) */}
        <div className="flex h-3 w-full gap-0.5" role="img" aria-label={`${c.onlyInA} ${comparison.onlyA.length}, ${c.common} ${comparison.common.length}, ${c.onlyInB} ${comparison.onlyB.length}`}>
          {comparison.onlyA.length > 0 && (
            <div className="bg-purple-500 rounded-l" style={{ width: `${(comparison.onlyA.length / overlapTotal) * 100}%` }} />
          )}
          {comparison.common.length > 0 && (
            <div
              className={`bg-gray-400 ${comparison.onlyA.length === 0 ? 'rounded-l' : ''} ${comparison.onlyB.length === 0 ? 'rounded-r' : ''}`}
              style={{ width: `${(comparison.common.length / overlapTotal) * 100}%` }}
            />
          )}
          {comparison.onlyB.length > 0 && (
            <div className="bg-pink-500 rounded-r" style={{ width: `${(comparison.onlyB.length / overlapTotal) * 100}%` }} />
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-gray-800 border border-gray-700 p-1">
        {([
          { value: 'cards', label: c.cardsTab, Icon: Layers },
          { value: 'stats', label: c.stats, Icon: BarChart3 },
        ] as const).map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
              tab === value ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'cards' && (
        <div className="space-y-4">
          {/* Filter chips */}
          <div className="flex flex-wrap gap-2">
            {filters.map(({ value, label, count, side }) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  filter === value
                    ? 'bg-gray-700 border-gray-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                {side && <SideBadge side={side} />}
                {label}
                <span className="text-xs tabular-nums text-gray-400">{count}</span>
              </button>
            ))}
          </div>

          {costGroups.length === 0 ? (
            <div className="text-gray-500 text-center py-12 rounded-xl bg-gray-800">{c.noCards}</div>
          ) : (
            <div className="lg:columns-2 gap-6">
              {costGroups.map(([cost, cards]) => (
                <section key={cost} className="break-inside-avoid mb-6 rounded-xl bg-gray-800 overflow-hidden">
                  {/* Group header: cost + column legend */}
                  <div className="grid grid-cols-[3.5rem_1fr_3.5rem] border-b border-gray-700/60 text-xs text-gray-400">
                    <span className={`flex justify-center py-2 ${SIDE_COLUMN.a}`} title={deck1.name}><SideBadge side="a" /></span>
                    <span className="flex items-center justify-center gap-1.5 font-semibold uppercase tracking-wide">
                      <Droplet className="w-3.5 h-3.5 text-blue-400 fill-blue-400" />
                      {fill(c.costGroup, { cost })}
                      <span className="font-normal normal-case tracking-normal text-gray-500">· {cards.length}</span>
                    </span>
                    <span className={`flex justify-center py-2 ${SIDE_COLUMN.b}`} title={deck2.name}><SideBadge side="b" /></span>
                  </div>
                  <ul>
                    {cards.map((x) => {
                      const { card, deck1Quantity: qa, deck2Quantity: qb } = x;
                      const translation = card.translations?.[0];
                      const differs = (qa ?? 0) !== (qb ?? 0);
                      const typeLabel = card.type ? (t.cardTypes?.[card.type as keyof typeof t.cardTypes] || card.type) : '';
                      return (
                        <li key={x.cardId}>
                          <button
                            type="button"
                            onClick={() => setSelectedCard(card)}
                            className="w-full grid grid-cols-[3.5rem_1fr_3.5rem] text-left hover:bg-gray-700/50 transition-colors"
                          >
                            <QuantityCell side="a" quantity={qa} emphasize={differs && (qa ?? 0) > (qb ?? 0)} />
                            {/* The card sits between the two deck columns */}
                            <span className="flex items-center gap-3 min-w-0 px-4 py-1.5">
                            <img
                              src={cardImage(card)}
                              alt=""
                              loading="lazy"
                              onError={fallbackToOriginalImage}
                              className="w-10 h-10 rounded-md object-cover shrink-0"
                              style={{ objectPosition: '50% 20%' }}
                            />
                            <span className="flex-1 min-w-0">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate font-medium text-white">{translation?.name || card.id}</span>
                                {sortColors(card.colors ?? []).map((color) => (
                                  <ColorIcon key={color} color={color} size="sm" />
                                ))}
                              </span>
                              <span className="block truncate text-xs text-gray-400">
                                {typeLabel}
                                {translation?.version ? ` · ${translation.version}` : ''}
                              </span>
                            </span>
                            </span>
                            <QuantityCell side="b" quantity={qb} emphasize={differs && (qb ?? 0) > (qa ?? 0)} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'stats' && (
        <StatsPanel
          deck1={deck1}
          deck2={deck2}
          stats1={stats1}
          stats2={stats2}
          showAllSubtypes={showAllSubtypes}
          onToggleSubtypes={() => setShowAllSubtypes((v) => !v)}
        />
      )}

      {selectedCard && <CardDetailsModal card={selectedCard} onClose={() => setSelectedCard(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Statistics                                                          */
/* ------------------------------------------------------------------ */

function StatTile({ label, a, b }: { label: string; a: string; b: string }) {
  return (
    <div className="rounded-xl bg-gray-800 p-4">
      <div className="text-sm text-gray-400 mb-2">{label}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <SideBadge side="a" />
          <span className="text-2xl font-bold text-white tabular-nums">{a}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="text-2xl font-bold text-white tabular-nums">{b}</span>
          <SideBadge side="b" />
        </span>
      </div>
    </div>
  );
}

function ChartCard({ title, children, legend }: { title: string; children: React.ReactNode; legend?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-gray-800 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        {legend}
      </div>
      {children}
    </div>
  );
}

function Legend({ deck1, deck2 }: { deck1: DeckWithCards; deck2: DeckWithCards }) {
  return (
    <div className="flex flex-wrap gap-4 text-sm text-gray-300 min-w-0">
      {([['a', deck1], ['b', deck2]] as const).map(([side, deck]) => (
        <span key={side} className="flex items-center gap-2 min-w-0">
          <span className={`w-3 h-3 rounded-sm shrink-0 ${SIDE_STYLE[side].bar}`} aria-hidden />
          <SideBadge side={side} />
          <span className="truncate max-w-[14rem]">{deck.name}</span>
        </span>
      ))}
    </div>
  );
}

/** Mirrored bars: deck A grows left from the center label, deck B grows right. */
function ButterflyRows({ rows, max }: { rows: Array<{ key: string; label: string; a: number; b: number }>; max: number }) {
  return (
    <div className="space-y-1">
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid grid-cols-[1fr_8rem_1fr] md:grid-cols-[1fr_11rem_1fr] items-center gap-2 rounded px-1 py-0.5 hover:bg-gray-700/40"
          title={`${row.label} — A: ${row.a} · B: ${row.b}`}
        >
          {/* Value sits right next to its bar; bars use at most 85% of the half so the label always fits */}
          <div className="flex items-center justify-end gap-2 min-w-0">
            {row.a > 0 && (
              <>
                <span className="text-sm tabular-nums text-gray-200">{row.a}</span>
                <div className="h-4 bg-purple-500 rounded-l shrink-0" style={{ width: `${(row.a / max) * 85}%`, minWidth: 4 }} />
              </>
            )}
            {row.a === 0 && <span className="text-sm tabular-nums text-gray-600">0</span>}
          </div>
          <div className="text-center text-sm text-gray-300 truncate">{row.label}</div>
          <div className="flex items-center gap-2 min-w-0">
            {row.b > 0 && (
              <>
                <div className="h-4 bg-pink-500 rounded-r shrink-0" style={{ width: `${(row.b / max) * 85}%`, minWidth: 4 }} />
                <span className="text-sm tabular-nums text-gray-200">{row.b}</span>
              </>
            )}
            {row.b === 0 && <span className="text-sm tabular-nums text-gray-600">0</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

const SUBTYPES_PREVIEW = 10;

function StatsPanel({
  deck1,
  deck2,
  stats1,
  stats2,
  showAllSubtypes,
  onToggleSubtypes,
}: {
  deck1: DeckWithCards;
  deck2: DeckWithCards;
  stats1: DeckStats;
  stats2: DeckStats;
  showAllSubtypes: boolean;
  onToggleSubtypes: () => void;
}) {
  const { t } = useLanguage();
  const c = t.decks.compare;

  // Mana curve, trimmed to the costs present in at least one deck
  const curve = useMemo(() => {
    const curve1 = getManaCurveData(stats1);
    const curve2 = getManaCurveData(stats2);
    const points = curve1.map((p, i) => ({ cost: p.cost, a: p.count, b: curve2[i]?.count ?? 0 }));
    let start = 0;
    let end = points.length - 1;
    while (start < points.length && points[start].a === 0 && points[start].b === 0) start++;
    while (end >= 0 && points[end].a === 0 && points[end].b === 0) end--;
    return points.slice(start, end + 1);
  }, [stats1, stats2]);
  const curveMax = Math.max(1, ...curve.flatMap((p) => [p.a, p.b]));
  const curveHeight = 160;
  const gridSteps = [0.25, 0.5, 0.75, 1];

  const typeRows = useMemo(() => {
    const keys = Array.from(new Set([...Object.keys(stats1.typeDistribution), ...Object.keys(stats2.typeDistribution)]));
    return keys
      .map((key) => ({
        key,
        label: t.cardTypes?.[key as keyof typeof t.cardTypes] || key,
        a: stats1.typeDistribution[key] || 0,
        b: stats2.typeDistribution[key] || 0,
      }))
      .sort((x, y) => y.a + y.b - (x.a + x.b));
  }, [stats1, stats2, t]);

  const subtypeRows = useMemo(() => {
    const keys = Array.from(new Set([...Object.keys(stats1.subtypeDistribution), ...Object.keys(stats2.subtypeDistribution)]));
    return keys
      .map((key) => ({ key, label: key, a: stats1.subtypeDistribution[key] || 0, b: stats2.subtypeDistribution[key] || 0 }))
      .sort((x, y) => y.a + y.b - (x.a + x.b) || x.label.localeCompare(y.label));
  }, [stats1, stats2]);
  const visibleSubtypes = showAllSubtypes ? subtypeRows : subtypeRows.slice(0, SUBTYPES_PREVIEW);

  const inkPercent = (s: DeckStats) => (s.totalCards ? Math.round((s.inkableCards / s.totalCards) * 100) : 0);

  return (
    <div className="space-y-6">
      {/* Headline numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label={c.totalCards} a={String(stats1.totalCards)} b={String(stats2.totalCards)} />
        <StatTile label={c.uniqueCards} a={String(stats1.uniqueCards)} b={String(stats2.uniqueCards)} />
        <StatTile label={c.averageCost} a={stats1.averageCost.toFixed(2)} b={stats2.averageCost.toFixed(2)} />
        <StatTile label={c.inkable} a={`${inkPercent(stats1)}%`} b={`${inkPercent(stats2)}%`} />
      </div>

      {/* Mana curve: grouped bars, recessive grid */}
      <ChartCard title={c.manaCurve} legend={<Legend deck1={deck1} deck2={deck2} />}>
        <div className="overflow-x-auto">
          <div className="relative" style={{ minWidth: `${curve.length * 56}px` }}>
            {/* Grid lines */}
            <div className="absolute inset-x-0 top-6 pointer-events-none" style={{ height: curveHeight }} aria-hidden>
              {gridSteps.map((step) => (
                <div
                  key={step}
                  className="absolute inset-x-0 border-t border-gray-700/60"
                  style={{ bottom: `${step * 100}%` }}
                />
              ))}
            </div>
            <div className="relative flex items-end">
              {curve.map((p) => (
                <div
                  key={p.cost}
                  className="flex-1 flex flex-col items-center min-w-[56px] group"
                  title={`${fill(c.costGroup, { cost: p.cost })} — A: ${p.a} · B: ${p.b}`}
                >
                  <div className="flex gap-0.5 h-6 items-end text-xs tabular-nums text-gray-300">
                    <span className="w-6 text-center">{p.a || ''}</span>
                    <span className="w-6 text-center">{p.b || ''}</span>
                  </div>
                  <div className="flex items-end gap-0.5 rounded group-hover:bg-gray-700/30 px-1" style={{ height: curveHeight }}>
                    <div
                      className="w-6 bg-purple-500 rounded-t"
                      style={{ height: (p.a / curveMax) * curveHeight, minHeight: p.a ? 4 : 0 }}
                    />
                    <div
                      className="w-6 bg-pink-500 rounded-t"
                      style={{ height: (p.b / curveMax) * curveHeight, minHeight: p.b ? 4 : 0 }}
                    />
                  </div>
                  <div className="flex items-center gap-0.5 mt-2 pt-1 border-t border-gray-600 w-full justify-center">
                    <Droplet className="w-3 h-3 text-blue-400 fill-blue-400" />
                    <span className="text-gray-300 text-xs">{p.cost}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Card types */}
        <ChartCard title={c.typeDistribution} legend={<div className="flex gap-2"><SideBadge side="a" /><SideBadge side="b" /></div>}>
          <ButterflyRows rows={typeRows} max={Math.max(1, ...typeRows.flatMap((r) => [r.a, r.b]))} />
        </ChartCard>

        {/* Inkable share */}
        <ChartCard title={c.inkableDistribution}>
          <div className="space-y-5">
            {([['a', deck1, stats1], ['b', deck2, stats2]] as const).map(([side, deck, s]) => (
              <div key={side}>
                <div className="flex items-center justify-between gap-3 mb-1.5 text-sm">
                  <span className="flex items-center gap-2 min-w-0">
                    <SideBadge side={side} />
                    <span className="truncate text-gray-200">{deck.name}</span>
                  </span>
                  <span className="text-white font-semibold tabular-nums">{inkPercent(s)}%</span>
                </div>
                {/* Inkable (series color) | non-inkable (neutral), 2px gap */}
                <div className="flex h-3 gap-0.5">
                  {s.inkableCards > 0 && (
                    <div
                      className={`${SIDE_STYLE[side].bar} rounded-l ${s.nonInkableCards === 0 ? 'rounded-r' : ''}`}
                      style={{ width: `${inkPercent(s)}%` }}
                    />
                  )}
                  {s.nonInkableCards > 0 && (
                    <div className={`flex-1 bg-gray-600 rounded-r ${s.inkableCards === 0 ? 'rounded-l' : ''}`} />
                  )}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {fill(c.inkableShare, { inkable: s.inkableCards, nonInkable: s.nonInkableCards })}
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Classifications */}
      <ChartCard title={c.subtypeDistribution} legend={<div className="flex gap-2"><SideBadge side="a" /><SideBadge side="b" /></div>}>
        {subtypeRows.length === 0 ? (
          <div className="text-gray-500 text-sm text-center py-4">{c.noSubtypes}</div>
        ) : (
          <>
            <ButterflyRows rows={visibleSubtypes} max={Math.max(1, ...subtypeRows.flatMap((r) => [r.a, r.b]))} />
            {subtypeRows.length > SUBTYPES_PREVIEW && (
              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={onToggleSubtypes}
                  className="text-sm text-purple-300 hover:text-purple-200 transition-colors"
                >
                  {showAllSubtypes ? c.showLess : fill(c.showAll, { count: subtypeRows.length })}
                </button>
              </div>
            )}
          </>
        )}
      </ChartCard>
    </div>
  );
}
