import { useEffect, useState, useRef, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

interface SlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  width?: 'sm' | 'md' | 'lg' | 'xl';
  resizable?: boolean;
  storageKey?: string;
}

const defaultWidths = {
  sm: 320,
  md: 384,
  lg: 500,
  xl: 600,
};

const MIN_WIDTH = 320;
const MAX_WIDTH = 1200;

export function SlidePanel({ isOpen, onClose, children, title, width = 'lg', resizable = false, storageKey }: SlidePanelProps) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const isResizing = useRef(false);

  // Initialize width from localStorage or default
  const [panelWidth, setPanelWidth] = useState<number>(() => {
    if (storageKey) {
      const saved = localStorage.getItem(`slidePanel_${storageKey}_width`);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= MIN_WIDTH && parsed <= MAX_WIDTH) {
          return parsed;
        }
      }
    }
    return defaultWidths[width];
  });

  // Save width to localStorage when it changes
  useEffect(() => {
    if (storageKey && panelWidth !== defaultWidths[width]) {
      localStorage.setItem(`slidePanel_${storageKey}_width`, panelWidth.toString());
    }
  }, [panelWidth, storageKey, width]);

  // Prevent body scroll when panel is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle escape key to close panel
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Handle mouse move during resize
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing.current) return;

    const newWidth = window.innerWidth - e.clientX;
    const clampedWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, newWidth));
    setPanelWidth(clampedWidth);
  }, []);

  // Handle mouse up to stop resizing
  const handleMouseUp = useCallback(() => {
    isResizing.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  // Add/remove global mouse listeners for resize
  useEffect(() => {
    if (resizable) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [resizable, handleMouseMove, handleMouseUp]);

  // Start resizing
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/30 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className="fixed top-0 right-0 h-full max-w-[90vw] bg-gradient-to-b from-gray-900 to-gray-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-out"
        style={{
          width: resizable ? `${panelWidth}px` : undefined,
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)'
        }}
      >
        {/* Resize handle - only on desktop */}
        {resizable && (
          <div
            className="absolute left-0 top-0 bottom-0 w-3 -ml-1.5 cursor-ew-resize hidden md:flex items-center justify-center group"
            onMouseDown={handleResizeStart}
          >
            {/* Hover background */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-purple-500/0 group-hover:bg-purple-500/50 transition-colors" />
            {/* Grip icon */}
            <div className="relative z-10 flex flex-col gap-1 p-1 rounded bg-gray-700/80 group-hover:bg-purple-600 transition-colors">
              <svg className="w-3 h-5 text-gray-400 group-hover:text-white transition-colors" viewBox="0 0 12 20" fill="currentColor">
                <circle cx="3" cy="4" r="1.5" />
                <circle cx="9" cy="4" r="1.5" />
                <circle cx="3" cy="10" r="1.5" />
                <circle cx="9" cy="10" r="1.5" />
                <circle cx="3" cy="16" r="1.5" />
                <circle cx="9" cy="16" r="1.5" />
              </svg>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-amber-500/20">
          {title && (
            <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
              {title}
            </h2>
          )}
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700/50 transition-colors"
            aria-label={t.common?.close || 'Close'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </>
  );
}
