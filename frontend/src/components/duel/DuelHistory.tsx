import type { DuelHistoryEntry } from '../../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../../types/duel.types';
import { DuelCardReference } from './DuelCardReference';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Play,
  Droplet,
  Hand,
  Trash,
  RotateCw,
  RotateCcw,
  Eye,
  Shuffle,
  Layers,
  ChevronRight,
  Target,
  Tag,
  Flag,
  Trophy,
  Sparkle,
  Layers2,
  LayersPlus,
  MapPin,
  RefreshCw,
  Search,
} from 'lucide-react';

interface DuelHistoryProps {
  entries: DuelHistoryEntry[];
  currentTurn?: number;
  hostId?: string;
  guestId?: string;
}

const ACTION_ICONS: Record<string, React.ElementType> = {
  MULLIGAN: RefreshCw,
  DRAW_CARD: Hand,
  PLAY_CARD: Play,
  INK_CARD_FROM_HAND: Droplet,
  INK_CARD_FROM_DECK: Droplet,
  INK_CARD_FROM_BOARD: Droplet,
  DISCARD_CARD: Trash,
  MOVE_TO_DISCARD: Trash,
  MOVE_TO_HAND: Hand,
  MOVE_TO_DECK: Layers,
  MOVE_FROM_HAND_TO_DECK: Layers,
  MOVE_FROM_DISCARD_TO_HAND: Hand,
  MOVE_FROM_DISCARD_TO_INK: Droplet,
  MOVE_FROM_DISCARD_TO_DECK: Layers,
  MOVE_FROM_DISCARD_TO_BOARD: Play,
  MOVE_FROM_INK_TO_HAND: Hand,
  MOVE_FROM_INK_TO_DISCARD: Trash,
  MOVE_FROM_INK_TO_BOARD: Play,
  MOVE_FROM_INK_TO_DECK: Layers,
  TAP_CARD: RotateCw,
  UNTAP_CARD: RotateCcw,
  SCRY_START: Eye,
  SCRY_COMPLETE: Eye,
  SCRY_DIG_DEEPER: Eye,
  REVEAL_TOP_CARD: Eye,
  REVEAL_HAND_CARD: Eye,
  REVEAL_INK_CARDS: Eye,
  REVEAL_FULL_HAND: Eye,
  SHUFFLE_DECK: Shuffle,
  NEXT_TURN: ChevronRight,
  UPDATE_LORE: Sparkle,
  ADD_MARKER: Tag,
  REMOVE_MARKER: Tag,
  MODIFY_DAMAGE: Tag,
  SURRENDER: Flag,
  DECLARE_VICTORY: Trophy,
  CONFIRM_VICTORY: Trophy,
  REJECT_VICTORY: Trophy,
  BOOST_FROM_DECK: LayersPlus,
  BOOST_FROM_HAND: LayersPlus,
  BOOST_FROM_DISCARD: LayersPlus,
  BOOST_FROM_BOARD: LayersPlus,
  REVEAL_STACKED_CARD: Eye,
  MOVE_STACKED_TO_HAND: Hand,
  MOVE_STACKED_TO_DISCARD: Trash,
  MOVE_STACKED_TO_DECK: Layers,
  MOVE_STACKED_TO_BOARD: Play,
  MOVE_STACKED_TO_INK: Droplet,
  ALTER_FROM_HAND: Layers2,
  MOVE_TO_LOCATION: MapPin,
  LEAVE_LOCATION: MapPin,
  CHOOSE_OPPONENT_BOARD_CARDS: Target,
  CHOOSE_OWN_BOARD_CARDS: Target,
  SEARCH_DECK_START: Search,
  SEARCH_DECK_TO_HAND: Search,
  SEARCH_DECK_TO_HAND_REVEALED: Search,
  SEARCH_DECK_TO_BOARD: Search,
  SEARCH_DECK_TO_INK: Search,
  SEARCH_DECK_TO_INK_HIDDEN: Search,
  SEARCH_DECK_TO_DISCARD: Search,
};

const ACTION_COLORS: Record<string, string> = {
  MULLIGAN: 'text-amber-400',
  DRAW_CARD: 'text-blue-400',
  PLAY_CARD: 'text-green-400',
  INK_CARD_FROM_HAND: 'text-cyan-400',
  INK_CARD_FROM_DECK: 'text-cyan-400',
  INK_CARD_FROM_BOARD: 'text-cyan-400',
  DISCARD_CARD: 'text-red-400',
  MOVE_TO_DISCARD: 'text-red-400',
  MOVE_TO_HAND: 'text-blue-400',
  MOVE_TO_DECK: 'text-purple-400',
  MOVE_FROM_HAND_TO_DECK: 'text-purple-400',
  MOVE_FROM_DISCARD_TO_HAND: 'text-blue-400',
  MOVE_FROM_DISCARD_TO_INK: 'text-cyan-400',
  MOVE_FROM_DISCARD_TO_DECK: 'text-purple-400',
  MOVE_FROM_DISCARD_TO_BOARD: 'text-green-400',
  MOVE_FROM_INK_TO_HAND: 'text-blue-400',
  MOVE_FROM_INK_TO_DISCARD: 'text-red-400',
  MOVE_FROM_INK_TO_BOARD: 'text-green-400',
  MOVE_FROM_INK_TO_DECK: 'text-purple-400',
  TAP_CARD: 'text-yellow-400',
  UNTAP_CARD: 'text-green-400',
  SCRY_START: 'text-purple-400',
  SCRY_COMPLETE: 'text-purple-400',
  SCRY_DIG_DEEPER: 'text-purple-400',
  REVEAL_TOP_CARD: 'text-yellow-400',
  REVEAL_HAND_CARD: 'text-yellow-400',
  REVEAL_INK_CARDS: 'text-cyan-400',
  REVEAL_FULL_HAND: 'text-yellow-400',
  SHUFFLE_DECK: 'text-gray-400',
  NEXT_TURN: 'text-white',
  UPDATE_LORE: 'text-amber-400',
  ADD_MARKER: 'text-orange-400',
  REMOVE_MARKER: 'text-orange-400',
  MODIFY_DAMAGE: 'text-red-400',
  SURRENDER: 'text-red-500',
  DECLARE_VICTORY: 'text-green-500',
  CONFIRM_VICTORY: 'text-green-500',
  REJECT_VICTORY: 'text-yellow-500',
  BOOST_FROM_DECK: 'text-green-400',
  BOOST_FROM_HAND: 'text-green-400',
  BOOST_FROM_DISCARD: 'text-green-400',
  BOOST_FROM_BOARD: 'text-green-400',
  REVEAL_STACKED_CARD: 'text-yellow-400',
  MOVE_STACKED_TO_HAND: 'text-blue-400',
  MOVE_STACKED_TO_DISCARD: 'text-red-400',
  MOVE_STACKED_TO_DECK: 'text-purple-400',
  MOVE_STACKED_TO_BOARD: 'text-green-400',
  MOVE_STACKED_TO_INK: 'text-cyan-400',
  ALTER_FROM_HAND: 'text-green-400',
  MOVE_TO_LOCATION: 'text-purple-400',
  LEAVE_LOCATION: 'text-purple-400',
  CHOOSE_OPPONENT_BOARD_CARDS: 'text-orange-400',
  CHOOSE_OWN_BOARD_CARDS: 'text-cyan-400',
  SEARCH_DECK_START: 'text-amber-400',
  SEARCH_DECK_TO_HAND: 'text-blue-400',
  SEARCH_DECK_TO_HAND_REVEALED: 'text-amber-400',
  SEARCH_DECK_TO_BOARD: 'text-green-400',
  SEARCH_DECK_TO_INK: 'text-cyan-400',
  SEARCH_DECK_TO_INK_HIDDEN: 'text-orange-400',
  SEARCH_DECK_TO_DISCARD: 'text-red-400',
};

interface CardInfo {
  cardId?: string;
  name: string;
  cardNames?: Record<string, string>;
  imageUrl?: string;
  imageUrls?: Record<string, string>;
}

function getCardInfo(data: Record<string, unknown>): CardInfo {
  // Try different paths to get card info
  if (data.cardName) {
    return {
      cardId: data.cardId as string | undefined,
      name: data.cardName as string,
      cardNames: data.cardNames as Record<string, string> | undefined,
      imageUrl: data.cardImageUrl as string | undefined,
      imageUrls: data.cardImageUrls as Record<string, string> | undefined,
    };
  }

  const card = data.card as Record<string, unknown> | undefined;
  if (card?.card) {
    const cardData = card.card as Record<string, unknown>;
    return {
      cardId: (card.cardId || cardData.id) as string | undefined,
      name: (cardData.fullName || cardData.name || '') as string,
      cardNames: cardData.cardNames as Record<string, string> | undefined,
      imageUrl: cardData.imageUrl as string | undefined,
      imageUrls: cardData.imageUrls as Record<string, string> | undefined,
    };
  }
  if (card?.fullName || card?.name) {
    return {
      cardId: card.cardId as string | undefined,
      name: (card.fullName || card.name || '') as string,
      cardNames: card.cardNames as Record<string, string> | undefined,
      imageUrl: card.imageUrl as string | undefined,
      imageUrls: card.imageUrls as Record<string, string> | undefined,
    };
  }
  // Return empty name to indicate unknown card (will be replaced with translated t.aCard)
  return { name: '' };
}

function formatAction(
  entry: DuelHistoryEntry,
  t: ReturnType<typeof useLanguage>['t']['duel']['history'],
  currentTurn?: number
): React.ReactNode {
  const data = entry.actionData || {};
  const cardInfo = getCardInfo(data);
  const cardElement = cardInfo.cardId
    ? <DuelCardReference cardId={cardInfo.cardId} fallbackName={cardInfo.name} imageUrl={cardInfo.imageUrl} imageUrls={cardInfo.imageUrls} />
    : cardInfo.name ? <em className="text-gray-300">{cardInfo.name}</em> : t.aCard;

  switch (entry.actionType) {
    case 'MULLIGAN': {
      const count = data.count as number;
      if (count === 0) {
        return t.keptHand;
      }
      return t.mulliganed.replace('{{count}}', String(count));
    }
    case 'DRAW_CARD':
      return t.drewCard;
    case 'PLAY_CARD':
      return <>{t.played.replace('{{card}}', '')} {cardElement}</>;
    case 'INK_CARD_FROM_HAND': {
      const isRevealed = data.revealed as boolean;
      const isCurrentTurn = currentTurn === undefined || entry.turn === currentTurn;
      // Hide card info for revealed ink actions from previous turns (privacy)
      if (isRevealed && !isCurrentTurn) {
        return t.inkedFromHand.replace('{{card}}', t.aCard);
      }
      return <>{t.inkedFromHand.replace('{{card}}', '')} {cardElement} </>;
    }
    case 'INK_CARD_FROM_DECK':
      return t.inkedFromDeck;
    case 'INK_CARD_FROM_BOARD':
      return <>{t.inkedFromBoard.replace('{{card}}', '')} {cardElement} </>;
    case 'DISCARD_CARD':
      return <>{t.discarded.replace('{{card}}', '')} {cardElement}</>;
    case 'MOVE_TO_DISCARD':
      return <>{t.movedToDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_TO_HAND':
      return <>{t.returnedToHand.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_TO_DECK': {
      const position = data.position as string;
      const dest = position === 'top' ? t.topOfDeck : position === 'bottom' ? t.bottomOfDeck : t.deck;
      return <>{t.movedToDeck.replace('{{card}}', '').replace('{{dest}}', '')} {cardElement} {dest}</>;
    }
    case 'MOVE_FROM_HAND_TO_DECK': {
      const handPosition = data.position as string;
      const handDest = handPosition === 'top' ? t.topOfDeck : handPosition === 'bottom' ? t.bottomOfDeck : t.deck;
      // Only show card name if it was revealed (cardName is only set when wasRevealed)
      const handCardElement = cardInfo.name ? cardElement : t.aCard;
      return <>{t.putToDeck.replace('{{card}}', '').replace('{{dest}}', '')} {handCardElement} {handDest}</>;
    }
    case 'MOVE_FROM_DISCARD_TO_HAND':
      return <>{t.recoveredFromDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_FROM_DISCARD_TO_INK':
      return <>{t.inkedFromDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_FROM_DISCARD_TO_DECK': {
      const discardPosition = data.position as string;
      // Only show position for top/bottom, not for shuffle (already says "to deck")
      const discardDest = discardPosition === 'top' ? t.topOfDeck : discardPosition === 'bottom' ? t.bottomOfDeck : '';
      return <>{t.returnedToDeck.replace('{{card}}', '')} {cardElement} {discardDest}</>;
    }
    case 'MOVE_FROM_DISCARD_TO_BOARD':
      return <>{t.playedFromDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_FROM_INK_TO_HAND':
      // Don't reveal card name - hand is secret
      return t.returnedFromInkToHand.replace('{{card}}', t.aCard);
    case 'MOVE_FROM_INK_TO_DISCARD':
      // Reveal card - discard is public
      return <>{t.movedFromInkToDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_FROM_INK_TO_BOARD':
      // Reveal card - board is public
      return <>{t.playedFromInk.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_FROM_INK_TO_DECK': {
      const inkPosition = data.position as string;
      const inkDest = inkPosition === 'top' ? t.topOfDeck : inkPosition === 'bottom' ? t.bottomOfDeck : t.deck;
      // Don't reveal card name - deck is secret
      return t.movedFromInkToDeck.replace('{{card}}', t.aCard).replace('{{dest}}', inkDest);
    }
    case 'TAP_CARD': {
      const tapTarget = data.from === 'ink' ? <em className="text-cyan-300">{t.anInk}</em> : cardElement;
      return <>{t.tapped.replace('{{card}}', '')} {tapTarget}</>;
    }
    case 'UNTAP_CARD': {
      const untapTarget = data.from === 'ink' ? <em className="text-cyan-300">{t.anInk}</em> : cardElement;
      return <>{t.untapped.replace('{{card}}', '')} {untapTarget}</>;
    }
    case 'SCRY_START':
      return t.lookedAtCards.replace('{{count}}', String(data.count || 'top'));
    case 'SCRY_COMPLETE': {
      const toHand = data.toHand as number | undefined;
      const toTop = data.toTop as number | undefined;
      const toBottom = data.toBottom as number | undefined;
      const toInk = data.toInk as number | undefined;
      const toDiscard = data.toDiscard as number | undefined;
      const shuffled = data.shuffled as number | undefined;

      // Build summary parts
      const parts: string[] = [];
      if (toHand && toHand > 0) parts.push(t.scryToHand.replace('{{count}}', String(toHand)));
      if (toTop && toTop > 0) parts.push(t.scryToTop.replace('{{count}}', String(toTop)));
      if (toBottom && toBottom > 0) parts.push(t.scryToBottom.replace('{{count}}', String(toBottom)));
      if (shuffled && shuffled > 0) parts.push((t.scryShuffled || '{{count}} shuffled').replace('{{count}}', String(shuffled)));
      if (toInk && toInk > 0) parts.push(t.scryToInk.replace('{{count}}', String(toInk)));
      if (toDiscard && toDiscard > 0) parts.push(t.scryToDiscard.replace('{{count}}', String(toDiscard)));

      if (parts.length > 0) {
        return `${t.finishedLooking} (${parts.join(', ')})`;
      }
      return t.finishedLooking;
    }
    case 'SCRY_DIG_DEEPER':
      return (t.scryDigDeeper || 'dug deeper (now {{count}} cards)').replace('{{count}}', String(data.newCount || '?'));
    case 'REVEAL_TOP_CARD':
      return <>{t.revealedCard.replace('{{card}}', '')} {cardInfo.name ? cardElement : t.topCard}</>;
    case 'REVEAL_HAND_CARD':
      return <>{t.revealedCard.replace('{{card}}', '')} {cardElement}</>;
    case 'REVEAL_FULL_HAND':
      return t.revealedFullHand;
    case 'SHUFFLE_DECK':
      return t.shuffledDeck;
    case 'SEARCH_DECK_START':
      return t.searchDeckStart || 'searched their deck';
    case 'SEARCH_DECK_TO_HAND':
      return t.searchDeckToHand || 'took a card from deck';
    case 'SEARCH_DECK_TO_HAND_REVEALED': {
      const cardInfo = getCardInfo(data);
      return (
        <>
          {(t.searchDeckToHandRevealed || 'took {{card}} from deck').split('{{card}}')[0]}
          <DuelCardReference cardId={cardInfo.cardId || ''} fallbackName={cardInfo.name} cardNames={cardInfo.cardNames} imageUrl={cardInfo.imageUrl} imageUrls={cardInfo.imageUrls} />
          {(t.searchDeckToHandRevealed || 'took {{card}} from deck').split('{{card}}')[1] || ''}
        </>
      );
    }
    case 'SEARCH_DECK_TO_BOARD': {
      const cardInfo = getCardInfo(data);
      return (
        <>
          {(t.searchDeckToBoard || 'played {{card}} from deck').split('{{card}}')[0]}
          <DuelCardReference cardId={cardInfo.cardId || ''} fallbackName={cardInfo.name} cardNames={cardInfo.cardNames} imageUrl={cardInfo.imageUrl} imageUrls={cardInfo.imageUrls} />
          {(t.searchDeckToBoard || 'played {{card}} from deck').split('{{card}}')[1] || ''}
        </>
      );
    }
    case 'SEARCH_DECK_TO_INK': {
      const isCurrentTurn = currentTurn === undefined || entry.turn === currentTurn;
      // Hide card info after the turn ends (ink zone privacy)
      if (!isCurrentTurn) {
        return (t.searchDeckToInk || 'inked {{card}} from deck').replace('{{card}}', t.aCard);
      }
      const cardInfo = getCardInfo(data);
      return (
        <>
          {(t.searchDeckToInk || 'inked {{card}} from deck').split('{{card}}')[0]}
          <DuelCardReference cardId={cardInfo.cardId || ''} fallbackName={cardInfo.name} cardNames={cardInfo.cardNames} imageUrl={cardInfo.imageUrl} imageUrls={cardInfo.imageUrls} />
          {(t.searchDeckToInk || 'inked {{card}} from deck').split('{{card}}')[1] || ''}
        </>
      );
    }
    case 'SEARCH_DECK_TO_INK_HIDDEN':
      return t.searchDeckToInkHidden || 'inked a card from deck (hidden)';
    case 'SEARCH_DECK_TO_DISCARD': {
      const cardInfo = getCardInfo(data);
      return (
        <>
          {(t.searchDeckToDiscard || 'discarded {{card}} from deck').split('{{card}}')[0]}
          <DuelCardReference cardId={cardInfo.cardId || ''} fallbackName={cardInfo.name} cardNames={cardInfo.cardNames} imageUrl={cardInfo.imageUrl} imageUrls={cardInfo.imageUrls} />
          {(t.searchDeckToDiscard || 'discarded {{card}} from deck').split('{{card}}')[1] || ''}
        </>
      );
    }
    case 'REVEAL_INK_CARDS':
      return t.revealedInk.replace('{{count}}', String(data.cardCount || 'all'));
    case 'NEXT_TURN':
      return t.startedTurn.replace('{{turn}}', String(data.turn || ''));
    case 'UPDATE_LORE': {
      const delta = data.delta as number;
      const newLore = data.newLore as number | undefined;
      const totalStr = newLore !== undefined ? String(newLore) : '?';
      return delta > 0
        ? t.gainedLore.replace('{{delta}}', String(delta)).replace('{{total}}', totalStr)
        : t.lostLore.replace('{{delta}}', String(Math.abs(delta))).replace('{{total}}', totalStr);
    }
    case 'ADD_MARKER': {
      const marker = data.marker as { type?: string; value?: number | string } | undefined;
      const markerType = marker?.type || data.markerType as string || 'a';
      const markerValue = marker?.value;
      if (markerType === 'color' && typeof markerValue === 'string' && markerValue.startsWith('#')) {
        // Split the translation at {{card}} placeholder
        const parts = t.addedColorMarker.split('{{card}}');
        return (
          <>
            {parts[0].replace('{{color}}', '')}
            <span style={{ color: markerValue }}>●</span>
            {' '}{cardElement}
            {parts[1] || ''}
          </>
        );
      }
      if (markerType === 'damage') {
        // Split the translation at {{card}} placeholder
        const parts = t.addedDamageMarker.split('{{card}}');
        return (
          <>
            {parts[0].replace('{{value}}', String(markerValue || 1))}
            {cardElement}
            {parts[1] || ''}
          </>
        );
      }
      const baseText = t.addedMarker.replace('{{type}}', markerType);
      const parts = baseText.split('{{card}}');
      return <>{parts[0]}{markerValue !== undefined ? `(${markerValue}) ` : ''}{cardElement}{parts[1] || ''}</>;
    }
    case 'REMOVE_MARKER': {
      const parts = t.removedMarker.split('{{card}}');
      return <>{parts[0]}{cardElement}{parts[1] || ''}</>;
    }
    case 'MODIFY_DAMAGE': {
      const delta = data.delta as number;
      const parts = t.modifiedDamage.split('{{card}}');
      const deltaStr = delta > 0 ? `+${delta}` : String(delta);
      return (
        <>
          {parts[0].replace('{{delta}}', deltaStr)}
          {cardElement}
          {parts[1] || ''}
        </>
      );
    }
    case 'SURRENDER':
      return t.surrendered;
    case 'DECLARE_VICTORY':
      return t.declaredVictory;
    case 'CONFIRM_VICTORY':
      return t.confirmedVictory;
    case 'REJECT_VICTORY':
      return t.rejectedVictory;
    case 'BOOST_FROM_DECK':
      return <>{t.boostedFromDeck.replace('{{card}}', '')} {cardElement} </>;
    case 'BOOST_FROM_HAND':
      return <>{t.boostedFromHand.replace('{{card}}', '')} {cardElement} </>;
    case 'BOOST_FROM_DISCARD':
      return <>{t.boostedFromDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'BOOST_FROM_BOARD': {
      // Get the boosted card info (the card that was moved under the target)
      const boostedCard = data.boostedCard as { cardId?: string; card?: { id?: string; fullName?: string; name?: string; imageUrl?: string; imageUrls?: Record<string, string> } } | undefined;
      const boostedCardElement = boostedCard?.card?.id || boostedCard?.cardId
        ? <DuelCardReference cardId={boostedCard?.card?.id || boostedCard?.cardId || ''} fallbackName={boostedCard?.card?.fullName || boostedCard?.card?.name || ''} imageUrl={boostedCard?.card?.imageUrl} imageUrls={boostedCard?.card?.imageUrls} />
        : boostedCard?.card?.name ? <em className="text-gray-300">{boostedCard.card.fullName || boostedCard.card.name}</em> : null;
      // Split the translation: "boosted {{card}} with {{boostCard}} from board"
      const boostParts = t.boostedFromBoard.split('{{card}}');
      const afterCard = boostParts[1]?.split('{{boostCard}}') || ['', ''];
      return <>{boostParts[0]}{cardElement}{afterCard[0]}{boostedCardElement}{afterCard[1] || ''}</>;
    }
    case 'REVEAL_STACKED_CARD': {
      // Get both stacked card and parent card info
      const stackedCard = data.stackedCard as { card?: { id?: string; fullName?: string; name?: string; imageUrl?: string; imageUrls?: Record<string, string> } } | undefined;
      const parentCard = data.parentCard as { card?: { id?: string; fullName?: string; name?: string; imageUrl?: string; imageUrls?: Record<string, string> } } | undefined;
      const stackedCardElement = stackedCard?.card?.id
        ? <DuelCardReference cardId={stackedCard.card.id} fallbackName={stackedCard.card.fullName || stackedCard.card.name || ''} imageUrl={stackedCard.card.imageUrl} imageUrls={stackedCard.card.imageUrls} />
        : stackedCard?.card?.name ? <em className="text-gray-300">{stackedCard.card.fullName || stackedCard.card.name}</em> : cardElement;
      const parentCardElement = parentCard?.card?.id
        ? <DuelCardReference cardId={parentCard.card.id} fallbackName={parentCard.card.fullName || parentCard.card.name || ''} imageUrl={parentCard.card.imageUrl} imageUrls={parentCard.card.imageUrls} />
        : parentCard?.card?.name ? <em className="text-gray-300">{parentCard.card.fullName || parentCard.card.name}</em> : t.aCard;
      // Split the translation: "revealed {{card}} under {{parentCard}}"
      const revealParts = t.revealedStacked.split('{{card}}');
      const afterCard = revealParts[1]?.split('{{parentCard}}') || ['', ''];
      return <>{revealParts[0]}{stackedCardElement}{afterCard[0]}{parentCardElement}{afterCard[1] || ''}</>;
    }
    case 'MOVE_STACKED_TO_HAND':
      return <>{t.movedStackedToHand.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_STACKED_TO_DISCARD':
      return <>{t.movedStackedToDiscard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_STACKED_TO_DECK': {
      const stackedPosition = data.position as string;
      const stackedDest = stackedPosition === 'top' ? t.topOfDeck : stackedPosition === 'bottom' ? t.bottomOfDeck : t.deck;
      return <>{t.movedStackedToDeck.replace('{{card}}', '').replace('{{dest}}', '')} {cardElement} {stackedDest}</>;
    }
    case 'MOVE_STACKED_TO_BOARD':
      return <>{t.playedStackedToBoard.replace('{{card}}', '')} {cardElement} </>;
    case 'MOVE_STACKED_TO_INK':
      return <>{t.inkedStacked.replace('{{card}}', '')} {cardElement}</>;
    case 'ALTER_FROM_HAND': {
      // Get both new card and altered card info
      const newCardId = (data.newCardId as string) || cardInfo.cardId;
      const newCardName = (data.newCardName as string) || cardInfo.name;
      const newCardImageUrl = (data.newCardImageUrl as string) || cardInfo.imageUrl;
      const newCardImageUrls = (data.newCardImageUrls as Record<string, string> | undefined) || cardInfo.imageUrls;
      const alteredCardId = data.alteredCardId as string | undefined;
      const alteredCardName = data.alteredCardName as string;
      const alteredCardImageUrl = data.alteredCardImageUrl as string | undefined;
      const alteredCardImageUrls = data.alteredCardImageUrls as Record<string, string> | undefined;
      const newCardElement = newCardId
        ? <DuelCardReference cardId={newCardId} fallbackName={newCardName} imageUrl={newCardImageUrl} imageUrls={newCardImageUrls} />
        : newCardName ? <em className="text-gray-300">{newCardName}</em> : t.aCard;
      const alteredCardElement = alteredCardId
        ? <DuelCardReference cardId={alteredCardId} fallbackName={alteredCardName} imageUrl={alteredCardImageUrl} imageUrls={alteredCardImageUrls} />
        : alteredCardName ? <em className="text-gray-300">{alteredCardName}</em> : t.aCard;
      // Split the translation: "altered {{oldCard}} with {{newCard}}"
      const parts = t.altered.split('{{oldCard}}');
      const afterOld = parts[1]?.split('{{newCard}}') || ['', ''];
      return <>{parts[0]}{alteredCardElement}{afterOld[0]}{newCardElement}{afterOld[1] || ''}</>;
    }
    case 'MOVE_TO_LOCATION': {
      const locationCardId = data.locationCardId as string | undefined;
      const locationName = data.locationName as string || 'location';
      const locationImageUrl = data.locationImageUrl as string | undefined;
      const locationImageUrls = data.locationImageUrls as Record<string, string> | undefined;
      const locationElement = locationCardId
        ? <DuelCardReference cardId={locationCardId} fallbackName={locationName} imageUrl={locationImageUrl} imageUrls={locationImageUrls} />
        : <em className="text-gray-300">{locationName}</em>;
      // Split the translation: "moved {{card}} to {{location}}"
      const moveParts = t.movedToLocation.split('{{card}}');
      const afterCard = moveParts[1]?.split('{{location}}') || ['', ''];
      return <>{moveParts[0]}{cardElement}{afterCard[0]}{locationElement}{afterCard[1] || ''}</>;
    }
    case 'LEAVE_LOCATION': {
      const leftLocationCardId = data.locationCardId as string | undefined;
      const leftLocationName = data.locationName as string || 'location';
      const leftLocationImageUrl = data.locationImageUrl as string | undefined;
      const leftLocationImageUrls = data.locationImageUrls as Record<string, string> | undefined;
      const leftLocationElement = leftLocationCardId
        ? <DuelCardReference cardId={leftLocationCardId} fallbackName={leftLocationName} imageUrl={leftLocationImageUrl} imageUrls={leftLocationImageUrls} />
        : <em className="text-gray-300">{leftLocationName}</em>;
      // Split the translation: "{{card}} left {{location}}"
      const leftParts = t.leftLocation.split('{{card}}');
      const afterLeftCard = leftParts[1]?.split('{{location}}') || ['', ''];
      return <>{leftParts[0]}{cardElement}{afterLeftCard[0]}{leftLocationElement}{afterLeftCard[1] || ''}</>;
    }
    case 'CHOOSE_OPPONENT_BOARD_CARDS': {
      return <>{t.targetedOpponentCard.replace('{{card}}', '')} {cardElement}</>;
    }
    case 'CHOOSE_OWN_BOARD_CARDS': {
      return <>{t.targetedOwnCard.replace('{{card}}', '')} {cardElement}</>;
    }
    default:
      return entry.actionType.toLowerCase().replace(/_/g, ' ');
  }
}

// Pre-game actions that shouldn't be shown in history
const HIDDEN_ACTIONS = new Set([
  'JOIN_ROOM',
  'SELECT_DECK',
  'READY',
  'DRAW_STARTING_HAND',
]);

export function DuelHistory({ entries, currentTurn, hostId, guestId }: DuelHistoryProps) {
  const { t } = useLanguage();

  // Filter out pre-game setup actions
  const filteredEntries = entries.filter(entry => !HIDDEN_ACTIONS.has(entry.actionType));

  // Group entries by turn, keeping newest first within each turn
  // entries are already newest-first (from [entry, ...prev] in addHistoryEntry)
  const groupedByTurn: Record<number, DuelHistoryEntry[]> = {};
  filteredEntries.forEach((entry) => {
    const turn = entry.turn;
    if (!groupedByTurn[turn]) {
      groupedByTurn[turn] = [];
    }
    // push maintains the order: newest first
    groupedByTurn[turn].push(entry);
  });

  const turns = Object.keys(groupedByTurn)
    .map(Number)
    .sort((a, b) => b - a);

  return (
    <div className="h-full overflow-y-auto p-4">
      {filteredEntries.length === 0 ? (
        <div className="text-center text-gray-500 text-sm py-8">
          {t.duel.history.noActions}
        </div>
      ) : (
        <div className="space-y-4">
          {turns.map((turn) => (
            <div key={turn}>
              <div className="bg-gray-800 py-1 mb-2">
                <span className="text-xs font-medium text-gray-400">
                  {turn === 0 ? t.duel.lobby.statusMulligan : t.duel.history.turn.replace('{{turn}}', String(turn))}
                </span>
              </div>
              <div className="space-y-2">
                {groupedByTurn[turn].map((entry) => {
                  const Icon = ACTION_ICONS[entry.actionType] || Play;
                  // Use red for damage markers (ADD_MARKER with marker.type === 'damage')
                  const isDamageMarker = entry.actionType === 'ADD_MARKER' &&
                    (entry.actionData?.marker as { type?: string } | undefined)?.type === 'damage';
                  const colorClass = isDamageMarker
                    ? 'text-red-400'
                    : (ACTION_COLORS[entry.actionType] || 'text-gray-400');

                  return (
                    <div key={entry.id} className="flex items-start gap-2 text-sm">
                      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${colorClass}`} />
                      <div className="flex-1 min-w-0">
                        <span className={`font-medium ${isDeletedUser(entry.player) ? 'italic' : ''} ${
                        entry.player.id === hostId ? 'text-amber' : entry.player.id === guestId ? 'text-blue-400' : 'text-purple-400'
                      }`}>
                          {getPlayerDisplayName(entry.player, t.duel.history.player, t.duel.lobby.deletedUser)}
                        </span>
                        <span className="text-gray-400 ml-1">
                          {formatAction(entry, t.duel.history, currentTurn)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
