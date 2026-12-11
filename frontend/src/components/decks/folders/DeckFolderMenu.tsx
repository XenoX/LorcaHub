import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Folder, FolderInput } from 'lucide-react';
import { useLanguage } from '../../../i18n/LanguageContext';
import { useToast } from '../../../contexts/ToastContext';
import { useApiError } from '../../../utils/apiErrors';
import { deckFolderService, deckFoldersQueryKey } from '../../../services/deckFolderService';
import type { DeckFolderScope } from '../../../types/deck.types';
import { getApiErrorCode, invalidateDeckFolderQueries } from './folderQueries';

interface DeckFolderMenuProps {
  deckId: string;
  scope: DeckFolderScope;
  /** Folders currently holding the deck in this scope */
  folderIds: string[];
}

const MENU_WIDTH = 224;

/**
 * Folder button of a deck card: opens a menu of the scope's folders with a check
 * on each one holding the deck. Lives inside the card's <Link>, so every click
 * stops there; the menu itself is portalled out of the card (which clips overflow).
 */
export function DeckFolderMenu({ deckId, scope, folderIds }: DeckFolderMenuProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { translateError } = useApiError();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentIds = optimisticIds ?? folderIds;

  const { data: folders = [], isLoading } = useQuery({
    queryKey: deckFoldersQueryKey(scope),
    queryFn: () => deckFolderService.list(scope),
    enabled: isOpen,
  });

  const mutation = useMutation({
    mutationFn: (ids: string[]) => deckFolderService.setDeckFolders(scope, deckId, ids),
    onMutate: (ids) => setOptimisticIds(ids),
    onSuccess: () => invalidateDeckFolderQueries(queryClient),
    onError: (error) => {
      showToast(translateError(getApiErrorCode(error), t.decks.folders.updateError), 'error');
    },
    onSettled: () => setOptimisticIds(null),
  });

  // Place the menu under the button, kept inside the viewport
  useLayoutEffect(() => {
    if (!isOpen || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    setPosition({ top: rect.bottom + 6, left });
  }, [isOpen]);

  // Close on outside click, Escape, scroll or resize
  useEffect(() => {
    if (!isOpen) return;
    const close = () => setIsOpen(false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  const stop = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const toggleFolder = (folderId: string) => {
    const next = currentIds.includes(folderId)
      ? currentIds.filter((id) => id !== folderId)
      : [...currentIds, folderId];
    mutation.mutate(next);
  };

  const inAnyFolder = currentIds.length > 0;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          stop(e);
          setIsOpen((open) => !open);
        }}
        className={`p-1.5 rounded-lg text-xs transition-all ${
          inAnyFolder
            ? 'text-amber-300 bg-amber-500/15 hover:bg-amber-500/25'
            : 'text-gray-500 hover:text-amber-300 hover:bg-amber-500/10'
        }`}
        title={t.decks.folders.folders}
        aria-label={t.decks.folders.folders}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <FolderInput className="w-4 h-4" />
      </button>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={t.decks.folders.folders}
            // React events bubble through portals: keep them from reaching the card's <Link>
            onClick={stop}
            className="fixed z-50 bg-gray-800 border border-gray-600 rounded-lg shadow-2xl py-1 max-h-72 overflow-y-auto"
            style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
          >
            <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t.decks.folders.folders}
            </div>
            {isLoading ? (
              <div className="px-3 py-2 text-sm text-gray-500">…</div>
            ) : folders.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">{t.decks.folders.noFoldersYet}</div>
            ) : (
              folders.map((folder) => {
                const checked = currentIds.includes(folder.id);
                return (
                  <button
                    key={folder.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={checked}
                    disabled={mutation.isPending}
                    onClick={(e) => {
                      stop(e);
                      toggleFolder(folder.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left text-gray-200 hover:bg-gray-700 disabled:opacity-60"
                  >
                    <span
                      className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center ${
                        checked ? 'bg-purple-600 border-purple-500' : 'border-gray-500'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <Folder className="w-4 h-4 shrink-0 text-gray-400" />
                    <span className="truncate">{folder.name}</span>
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </>
  );
}
