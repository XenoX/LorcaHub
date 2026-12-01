import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';

/** [minWidth in px, columns] pairs, in ascending order of width */
export type ColumnBreakpoints = ReadonlyArray<readonly [number, number]>;

/** Cards never get narrower than this, which caps the number of columns */
export const MIN_CARD_WIDTH = 85;
export const MAX_COLUMNS = 12;

const STORAGE_PREFIX = 'cardsPerRow:';

/** Card grid of /cards: 2 / md 3 / lg 4 / xl 5 / 2xl 8 / 2560 9 */
export const CARD_LIST_BREAKPOINTS: ColumnBreakpoints = [[0, 2], [768, 3], [1024, 4], [1280, 5], [1536, 8], [2560, 9]];
/** Image grids (popular cards, collection, wishlist, trade): 2 / sm 3 / md 4 / lg 5 / xl 6 / 2xl 8 / 2560 9 */
export const IMAGE_GRID_BREAKPOINTS: ColumnBreakpoints = [[0, 2], [640, 3], [768, 4], [1024, 5], [1280, 6], [1536, 8], [2560, 9]];
/** Deck page grids, measured on their @container: 2 / 480 3 / 650 4 / 990 5 / 1160 6 / 1330 7 */
export const DECK_GRID_BREAKPOINTS: ColumnBreakpoints = [[0, 2], [480, 3], [650, 4], [990, 5], [1160, 6], [1330, 7]];

/**
 * Pure column computation: the responsive default for this width, shifted by the
 * user's offset, kept between 1 and what fits (MIN_CARD_WIDTH per card, MAX_COLUMNS).
 */
export function computeCardsPerRow(
  breakpointWidth: number,
  gridWidth: number,
  breakpoints: ColumnBreakpoints,
  offset: number
) {
  let defaultColumns = breakpoints[0]?.[1] ?? 1;
  for (const [minWidth, cols] of breakpoints) {
    if (breakpointWidth >= minWidth) defaultColumns = cols;
  }
  // Never go below the current default when the grid is narrower than expected
  const max = Math.max(defaultColumns, Math.min(MAX_COLUMNS, Math.floor(gridWidth / MIN_CARD_WIDTH)));
  const columns = Math.min(max, Math.max(1, defaultColumns + offset));
  return { defaultColumns, columns, min: 1, max };
}

// --- Shared offset store (one value per grid family, synced across components) ---

const listeners = new Set<() => void>();
const offsets: Record<string, number> = {};

function readOffset(key: string): number {
  if (!(key in offsets)) {
    let value = 0;
    try {
      value = Number(localStorage.getItem(STORAGE_PREFIX + key)) || 0;
    } catch {
      // localStorage unavailable: default layout
    }
    offsets[key] = value;
  }
  return offsets[key];
}

function writeOffset(key: string, value: number) {
  offsets[key] = value;
  try {
    if (value === 0) localStorage.removeItem(STORAGE_PREFIX + key);
    else localStorage.setItem(STORAGE_PREFIX + key, String(value));
  } catch {
    // localStorage unavailable: keep the value for this session only
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

interface UseCardsPerRowOptions {
  /** Grid family sharing the same setting: 'cards', 'deck', 'collection' */
  storageKey: string;
  breakpoints: ColumnBreakpoints;
  /**
   * 'viewport': breakpoints use the window width (Tailwind sm/md/lg...).
   * 'container': breakpoints use the closest [data-cards-container] element (container queries).
   */
  measure?: 'viewport' | 'container';
}

/**
 * User-adjustable number of cards per row that still adapts to the screen size.
 * Attach `ref` to the grid and spread `gridStyle` (or use `columns` for CSS columns).
 */
export function useCardsPerRow({ storageKey, breakpoints, measure = 'viewport' }: UseCardsPerRowOptions) {
  const offset = useSyncExternalStore(subscribe, () => readOffset(storageKey));
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [windowWidth, setWindowWidth] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth));
  const [gridWidth, setGridWidth] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    if (node) setElement(node);
  }, []);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Measure synchronously before paint to avoid a layout shift, then follow resizes
  useLayoutEffect(() => {
    if (!element) return;
    const container = measure === 'container'
      ? (element.closest('[data-cards-container]') as HTMLElement | null) ?? element
      : null;
    const update = () => {
      setGridWidth(element.getBoundingClientRect().width);
      if (container) setContainerWidth(container.getBoundingClientRect().width);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (container && container !== element) observer.observe(container);
    return () => observer.disconnect();
  }, [element, measure]);

  const breakpointWidth = measure === 'container' ? (containerWidth ?? gridWidth ?? windowWidth) : windowWidth;
  const { columns, defaultColumns, min, max } = computeCardsPerRow(
    breakpointWidth,
    gridWidth ?? breakpointWidth,
    breakpoints,
    offset
  );

  // Store the effective offset so that +/- always moves the visible column count by one
  const setColumns = (target: number) => writeOffset(storageKey, Math.min(max, Math.max(min, target)) - defaultColumns);

  const gridStyle: CSSProperties = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

  return {
    ref,
    columns,
    gridStyle,
    canDecrease: columns > min,
    canIncrease: columns < max,
    decrease: () => setColumns(columns - 1),
    increase: () => setColumns(columns + 1),
    reset: () => writeOffset(storageKey, 0),
    isDefault: columns === defaultColumns,
  };
}

export type CardsPerRow = ReturnType<typeof useCardsPerRow>;
