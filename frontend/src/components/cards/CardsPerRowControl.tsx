import { LayoutGrid, Minus, Plus } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { CardsPerRow } from '@/hooks/useCardsPerRow';

interface CardsPerRowControlProps {
  cardsPerRow: CardsPerRow;
  className?: string;
  /** Show the "Cards per row" text next to the icon */
  showLabel?: boolean;
}

/** Compact "− N +" control to choose how many cards are shown per row. */
export function CardsPerRowControl({ cardsPerRow, className = '', showLabel = false }: CardsPerRowControlProps) {
  const { t } = useLanguage();
  const { columns, canDecrease, canIncrease, decrease, increase } = cardsPerRow;

  const buttonClass =
    'flex h-7 w-7 items-center justify-center rounded-md text-gray-300 transition hover:bg-gray-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border border-gray-700 bg-gray-800/80 p-1 ${className}`}
      title={t.common.cardsPerRow}
    >
      <LayoutGrid className="mx-1 h-4 w-4 text-gray-400" aria-hidden />
      {showLabel && <span className="mr-1 text-sm text-gray-300">{t.common.cardsPerRow}</span>}
      <button type="button" onClick={decrease} disabled={!canDecrease} className={buttonClass} aria-label={t.common.fewerCardsPerRow}>
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums text-white" aria-live="polite">
        {columns}
      </span>
      <button type="button" onClick={increase} disabled={!canIncrease} className={buttonClass} aria-label={t.common.moreCardsPerRow}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
