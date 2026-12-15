import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  RotateCw,
  RotateCcw,
  Hand,
  Droplet,
  Layers,
  Trash2,
  ArrowUp,
  Shuffle,
  ArrowDown,
  Layers2,
  LayersPlus,
  MapPin,
  MapPinOff,
  Search,
} from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { SimulatorSheet } from './SimulatorSheet';

interface SimulatorBoardCardContextMenuProps {
  card: CardInGame;
  position: { x: number; y: number };
  boardCards: CardInGame[];
  onTapToggle: (instanceId: string) => void;
  onReturnToHand: (card: CardInGame) => void;
  onMoveToInk: (card: CardInGame) => void;
  onDiscard: (card: CardInGame) => void;
  onReturnToDeck: (card: CardInGame, position: 'top' | 'bottom' | 'random') => void;
  onBoostFromHand: (card: CardInGame) => void;
  onBoostFromDeck: (card: CardInGame) => void;
  onBoostFromDiscard: (card: CardInGame) => void;
  onBoostFromBoard: (card: CardInGame) => void;
  onViewStackedCards: (card: CardInGame) => void;
  onMoveToLocation: (card: CardInGame, locationCard: CardInGame) => void;
  onLeaveLocation: (card: CardInGame) => void;
  onAlter: (card: CardInGame) => void;
  onViewCard: (card: CardInGame) => void;
  onClose: () => void;
  /** Touch devices: render as a bottom sheet with inline submenus instead of a floating menu */
  asSheet?: boolean;
}

export function SimulatorBoardCardContextMenu({
  card,
  position,
  boardCards,
  onTapToggle,
  onReturnToHand,
  onMoveToInk,
  onDiscard,
  onReturnToDeck,
  onBoostFromHand,
  onBoostFromDeck,
  onBoostFromDiscard,
  onBoostFromBoard,
  onViewStackedCards,
  onMoveToLocation,
  onLeaveLocation,
  onAlter,
  onViewCard,
  onClose,
  asSheet = false,
}: SimulatorBoardCardContextMenuProps) {
  const { t, language } = useLanguage();
  const menuRef = useRef<HTMLDivElement>(null);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState(position);

  const isLocation = card.card.type === CardType.LOCATION;
  const isCharacter = card.card.type === CardType.CHARACTER;
  const hasStackedCards = (card.stackedCards?.length || 0) > 0;
  const hasLocationColor = !!card.locationColor;

  const locationCards = boardCards.filter(
    (c) => c.card.type === CardType.LOCATION && c.instanceId !== card.instanceId
  );

  // Adjust position to stay within viewport
  useEffect(() => {
    if (asSheet || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const newPos = { ...position };

    if (rect.right > window.innerWidth) {
      newPos.x = position.x - rect.width;
    }
    if (rect.bottom > window.innerHeight) {
      newPos.y = position.y - rect.height;
    }
    if (newPos.x < 0) newPos.x = 4;
    if (newPos.y < 0) newPos.y = 4;

    setMenuPosition(newPos);
  }, [position, asSheet]);

  // Close on escape or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClick, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClick, true);
    };
  }, [onClose]);

  const itemPadding = asSheet ? 'px-4 py-3' : 'px-3 py-2';
  // Floating submenus beside the menu, or indented below their item in the sheet
  const submenuClass = asSheet
    ? 'ml-6 border-l border-gray-700'
    : 'absolute left-full top-0 ml-1 bg-gray-800 border border-gray-600 rounded-lg shadow-2xl py-1';

  const handleAction = (action: () => void) => {
    action();
    onClose();
  };

  const MenuItem = ({
    icon: Icon,
    label,
    color,
    onClick,
    hasSubmenu,
    submenuId,
  }: {
    icon: React.ElementType;
    label: string;
    color: string;
    onClick?: () => void;
    hasSubmenu?: boolean;
    submenuId?: string;
  }) => (
    <button
      className={`w-full flex items-center gap-2.5 ${itemPadding} text-sm text-left hover:bg-gray-700/80 transition-colors ${color}`}
      onClick={() => {
        if (hasSubmenu && submenuId) {
          setOpenSubmenu(openSubmenu === submenuId ? null : submenuId);
        } else if (onClick) {
          handleAction(onClick);
        }
      }}
      onMouseEnter={() => {
        // Touch devices fire mouseenter on tap: submenus only open on click there
        if (asSheet) return;
        if (hasSubmenu && submenuId) setOpenSubmenu(submenuId);
        else setOpenSubmenu(null);
      }}
    >
      <Icon size={15} />
      <span className="flex-1">{label}</span>
      {hasSubmenu && (
        <svg className="w-3 h-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      )}
    </button>
  );

  const SubMenuItem = ({
    icon: Icon,
    label,
    color,
    onClick,
  }: {
    icon?: React.ElementType;
    label: string;
    color: string;
    onClick: () => void;
  }) => (
    <button
      className={`w-full flex items-center gap-2 ${itemPadding} text-sm text-left hover:bg-gray-700/80 transition-colors ${color}`}
      onClick={() => handleAction(onClick)}
    >
      {Icon && <Icon size={14} />}
      <span>{label}</span>
    </button>
  );

  const items = (
    <>
      {/* Zoom */}
      <MenuItem
        icon={Search}
        label={t.simulator?.zoom || 'Zoom'}
        color="text-gray-300"
        onClick={() => onViewCard(card)}
      />

      <div className="border-t border-gray-700 my-1" />

      {/* Tap/Untap (not for locations) */}
      {!isLocation && (
        <MenuItem
          icon={card.isTapped ? RotateCcw : RotateCw}
          label={card.isTapped ? (t.simulator?.actionUntappedCard || 'Untap') : (t.simulator?.actionTappedCard || 'Tap')}
          color={card.isTapped ? 'text-green-400' : 'text-yellow-400'}
          onClick={() => onTapToggle(card.instanceId)}
        />
      )}

      <div className="border-t border-gray-700 my-1" />

      {/* Return to Hand */}
      <MenuItem
        icon={Hand}
        label={t.simulator?.returnToHand || 'Return to Hand'}
        color="text-blue-400"
        onClick={() => onReturnToHand(card)}
      />

      {/* Move to Ink */}
      <MenuItem
        icon={Droplet}
        label={t.simulator?.moveToInk || 'Move to Ink'}
        color="text-cyan-400"
        onClick={() => onMoveToInk(card)}
      />

      {/* Move to Deck (submenu) */}
      <div className="relative">
        <MenuItem
          icon={Layers}
          label={t.simulator?.returnToDeck || 'Return to Deck'}
          color="text-purple-400"
          hasSubmenu
          submenuId="deck"
        />
        {openSubmenu === 'deck' && (
          <div className={`${submenuClass} min-w-[160px]`}>
            <SubMenuItem
              icon={ArrowUp}
              label={t.simulator?.deckTop || 'Top'}
              color="text-blue-300"
              onClick={() => onReturnToDeck(card, 'top')}
            />
            <SubMenuItem
              icon={Shuffle}
              label={t.simulator?.deckRandom || 'Random'}
              color="text-green-300"
              onClick={() => onReturnToDeck(card, 'random')}
            />
            <SubMenuItem
              icon={ArrowDown}
              label={t.simulator?.deckBottom || 'Bottom'}
              color="text-orange-300"
              onClick={() => onReturnToDeck(card, 'bottom')}
            />
          </div>
        )}
      </div>

      <div className="border-t border-gray-700 my-1" />

      {/* Boost (submenu) */}
      <div className="relative">
        <MenuItem
          icon={LayersPlus}
          label={t.simulator?.boost || 'Stack a card'}
          color="text-green-400"
          hasSubmenu
          submenuId="boost"
        />
        {openSubmenu === 'boost' && (
          <div className={`${submenuClass} min-w-[180px]`}>
            <SubMenuItem
              label={t.simulator?.boostFromDeck || 'From Deck'}
              color="text-purple-300"
              onClick={() => onBoostFromDeck(card)}
            />
            <SubMenuItem
              label={t.simulator?.boostFromHand || 'From Hand'}
              color="text-blue-300"
              onClick={() => onBoostFromHand(card)}
            />
            <SubMenuItem
              label={t.simulator?.boostFromDiscard || 'From Discard'}
              color="text-red-300"
              onClick={() => onBoostFromDiscard(card)}
            />
            <SubMenuItem
              label={t.simulator?.boostFromBoard || 'From Board'}
              color="text-green-300"
              onClick={() => onBoostFromBoard(card)}
            />
          </div>
        )}
      </div>

      {/* Alter */}
      <MenuItem
        icon={Layers2}
        label={t.simulator?.alter || 'Alter'}
        color="text-green-400"
        onClick={() => onAlter(card)}
      />

      {/* View Stacked Cards */}
      {hasStackedCards && (
        <MenuItem
          icon={Layers2}
          label={`${t.simulator?.viewStackedCards || 'View stacked cards'} (${card.stackedCards!.length})`}
          color="text-purple-400"
          onClick={() => onViewStackedCards(card)}
        />
      )}

      {/* Location actions (for characters only) */}
      {isCharacter && locationCards.length > 0 && !hasLocationColor && (
        <div className="relative">
          <MenuItem
            icon={MapPin}
            label={t.simulator?.moveToLocation || 'Move to location'}
            color="text-emerald-400"
            hasSubmenu
            submenuId="location"
          />
          {openSubmenu === 'location' && (
            <div className={`${submenuClass} min-w-[180px]`}>
              {locationCards.map((loc) => {
                const locName =
                  loc.card.translations[0]?.fullName || 'Location';
                return (
                  <SubMenuItem
                    key={loc.instanceId}
                    label={locName}
                    color="text-emerald-300"
                    onClick={() => onMoveToLocation(card, loc)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Leave Location */}
      {hasLocationColor && (
        <MenuItem
          icon={MapPinOff}
          label={t.simulator?.leaveLocation || 'Leave location'}
          color="text-amber-400"
          onClick={() => onLeaveLocation(card)}
        />
      )}

      <div className="border-t border-gray-700 my-1" />

      {/* Discard */}
      <MenuItem
        icon={Trash2}
        label={t.simulator?.discardCard || 'Discard'}
        color="text-red-400"
        onClick={() => onDiscard(card)}
      />
    </>
  );

  if (asSheet) {
    const cardName =
      card.card.translations.find((tr) => tr.language === language)?.fullName || card.card.translations[0]?.fullName;
    return (
      <SimulatorSheet isOpen onClose={onClose} title={cardName}>
        <div ref={menuRef} className="py-1 select-none">
          {items}
        </div>
      </SimulatorSheet>
    );
  }

  return createPortal(
    <div
      ref={menuRef}
      className="fixed z-[200] bg-gray-800 border border-gray-600 rounded-lg shadow-2xl py-1 min-w-[200px] select-none"
      style={{ left: menuPosition.x, top: menuPosition.y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items}
    </div>,
    document.body
  );
}
