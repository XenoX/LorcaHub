import { useState, useRef, useCallback, useEffect } from 'react';

interface UseResizablePanelOptions {
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  storageKey: string;
  collapseThreshold?: number;
  side?: 'left' | 'right';
}

interface UseResizablePanelReturn {
  width: number;
  isCollapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  handleResizeStart: (e: React.MouseEvent) => void;
  isResizing: boolean;
}

export function useResizablePanel({
  defaultWidth,
  minWidth,
  maxWidth,
  storageKey,
  collapseThreshold,
  side = 'right',
}: UseResizablePanelOptions): UseResizablePanelReturn {
  const isResizingRef = useRef(false);
  const [isResizingState, setIsResizingState] = useState(false);

  const [width, setWidth] = useState<number>(() => {
    const saved = localStorage.getItem(`${storageKey}_width`);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= minWidth && parsed <= maxWidth) {
        return parsed;
      }
    }
    return defaultWidth;
  });

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (!collapseThreshold) return false;
    const saved = localStorage.getItem(`${storageKey}_collapsed`);
    return saved === 'true';
  });

  // Save width to localStorage
  useEffect(() => {
    if (width !== defaultWidth) {
      localStorage.setItem(`${storageKey}_width`, width.toString());
    }
  }, [width, storageKey, defaultWidth]);

  // Save collapsed state to localStorage
  useEffect(() => {
    if (collapseThreshold) {
      localStorage.setItem(`${storageKey}_collapsed`, isCollapsed.toString());
    }
  }, [isCollapsed, storageKey, collapseThreshold]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizingRef.current) return;

    let newWidth: number;
    if (side === 'right') {
      newWidth = window.innerWidth - e.clientX;
    } else {
      newWidth = e.clientX;
    }

    if (collapseThreshold && newWidth < collapseThreshold) {
      setIsCollapsed(true);
      isResizingRef.current = false;
      setIsResizingState(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      return;
    }

    const clampedWidth = Math.min(maxWidth, Math.max(minWidth, newWidth));
    setWidth(clampedWidth);
  }, [side, collapseThreshold, minWidth, maxWidth]);

  const handleMouseUp = useCallback(() => {
    isResizingRef.current = false;
    setIsResizingState(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;
    setIsResizingState(true);
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const setCollapsed = useCallback((collapsed: boolean) => {
    setIsCollapsed(collapsed);
  }, []);

  return {
    width,
    isCollapsed,
    setCollapsed,
    handleResizeStart,
    isResizing: isResizingState,
  };
}
