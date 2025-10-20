# Game Simulator - Drag & Drop Implementation

## ✅ État actuel : IMPLÉMENTATION COMPLÈTE !

### ✅ Terminé

#### Phase 1 : Setup
- ✅ Installation @dnd-kit packages (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`)

#### Phase 2 : Types
- ✅ `simulator.types.ts` mis à jour :
  - Ajout zones : `board: CardInGame[]`, `inkZone: CardInGame[]`
  - Nouveaux types d'actions : `play_card`, `play_action_card`, `ink_card`, `return_from_board`, `return_from_ink`
  - Type `DragDropZone` pour identifier les zones

#### Phase 3 : Logique métier
- ✅ `gameSimulatorUtils.ts` :
  - `shouldGoToBoard(card)` : vérifie si CHARACTER/ITEM/LOCATION
  - `isActionCard(card)` : vérifie si ACTION

- ✅ `useGameSimulator.ts` :
  - État initial avec `board` et `inkZone`
  - Nouvelles actions :
    - `playCard()` : joue une carte (board ou animation ACTION)
    - `completeActionCard()` : termine animation ACTION → discard
    - `inkCard()` : encre une carte
    - `returnFromBoardToHand()` : board → main
    - `returnFromBoardToDeck()` : board → deck
    - `discardFromBoard()` : board → discard

#### Phase 4 : Composants créés
- ✅ `SimulatorDeckPile.tsx` : Pile avec 3 zones de drop (top/middle/bottom)
- ✅ `SimulatorDiscardPile.tsx` : Pile de défausse droppable
- ✅ `ActionCardAnimation.tsx` : Animation 0.5s pour cartes ACTION

### ✅ TOUTES LES PHASES COMPLÉTÉES

#### Phase 4 : Tous les composants créés
- ✅ **`SimulatorBoard.tsx`** : Zone droppable pour jouer les cartes, grille de cartes CHARACTER/ITEM/LOCATION draggables
- ✅ **`SimulatorInkZone.tsx`** : Zone droppable pour encrer, affichage empilé avec compteur, vue expandable
- ✅ **`SimulatorHand.tsx`** : Cartes draggables avec `useDraggable` de dnd-kit

#### Phase 5 : DndContext
- ✅ **`DeckSimulatorPage.tsx`** :
  - Wrapper `<DndContext>` de dnd-kit
  - Gérer `onDragEnd` pour router les drops :
    ```tsx
    const handleDragEnd = (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over) return;

      const card = findCardById(active.id);
      const zone = over.id as DragDropZone;

      // Router selon la zone
      switch(zone) {
        case 'board': actions.playCard(card); break;
        case 'inkZone': actions.inkCard(card); break;
        case 'discard': actions.discard(card); break;
        case 'deck_top': actions.returnToDeck(card, 'top'); break;
        // etc.
      }
    };
    ```

#### Phase 6 : Layout refonte
- ✅ **Nouveau layout `DeckSimulatorPage.tsx`** :
  ```
  ┌─────────────────────────────────────────┬──────────────┐
  │              SimulatorBoard             │  DeckPile    │
  │         (zone jouable droppable)        │              │
  │                                         │  DiscardPile │
  ├─────────────────────────────────────────┤              │
  │           SimulatorInkZone              │  Sidebar     │
  │         (zone d'encre droppable)        │  (onglets)   │
  ├─────────────────────────────────────────┤              │
  │          SimulatorControls              │              │
  ├─────────────────────────────────────────┤              │
  │            SimulatorHand                │              │
  │          (cartes draggables)            │              │
  └─────────────────────────────────────────┴──────────────┘
  ```

#### Phase 7 : Traductions
- ✅ Ajouté dans `fr.ts`, `en.ts`, `de.ts`, `it.ts` :
  - `board`, `emptyBoard`, `dropCardHere`
  - `inkZone`, `dropToInk`, `viewInkedCards`, `hide`
  - `dragToPlay`, `deckTop`, `deckBottom`, `deckRandom`

#### Phase 8 : CSS Animation
- ✅ Ajouté dans `tailwind.config.js` :
  - Animation `fadeInScale` pour les cartes ACTION (0.5s)

#### Phase 9 : Nettoyage
- ✅ Supprimé l'ancien `DeckSimulatorPageOld.tsx`
- ℹ️ Composants conservés pour compatibilité :
  - `SimulatorDeck.tsx`, `SimulatorDiscard.tsx` : utilisés dans SimulatorSidebar
  - `ReturnToDeckModal.tsx` : peut être utile pour fonctionnalités futures

#### Phase 10 : Tests
- ✅ `npx tsc --noEmit` : Aucune erreur de compilation !

## Notes techniques

### Utilisation de dnd-kit
```tsx
// Carte draggable
import { useDraggable } from '@dnd-kit/core';

const { attributes, listeners, setNodeRef } = useDraggable({
  id: card.instanceId,
  data: { card },
});

<div ref={setNodeRef} {...listeners} {...attributes}>
  <img src={card.card.imageUrl} />
</div>
```

```tsx
// Zone droppable
import { useDroppable } from '@dnd-kit/core';

const { setNodeRef, isOver } = useDroppable({
  id: 'board',
});

<div ref={setNodeRef} className={isOver ? 'highlight' : ''}>
  {/* contenu */}
</div>
```

### État de la compilation TypeScript
✅ Aucune erreur de compilation (vérifié)

## 🎉 Résumé Final

### Fonctionnalités implémentées

✅ **Drag & Drop complet** avec @dnd-kit :
- Glisser depuis la main vers le board (jouer)
- Glisser depuis la main vers la zone d'encre (encrer)
- Glisser depuis la main/board vers la défausse
- Glisser depuis le board vers le deck (3 positions : top/middle/bottom)
- Glisser depuis le board vers la main (via sidebar)

✅ **Zones de jeu** :
- Board : Affiche les cartes CHARACTER/ITEM/LOCATION jouées
- Ink Zone : Zone d'encre avec compteur et vue expandable
- Deck Pile : 3 zones de drop distinctes (dessus/milieu/dessous)
- Discard Pile : Pile de défausse visuelle
- Hand : Main draggable
- Sidebar : Onglets (Deck/Discard/History)

✅ **Logique de jeu** :
- Cartes ACTION : Animation 0.5s puis défausse automatique
- Cartes CHARACTER/ITEM/LOCATION : Vont sur le board
- Mulligan complet (keep/partial/all)
- Historique de toutes les actions
- Compteur de tours

✅ **Interface** :
- Layout immersif type "table de jeu"
- Animations fluides
- Feedback visuel au survol des zones
- Multilingue (FR/EN/DE/IT)

### Comment utiliser

1. Aller sur un deck : `/decks/:id`
2. Cliquer sur "Simuler une partie" dans le menu Actions
3. Choisir mulligan (Keep All / Mulligan Selected / Mulligan All)
4. Glisser-déposer les cartes entre les zones :
   - Main → Board : Jouer la carte
   - Main → Ink Zone : Encrer la carte
   - Main/Board → Discard : Défausser
   - Board → Deck (zones) : Retourner dans le deck
5. Utiliser les contrôles : Draw, Shuffle, Next Turn
6. Consulter l'historique dans la sidebar

## Décisions de design prises

- ✅ Bibliothèque : **@dnd-kit** (moderne, accessible, tactile)
- ✅ Animation ACTION : **0.5 secondes**
- ✅ Position deck : **Zones de drop distinctes** (top/middle/bottom)
- ✅ Affichage encre : **Cartes empilées** avec compteur
- ✅ États des cartes : **Plus tard** (pas dans cette version)

## Fichiers modifiés
- `src/types/simulator.types.ts`
- `src/utils/gameSimulatorUtils.ts`
- `src/hooks/useGameSimulator.ts`

## Fichiers créés
- `src/components/simulator/SimulatorBoard.tsx`
- `src/components/simulator/SimulatorInkZone.tsx`
- `src/components/simulator/SimulatorDeckPile.tsx`
- `src/components/simulator/SimulatorDiscardPile.tsx`
- `src/components/simulator/ActionCardAnimation.tsx`
- `src/pages/DeckSimulatorPage.tsx` (complètement refait)

## Améliorations futures possibles

### Court terme
- [ ] Ajouter action `returnHandToDeck()` pour remettre carte de la main dans le deck
- [ ] Permettre de cliquer sur les cartes du deck dans la sidebar pour les retourner
- [ ] Ajouter sons/effets sonores pour les actions
- [ ] Indicateur visuel du nombre d'encres disponibles

### Moyen terme
- [ ] États des cartes sur le board :
  - Rotation pour "exerted" (épuisé)
  - Compteurs de dégâts
  - Compteurs de lore
- [ ] Mode 2 joueurs (simulation d'adversaire)
- [ ] Statistiques de partie (nombre de pioches, cartes jouées, etc.)
- [ ] Sauvegarde/chargement d'une partie

### Long terme
- [ ] IA pour simuler un adversaire
- [ ] Replay de parties
- [ ] Partage de parties (URL)
- [ ] Mode "goldfish" avec scénarios prédéfinis
