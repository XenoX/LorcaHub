import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  /** Extra classes for the scrollable content */
  contentClassName?: string;
}

/**
 * Bottom sheet used by the simulator on phones and tablets (deck menu, card menu,
 * game menu, probabilities). Rendered in a portal above the board and the hand.
 */
export function SimulatorSheet({ isOpen, onClose, title, children, contentClassName = '' }: SimulatorSheetProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col justify-end" onContextMenu={(e) => e.preventDefault()}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        className="relative bg-gray-800 border-t border-gray-700 rounded-t-2xl shadow-2xl max-h-[85dvh] flex flex-col w-full sm:max-w-lg sm:mx-auto"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-700">
          <div className="min-w-0 flex-1 text-sm font-semibold text-white truncate">{title}</div>
          <button
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700/50 transition-colors"
            aria-label={t.common?.close || 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className={`flex-1 overflow-y-auto overscroll-contain ${contentClassName}`}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
