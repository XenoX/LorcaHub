# 🃏 Documentation de la fonctionnalité Decks

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Fonctionnalités](#fonctionnalités)
4. [Backend - API](#backend---api)
5. [Frontend - Interface](#frontend---interface)
6. [Simulation de partie](#simulation-de-partie)
7. [Tests automatisés](#tests-automatisés)
8. [Base de données](#base-de-données)
9. [Validation des decks](#validation-des-decks)
10. [Gestion des permissions](#gestion-des-permissions)
11. [Comment utiliser](#comment-utiliser)

---

## Vue d'ensemble

La fonctionnalité **Decks** permet aux utilisateurs de créer, gérer et partager leurs decks Disney Lorcana. Le système supporte les formats CORE et INFINITY avec validation automatique des règles du jeu.

### Formats supportés
- 🎮 **CORE** - Format standard avec restrictions
- ♾️ **INFINITY** - Format étendu avec toutes les cartes

### Caractéristiques clés
- ✅ Validation automatique des decks (60 cartes, 4 max par carte, etc.)
- 🎨 Détection automatique des couleurs du deck
- 🏷️ Système d'archétypes (tags)
- 🔒 Decks privés et publics
- 👥 Accès non authentifié pour consultation
- 📊 Trois modes d'affichage (empilé, badge, liste)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                 │
├─────────────────────────────────────────────────────────────┤
│  DecksPage → DeckList → DeckCard                            │
│  DeckBuilderPage → DeckView → DeckEditor                    │
│  DeckFilters (colors, format, archetypes)                   │
│  AuthContext (optional authentication)                      │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTP/REST
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (Node.js + Express)               │
├─────────────────────────────────────────────────────────────┤
│  DeckRoutes → DeckService → DeckValidator                   │
│  Optional JWT Authentication                                │
└──────────────────┬──────────────────────────────────────────┘
                   │ Prisma ORM
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                DATABASE (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────┤
│  Decks + DeckCards + Cards (with relations)                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Fonctionnalités

### ✨ Gestion des decks

#### Création et édition
- **Création rapide** avec nom et format
- **Ajout de cartes** depuis la recherche
- **Modification des quantités** (1-4 par carte)
- **Détection automatique des couleurs** basée sur les cartes
- **Tags personnalisables** (Aggro, Control, Midrange, etc.)
- **Visibilité** (public/privé)

#### Consultation
- **Accès public** sans authentification
- **Trois modes d'affichage** :
  - 🔢 **Empilé** (stacked) - Cartes groupées par quantité
  - 🎫 **Badge** - Cartes individuelles avec badge de quantité
  - 📋 **Liste** - Vue tabulaire détaillée
- **Statistiques du deck** :
  - Nombre total de cartes
  - Courbe de mana
  - Distribution par type
  - Validité par format

#### Description du deck
- **Champ de description** optionnel
- **Markdown support** (gras, italique, listes, liens)
- **Lien YouTube** optionnel pour présenter le deck en vidéo
- **Affichage** dans la page de détail du deck
- **Modification** réservée au propriétaire

#### Actions disponibles
- 📤 **Exporter** (format texte, JSON, image, liens)
- 🔗 **Partager** (lien public, réseaux sociaux, image)
- 📋 **Dupliquer** (copie pour utilisateur authentifié)
- ✏️ **Modifier** (propriétaire uniquement)
- 🗑️ **Supprimer** (propriétaire uniquement)

### 🔍 Filtrage et recherche

#### Sur la page DecksPage
- **Onglets** :
  - 👤 **Mes decks** (authentifié uniquement)
  - 🌍 **Communauté** (decks publics)
- **Filtres** :
  - 🎨 **Couleurs** (Amber, Amethyst, Emerald, Ruby, Sapphire, Steel)
  - 🎮 **Format** (CORE, INFINITY)
  - 🏷️ **Tags/Archétypes** (Aggro, Control, Midrange, Combo, etc.)
- **Logique de filtrage** :
  - Couleurs : OR (au moins une couleur correspond)
  - Tags : OR (au moins un tag correspond)
  - Format : Exact match
  - Tous les filtres combinés : AND

### 🎨 Modes d'affichage

#### Mode Empilé (Stack)
```
┌─────────┐
│  Card   │ x2
│  Image  │
└─────────┘
```
- Cartes affichées une seule fois
- Quantité visible en bas à droite
- Mode par défaut

#### Mode Badge
```
┌─────┐ ┌─────┐
│Card │ │Card │
│ (2) │ │ (2) │
└─────┘ └─────┘
```
- Chaque carte affichée selon sa quantité
- Badge de quantité sur chaque exemplaire

#### Mode Liste
```
| Image | Nom        | Coût | Type | Qté |
|-------|------------|------|------|-----|
| 🖼️    | Mickey     | 3    | CHAR | 2   |
```
- Vue tabulaire détaillée
- Toutes les informations visibles

---

## Backend - API

### 📍 Endpoints

#### Routes publiques (pas d'authentification requise)

##### `GET /api/decks/public`
Récupère tous les decks publics.

**Query Parameters:**
```typescript
{
  format?: 'INFINITY' | 'CORE'
}
```

**Réponse:**
```typescript
Deck[] // Array de decks avec relations (user, deckCards)
```

**Exemple:**
```bash
GET /api/decks/public?format=CORE
```

##### `GET /api/decks/:id`
Récupère un deck par son ID (public, avec authentification optionnelle).

**Headers (optionnel):**
```
Authorization: Bearer <token>
```

**Réponse:**
```typescript
{
  id: string
  userId: string
  name: string
  format: 'INFINITY' | 'CORE'
  colors: string[]
  archetypes: string[]
  isValid: boolean
  isPublic: boolean
  createdAt: Date
  updatedAt: Date
  deckCards: DeckCard[]
  user: {
    id: string
    username: string
  }
}
```

**Notes:**
- Accessible sans authentification
- Si authentifié, vérifie la propriété pour fonctionnalités supplémentaires
- Retourne 404 si le deck n'existe pas ou est privé (et non propriétaire)

#### Routes authentifiées

##### `POST /api/decks`
Crée un nouveau deck.

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```typescript
{
  name: string           // 1-50 caractères
  format: 'INFINITY' | 'CORE'
  colors?: string[]      // Optionnel, défaut: []
  archetypes?: string[]  // Optionnel, défaut: []
  isPublic?: boolean     // Optionnel, défaut: false
}
```

**Réponse:**
```typescript
Deck // Deck créé avec id
```

**Exemple:**
```bash
POST /api/decks
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Aggro Ruby/Amber",
  "format": "INFINITY",
  "colors": ["Ruby", "Amber"],
  "archetypes": ["Aggro"],
  "isPublic": false
}
```

##### `GET /api/decks`
Récupère tous les decks de l'utilisateur connecté.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
```typescript
{
  format?: 'INFINITY' | 'CORE'
}
```

**Réponse:**
```typescript
Deck[] // Decks de l'utilisateur
```

##### `PATCH /api/decks/:id`
Met à jour un deck existant (propriétaire uniquement).

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```typescript
{
  name?: string
  colors?: string[]
  archetypes?: string[]
  isPublic?: boolean
}
```

**Réponse:**
```typescript
Deck // Deck mis à jour
```

**Note:** Le format ne peut pas être modifié après création.

##### `DELETE /api/decks/:id`
Supprime un deck (propriétaire uniquement).

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```typescript
{ success: true }
```

##### `POST /api/decks/:id/cards`
Ajoute une carte au deck.

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```typescript
{
  cardId: string
  quantity?: number  // 1-99, défaut: 1
}
```

**Réponse:**
```typescript
Deck // Deck mis à jour avec la nouvelle carte
```

**Notes:**
- Si la carte existe déjà, augmente la quantité
- Met à jour automatiquement `isValid` et `colors`

##### `DELETE /api/decks/:id/cards/:cardId`
Retire une carte du deck.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
```typescript
{
  quantity?: number  // Nombre à retirer, défaut: retire toutes
}
```

**Réponse:**
```typescript
Deck // Deck mis à jour sans la carte
```

##### `POST /api/decks/:id/duplicate`
Duplique un deck (accessible aux utilisateurs authentifiés).

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```typescript
Deck // Nouveau deck copié
```

**Notes:**
- Le nouveau deck appartient à l'utilisateur connecté
- Le nom est suffixé par " (copie)"
- Toutes les cartes sont copiées

##### `GET /api/decks/:id/validate`
Valide un deck et retourne les erreurs.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```typescript
{
  isValid: boolean
  errors: string[]
}
```

---

### 🔧 DeckService

Fichier: `backend/src/services/deck/DeckService.ts`

**Méthodes principales:**

```typescript
class DeckService {
  // Récupération
  static async getDeckById(deckId: string, userId?: string): Promise<Deck | null>
  static async getUserDecks(userId: string, format?: DeckFormat): Promise<Deck[]>
  static async getPublicDecks(format?: DeckFormat): Promise<Deck[]>

  // Création et modification
  static async createDeck(
    userId: string,
    name: string,
    format: DeckFormat,
    colors?: string[],
    archetypes?: string[],
    isPublic?: boolean
  ): Promise<Deck>

  static async updateDeck(
    deckId: string,
    name?: string,
    colors?: string[],
    archetypes?: string[],
    isPublic?: boolean
  ): Promise<Deck>

  static async deleteDeck(deckId: string, userId: string): Promise<void>

  // Gestion des cartes
  static async addCardToDeck(
    deckId: string,
    cardId: string,
    quantity: number
  ): Promise<void>

  static async removeCardFromDeck(
    deckId: string,
    cardId: string,
    quantity?: number
  ): Promise<void>

  // Actions
  static async duplicateDeck(deckId: string, userId: string): Promise<Deck>

  // Helpers privés
  private static async updateDeckColors(deckId: string): Promise<void>
  private static async updateDeckValidity(deckId: string): Promise<void>
}
```

**Logique métier:**

1. **Détection des couleurs** → Analyse automatique des cartes du deck
2. **Validation** → Appel à DeckValidator après chaque modification
3. **Permissions** → Vérification de propriété pour modifications
4. **Mise à jour auto** → `isValid` et `colors` recalculés automatiquement

---

### 🔧 DeckValidator

Fichier: `backend/src/services/deck/DeckValidator.ts`

**Méthodes principales:**

```typescript
class DeckValidator {
  // Validation principale
  static validateDeck(deck: DeckWithCards): boolean

  // Récupération des erreurs
  static getDeckValidationErrors(deck: DeckWithCards): string[]

  // Règles spécifiques
  private static validateTotalCards(deck: DeckWithCards): boolean
  private static validateCardQuantities(deck: DeckWithCards): boolean
  private static validateInkColors(deck: DeckWithCards): boolean
  private static validateFormat(deck: DeckWithCards): boolean
}
```

**Règles de validation:**

#### Règles communes (CORE et INFINITY)
1. **Total de 60 cartes exactement**
   - Calculé : `sum(quantity)` pour toutes les cartes
   - Erreur : "Deck must contain exactly 60 cards"

2. **Maximum 4 exemplaires par carte**
   - Exception : Cartes avec texte spécial (ex: "You can have any number")
   - Erreur : "Cannot have more than 4 copies of {cardName}"

3. **1 ou 2 couleurs d'encre maximum**
   - Compte les couleurs uniques parmi toutes les cartes
   - Les cartes bi-color comptent pour leurs 2 couleurs
   - Erreur : "Deck cannot have more than 2 ink colors"

#### Règles spécifiques au format

**CORE:**
- Cartes où `coreAllowed = true`
- Cartes non bannies (`coreBannedSince = null`)
- Erreur : "{cardName} is not allowed in CORE format"

**INFINITY:**
- Cartes où `infinityAllowed = true`
- Cartes non bannies (`infinityBannedSince = null`)
- Erreur : "{cardName} is not allowed in INFINITY format"

---

## Frontend - Interface

### 📦 Structure des composants

```
src/
├── pages/
│   ├── DecksPage.tsx           # Page liste de decks avec filtres
│   ├── DecksPage.test.tsx      # Tests (12 tests)
│   ├── DeckBuilderPage.tsx     # Page deck individuel
│   └── DeckBuilderPage.test.tsx # Tests (21 tests)
├── components/
│   └── decks/
│       ├── DeckCard.tsx        # Carte de deck dans la liste
│       ├── DeckList.tsx        # Grille de decks
│       └── DeckFilters.tsx     # Panneau de filtres
├── services/
│   └── deckService.ts          # Appels API
└── types/
    └── deck.types.ts           # Types TypeScript
```

---

### 🎨 DecksPage

Fichier: `frontend/src/pages/DecksPage.tsx`

**Responsabilités:**
- Affichage de la liste des decks (mes decks ou communauté)
- Système d'onglets (My decks / Community)
- Filtres (couleurs, format, tags)
- Gestion de l'authentification optionnelle

**État local:**
```typescript
const [activeTab, setActiveTab] = useState<'user' | 'community'>('community')
const [selectedColors, setSelectedColors] = useState<string[]>([])
const [selectedFormat, setSelectedFormat] = useState<DeckFormat | null>(null)
const [selectedTags, setSelectedTags] = useState<string[]>([])
```

**Hooks utilisés:**
- `useAuth` → Contexte d'authentification
- `useQuery` → Chargement des decks (userDecks / publicDecks)
- `useLanguage` → Traductions
- `useNavigate` → Navigation

**Filtrage côté client:**
```typescript
const filteredDecks = useMemo(() => {
  return decks.filter(deck => {
    // Filtre par couleurs (OR logic)
    if (selectedColors.length > 0) {
      const hasColor = selectedColors.some(color => deck.colors.includes(color))
      if (!hasColor) return false
    }

    // Filtre par format (exact match)
    if (selectedFormat && deck.format !== selectedFormat) {
      return false
    }

    // Filtre par tags (OR logic)
    if (selectedTags.length > 0) {
      const hasTag = selectedTags.some(tag => deck.archetypes.includes(tag))
      if (!hasTag) return false
    }

    return true
  })
}, [decks, selectedColors, selectedFormat, selectedTags])
```

**Features:**
- Création de deck (bouton "+" pour utilisateurs authentifiés)
- Filtres persistants dans l'état local
- Affichage du nombre de decks trouvés
- Message si aucun deck

---

### 🃏 DeckBuilderPage

Fichier: `frontend/src/pages/DeckBuilderPage.tsx`

**Responsabilités:**
- Affichage détaillé d'un deck
- Deux onglets : View / Edit (propriétaire uniquement)
- Trois modes d'affichage (stack, badge, list)
- Actions : Export, Share, Duplicate, Edit, Delete
- Gestion des permissions

**État local:**
```typescript
const [activeTab, setActiveTab] = useState<'view' | 'edit'>('view')
const [viewMode, setViewMode] = useState<'stack' | 'badge' | 'list'>('stack')
const [showActionsMenu, setShowActionsMenu] = useState(false)
```

**Hooks utilisés:**
- `useParams` → Récupération de l'ID du deck
- `useQuery` → Chargement du deck
- `useMutation` → Actions (duplicate, delete, etc.)
- `useAuth` → Vérification de propriété
- `useNavigate` → Redirection

**Permissions:**
```typescript
const isOwner = user?.id === deck?.userId
const canEdit = isOwner
const canDelete = isOwner
const canDuplicate = isAuthenticated
```

**Persistance des préférences:**
```typescript
// Sauvegarde du mode d'affichage dans localStorage
useEffect(() => {
  localStorage.setItem('deckViewMode', viewMode)
}, [viewMode])

// Chargement au montage
useEffect(() => {
  const savedViewMode = localStorage.getItem('deckViewMode')
  if (savedViewMode && ['stack', 'badge', 'list'].includes(savedViewMode)) {
    setViewMode(savedViewMode as 'stack' | 'badge' | 'list')
  }
}, [])
```

**Statistiques du deck:**
```typescript
const totalCards = deck.deckCards.reduce((sum, dc) => sum + dc.quantity, 0)
const uniqueCards = deck.deckCards.length

const cardsByType = deck.deckCards.reduce((acc, dc) => {
  const type = dc.card.type
  acc[type] = (acc[type] || 0) + dc.quantity
  return acc
}, {} as Record<CardType, number>)

const manaCurve = deck.deckCards.reduce((acc, dc) => {
  const cost = dc.card.cost
  acc[cost] = (acc[cost] || 0) + dc.quantity
  return acc
}, {} as Record<number, number>)
```

**Actions disponibles:**

| Action | Public | Authentifié | Propriétaire |
|--------|--------|-------------|--------------|
| Exporter | ✅ | ✅ | ✅ |
| Partager | ✅ | ✅ | ✅ |
| Dupliquer | ❌ | ✅ | ✅ |
| Modifier | ❌ | ❌ | ✅ |
| Supprimer | ❌ | ❌ | ✅ |

---

### 🎨 Composants visuels

#### DeckCard
Affichage d'un deck dans la grille.

**Props:**
```typescript
interface DeckCardProps {
  deck: Deck
  onClick: () => void
}
```

**Affichage:**
- Nom du deck
- Couleurs (icônes)
- Format (badge)
- Tags/Archétypes
- Validité (✅/❌)
- Auteur (nom d'utilisateur)
- Date de création

#### DeckFilters
Panneau de filtres pour la page DecksPage.

**Props:**
```typescript
interface DeckFiltersProps {
  selectedColors: string[]
  onColorChange: (colors: string[]) => void
  selectedFormat: DeckFormat | null
  onFormatChange: (format: DeckFormat | null) => void
  selectedTags: string[]
  onTagChange: (tags: string[]) => void
  onReset: () => void
}
```

**Sections:**
1. Couleurs (6 icônes cliquables)
2. Format (CORE / INFINITY / All)
3. Tags (liste dynamique depuis DECK_ARCHETYPES)
4. Bouton Reset

#### DeckView
Affichage des cartes du deck selon le mode.

**Props:**
```typescript
interface DeckViewProps {
  deck: Deck
  viewMode: 'stack' | 'badge' | 'list'
}
```

---

## Simulation de partie

### 🎮 Vue d'ensemble

Le **simulateur de jeu** permet de tester un deck en simulant une vraie partie de Disney Lorcana. Cette fonctionnalité aide les joueurs à :

- 🎲 **Tester la main de départ** - Simuler les 7 premières cartes
- 🔄 **Gérer le mulligan** - Décider quelles cartes renvoyer
- 📊 **Analyser les probabilités** - Calculer les chances de piocher chaque carte
- 🃏 **Jouer des cartes** - Simuler le déroulement d'une partie
- 📈 **Optimiser le deck** - Identifier les problèmes de construction

**Accès:** Disponible depuis la page de détail d'un deck via le bouton "Simuler une partie"

**URL:** `/simulator/:deckId`

---

### 🏗️ Architecture technique

```
┌─────────────────────────────────────────────────────────────┐
│                   DeckSimulatorPage                         │
│                  (Page principale)                          │
├─────────────────────────────────────────────────────────────┤
│  • useGameSimulator Hook → État du jeu                      │
│  • useDeckProbabilities Hook → Calcul probabilités          │
│  • DndContext → Drag & Drop de cartes                       │
└──────────────────┬──────────────────────────────────────────┘
                   │
    ┌──────────────┴────────────────┬─────────────────┐
    │                               │                 │
┌───▼────────────────┐   ┌──────────▼──────┐   ┌─────▼─────────┐
│ SimulatorPlayArea  │   │ SimulatorHand   │   │SimulatorSidebar│
│ (Board + Zones)    │   │ (Main)          │   │(Deck + Discard)│
└────────────────────┘   └─────────────────┘   └───────────────┘
         │
    ┌────┴────┬─────────┬──────────┬──────────┐
    │         │         │          │          │
 Board   InkZone  DeckPile  DiscardPile  Controls
```

**Composants clés:**

- `DeckSimulatorPage.tsx` → Page principale avec DnD
- `useGameSimulator.ts` → Hook principal de gestion d'état
- `gameSimulatorUtils.ts` → Logique métier (shuffle, mulligan, probas)
- `useDeckProbabilities.ts` → Calcul des probabilités en temps réel
- `SimulatorScryPanel.tsx` → Interface pour le "scry" (regarder le deck)

---

### 📊 État du jeu (GameSimulatorState)

Le simulateur maintient un état complet de la partie :

```typescript
interface GameSimulatorState {
  deck: CardInGame[]        // Cartes dans le deck (ordre important)
  hand: CardInGame[]        // Cartes en main
  board: CardInGame[]       // Cartes jouées (CHARACTER, ITEM, LOCATION)
  inkZone: CardInGame[]     // Cartes utilisées comme encre
  discard: CardInGame[]     // Défausse
  turnCounter: number       // Numéro du tour actuel
  history: GameAction[]     // Historique de toutes les actions
  phase: GamePhase          // Phase actuelle (starting/mulligan/playing)
  scryState: ScryState      // État du "scry" (null si inactif)
}
```

**CardInGame** - Chaque carte physique a un ID unique :

```typescript
interface CardInGame {
  instanceId: string        // ID unique de cette instance
  deckCardId: string        // Référence au DeckCard
  card: Card                // Données complètes de la carte
  isSeen?: boolean          // Carte vue (placée au-dessus du deck)
  isSeenBottom?: boolean    // Carte placée au fond du deck
}
```

---

### 🎯 Phases du jeu

#### 1. Starting Hand (Phase de départ)

**Modal:** `StartingHandModal.tsx`

Deux modes disponibles :

**🎲 Mode Classique (Classic)**
```typescript
// Tire 7 cartes aléatoires du dessus du deck
const hand = deck.slice(0, 7)
const remainingDeck = deck.slice(7)
```

**✋ Mode Manuel (Manual)**
```typescript
// L'utilisateur sélectionne manuellement 7 cartes parmi tout le deck
const hand = selectedCards // 7 cartes choisies
const remainingDeck = deck.filter(card => !isSelected(card))
```

**Utilité :** Le mode manuel permet de tester des scénarios spécifiques (ex: "que se passe-t-il si j'ai 3 cartes de coût 6 en main ?")

---

#### 2. Mulligan (Phase de mulligan)

**Modal:** `MulliganModal.tsx`

Trois options disponibles :

**✅ Garder (Keep)**
```typescript
// Conserve la main actuelle, passe en phase "playing"
phase = 'playing'
```

**🔄 Mulligan Partiel (Partial)**
```typescript
// Renvoie X cartes sélectionnées, pioche X nouvelles cartes
// Mélange les cartes renvoyées dans le deck
const cardsToMulligan = selectedCards
const { newHand, newDeck } = processMulligan(hand, deck, cardsToMulligan)
```

**🔁 Mulligan Complet (All)**
```typescript
// Renvoie toute la main (7 cartes), pioche 7 nouvelles
const { newHand, newDeck } = processMulligan(hand, deck, hand)
```

**Algorithme de mulligan :**
```typescript
function processMulligan(hand, deck, cardsToMulligan) {
  // 1. Retirer les cartes de la main
  const remainingHand = hand.filter(c => !cardsToMulligan.includes(c))

  // 2. Piocher de nouvelles cartes
  const drawnCards = deck.slice(0, cardsToMulligan.length)
  const remainingDeck = deck.slice(cardsToMulligan.length)

  // 3. Remettre les cartes mulligan dans le deck
  const deckWithMulliganed = [...remainingDeck, ...cardsToMulligan]

  // 4. Mélanger le deck
  const shuffledDeck = shuffleArray(deckWithMulliganed)

  // 5. Nouvelle main = cartes conservées + cartes piochées
  const newHand = [...remainingHand, ...drawnCards]

  return { newHand, newDeck: shuffledDeck }
}
```

---

#### 3. Playing (Phase de jeu)

**Interface:** `SimulatorPlayArea.tsx` + `SimulatorHand.tsx`

Actions disponibles pendant la partie.

---

### 🎴 Zones de jeu

#### 📚 Deck (Pioche)

**Composant:** `SimulatorDeckPile.tsx`

**Actions :**
- 🎯 **Piocher (Draw)** - Tire 1 carte du dessus
- 🔀 **Mélanger (Shuffle)** - Mélange tout le deck (reset isSeen flags)
- 🔍 **Scry** - Regarder les X premières cartes

**État :**
```typescript
deckCount: number // Nombre de cartes restantes
canDraw: boolean  // deck.length > 0
```

**Drag & Drop :**
- Accepte les cartes depuis : Main, Board
- Positions : Top, Middle (random), Bottom

---

#### ✋ Hand (Main)

**Composant:** `SimulatorHand.tsx`

**Actions :**
- 🎴 **Jouer (Play)** - Déplacer vers Board (CHARACTER/ITEM/LOCATION) ou Discard (ACTION)
- 💧 **Encrer (Ink)** - Déplacer vers Ink Zone
- 🗑️ **Défausser (Discard)** - Déplacer vers Discard
- 📚 **Renvoyer au deck** - Remettre dans le deck (top/middle/bottom)

**Affichage :**
```typescript
// Cartes affichées horizontalement avec DnD
hand.map(card => (
  <DraggableCard
    card={card}
    source="hand"
    onPlay={playCard}
    onInk={inkCard}
    onDiscard={discard}
  />
))
```

---

#### 🎭 Board (Terrain)

**Composant:** `SimulatorBoard.tsx`

**Cartes acceptées :**
- ✅ CHARACTER
- ✅ ITEM
- ✅ LOCATION
- ❌ ACTION (va directement à la défausse)

**Actions :**
- 👋 **Renvoyer en main** - Remettre dans la main
- 📚 **Renvoyer au deck** - Remettre dans le deck
- 🗑️ **Défausser** - Déplacer vers Discard
- 💧 **Encrer** - Déplacer vers Ink Zone

**Layout :**
```typescript
// Grille responsive de cartes
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
  {board.map(card => <BoardCard card={card} />)}
</div>
```

---

#### 💧 Ink Zone (Zone d'encre)

**Composant:** `SimulatorInkZone.tsx`

**Fonction :** Stocke les cartes utilisées comme ressource d'encre

**Sources :**
- Main → Ink (action "Ink a card")
- Board → Ink (effets spéciaux)

**Affichage :**
```typescript
// Compteur + pile de cartes retournées
<div>
  <div className="text-xl font-bold">{inkZone.length} 💧</div>
  {inkZone.slice(-5).map(card => <InkCard card={card} />)}
</div>
```

**Note :** Les cartes encrées ne peuvent généralement pas être récupérées (règle du jeu)

---

#### 🗑️ Discard (Défausse)

**Composant:** `SimulatorDiscardPile.tsx`

**Sources :**
- Main → Discard (action volontaire)
- Board → Discard (personnage défait)
- ACTION cards → Discard (après effet)

**Actions :**
- 👋 **Renvoyer en main** - Récupérer une carte (effets spéciaux)
- 📚 **Renvoyer au deck** - Replacer dans le deck (top/middle/bottom)

**Affichage :**
```typescript
// Pile avec dernière carte visible
<div className="relative">
  <div className="text-sm">Discard: {discard.length}</div>
  {discard.length > 0 && (
    <img src={discard[discard.length - 1].card.imageUrl} />
  )}
</div>
```

---

### 🎬 Actions disponibles

#### Piocher (Draw)

```typescript
const draw = () => {
  if (deck.length === 0) return

  const drawnCard = deck[0]
  setDeck(deck.slice(1))
  setHand([...hand, drawnCard])

  addHistory({
    type: 'draw',
    turn: turnCounter,
    translationKey: 'actionDraw',
    params: { cardName: getCardName(drawnCard, language) }
  })
}
```

---

#### Jouer une carte (Play)

```typescript
const playCard = (card: CardInGame) => {
  // Retirer de la main
  setHand(hand.filter(c => c.instanceId !== card.instanceId))

  if (shouldGoToBoard(card)) {
    // CHARACTER, ITEM, LOCATION → Board
    setBoard([...board, card])
  } else {
    // ACTION → Animation puis Discard
    setAnimatingCard(card)
    // (completeActionCard appelé après animation)
  }

  addHistory({
    type: 'play_card',
    turn: turnCounter,
    translationKey: 'actionPlayCard',
    params: { cardName: getCardName(card, language) }
  })
}
```

**Animation ACTION :**
```typescript
// Component: ActionCardAnimation.tsx
// Affiche la carte au centre de l'écran pendant 2 secondes
// Puis appelle onComplete() → carte va à la défausse
```

---

#### Encrer (Ink)

```typescript
const inkCard = (card: CardInGame) => {
  setHand(hand.filter(c => c.instanceId !== card.instanceId))
  setInkZone([...inkZone, card])

  addHistory({
    type: 'ink_card',
    turn: turnCounter,
    translationKey: 'actionInkCard',
    params: { cardName: getCardName(card, language) }
  })
}
```

---

#### Mélanger (Shuffle)

```typescript
const shuffle = () => {
  // Fisher-Yates shuffle + reset des flags isSeen/isSeenBottom
  const shuffled = shuffleArray(deck)
  setDeck(shuffled)

  addHistory({
    type: 'shuffle',
    turn: turnCounter,
    translationKey: 'detailShuffled'
  })
}
```

**Algorithme Fisher-Yates :**
```typescript
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]

  // Reset flags pour CardInGame
  for (let i = 0; i < shuffled.length; i++) {
    if (isCardInGame(shuffled[i])) {
      shuffled[i].isSeen = false
      shuffled[i].isSeenBottom = false
    }
  }

  // Shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled
}
```

---

#### Renvoyer au deck (Return to Deck)

```typescript
const returnToDeck = (card: CardInGame, position: DeckPosition) => {
  // Retirer de la défausse
  setDiscard(discard.filter(c => c.instanceId !== card.instanceId))

  let newDeck: CardInGame[]

  switch (position) {
    case 'top':
      // Marquer comme vue (isSeen: true)
      newDeck = [{ ...card, isSeen: true, isSeenBottom: false }, ...deck]
      break

    case 'bottom':
      // Marquer comme vue au fond (isSeenBottom: true)
      newDeck = [...deck, { ...card, isSeen: false, isSeenBottom: true }]
      break

    case 'random':
      // Position aléatoire, reset flags puis shuffle
      newDeck = shuffleArray([...deck, { ...card, isSeen: false, isSeenBottom: false }])
      break
  }

  setDeck(newDeck)
}
```

**Importance des flags :**
- `isSeen: true` → Le joueur sait que cette carte est au-dessus (100% de la piocher)
- `isSeenBottom: true` → Le joueur sait que cette carte est au fond (0% de la piocher bientôt)
- Les deux flags sont utilisés par le **calculateur de probabilités**

---

#### Passer au tour suivant (Next Turn)

```typescript
const nextTurn = () => {
  setTurnCounter(turnCounter + 1)

  addHistory({
    type: 'next_turn',
    turn: turnCounter + 1,
    translationKey: 'actionNextTurn',
    params: { count: turnCounter + 1 }
  })
}
```

---

### 🔍 Système Scry

**Composant:** `SimulatorScryPanel.tsx`

**Définition :** "Scry X" = Regarder les X premières cartes du deck, puis décider quoi en faire.

**Activation :**
```typescript
const startScry = (count: number) => {
  // Prendre X cartes du dessus
  const cardsToView = deck.slice(0, Math.min(count, deck.length))
  const remainingDeck = deck.slice(cardsToView.length)

  setScryState({
    isActive: true,
    viewedCards: cardsToView,  // Cartes à trier
    toHand: [],                // → Main
    toTop: [],                 // → Dessus du deck
    toBottom: [],              // → Fond du deck
  })

  setDeck(remainingDeck)
}
```

**Interface Scry :**
```
┌─────────────────────────────────────────────────────────┐
│                    Scry Panel                           │
├─────────────────────────────────────────────────────────┤
│  Viewed Cards (à trier)                                 │
│  ┌───┐ ┌───┐ ┌───┐                                      │
│  │ 🃏│ │ 🃏│ │ 🃏│  ← Drag vers zones ci-dessous        │
│  └───┘ └───┘ └───┘                                      │
│                                                          │
│  → To Hand (👋)                                          │
│  [Zone de drop]                                          │
│                                                          │
│  → To Top (⬆️) - Réorganiser l'ordre                     │
│  [Zone de drop avec réordonnancement]                    │
│                                                          │
│  → To Bottom (⬇️) - Réorganiser l'ordre                  │
│  [Zone de drop avec réordonnancement]                    │
│                                                          │
│  [Annuler]  [Confirmer]                                 │
└─────────────────────────────────────────────────────────┘
```

**Actions pendant Scry :**

1. **Déplacer une carte** (Drag & Drop)
```typescript
const moveScryCard = (card: CardInGame, destination: ScryDestination) => {
  // Retirer de toutes les zones
  // Ajouter à la zone de destination
  setScryState({
    ...scryState,
    viewedCards: viewedCards.filter(c => c !== card),
    [destination]: [...scryState[destination], card]
  })
}
```

2. **Réorganiser top/bottom** (Drag & Drop)
```typescript
const reorderScryZone = (zone: 'top' | 'bottom', cards: CardInGame[]) => {
  setScryState({
    ...scryState,
    [zone === 'top' ? 'toTop' : 'toBottom']: cards
  })
}
```

3. **Confirmer Scry**
```typescript
const completeScry = () => {
  const { toHand, toTop, toBottom } = scryState

  // Marquer les cartes du top comme vues
  const markedTop = toTop.map(c => ({ ...c, isSeen: true, isSeenBottom: false }))

  // Marquer les cartes du bottom comme vues au fond
  const markedBottom = toBottom.reverse().map(c => ({ ...c, isSeen: false, isSeenBottom: true }))

  // Reconstruire le deck: [top cards] + [deck existant] + [bottom cards]
  const newDeck = [...markedTop, ...deck, ...markedBottom]

  // Ajouter à la main
  const newHand = [...hand, ...toHand]

  setDeck(newDeck)
  setHand(newHand)
  setScryState(null)
}
```

4. **Annuler Scry**
```typescript
const cancelScry = () => {
  // Remettre toutes les cartes au-dessus du deck
  const allCards = [
    ...scryState.viewedCards,
    ...scryState.toHand,
    ...scryState.toTop,
    ...scryState.toBottom
  ]

  // Marquer toutes comme vues (le joueur les a vues)
  const markedCards = allCards.map(c => ({ ...c, isSeen: true, isSeenBottom: false }))

  setDeck([...markedCards, ...deck])
  setScryState(null)
}
```

**Cas d'usage :**
```
Scry 3 avec les cartes A, B, C

Décision :
- A → To Hand (récupérer immédiatement)
- B → To Top position 1 (piocher au prochain tour)
- C → To Bottom (ne pas la piocher maintenant)

Résultat :
- Hand: [...hand, A]
- Deck: [B (isSeen), ...oldDeck..., C (isSeenBottom)]
```

---

### 📊 Système de probabilités

**Hook:** `useDeckProbabilities.ts`

**Fonction :** Calculer en temps réel la probabilité de piocher chaque carte unique du deck.

**Calcul :**
```typescript
function calculateProbabilities(deck: CardInGame[]): CardProbability[] {
  // 1. Filtrer les cartes avec isSeenBottom (sauf si toutes sont bottom)
  const allBottom = deck.every(c => c.isSeenBottom === true)
  const cardsForProbability = allBottom
    ? deck
    : deck.filter(c => !c.isSeenBottom)

  // 2. Trouver combien de cartes au top sont marquées "isSeen"
  let seenTopCount = 0
  for (let i = 0; i < deck.length; i++) {
    if (deck[i].isSeen === true) seenTopCount++
    else break
  }

  // 3. Grouper par carte unique (globalId)
  const cardCounts = new Map<number, { card: Card, count: number }>()
  for (const card of cardsForProbability) {
    const existing = cardCounts.get(card.card.globalId)
    if (existing) {
      existing.count++
    } else {
      cardCounts.set(card.card.globalId, { card: card.card, count: 1 })
    }
  }

  // 4. Calculer les probabilités
  const total = cardsForProbability.length
  const probabilities: CardProbability[] = []

  for (const { card, count } of cardCounts.values()) {
    const isSeen = deck.slice(0, seenTopCount).some(c => c.card.globalId === card.globalId)

    if (isSeen) {
      // Carte au top visible → 100% + position de pioche
      const position = deck.findIndex(c => c.card.globalId === card.globalId) + 1
      probabilities.push({
        card,
        count,
        probability: 100,
        nextDrawPosition: position
      })
    } else if (seenTopCount > 0) {
      // Il y a des cartes vues au top, toutes les autres sont à 0%
      probabilities.push({
        card,
        count,
        probability: 0
      })
    } else {
      // Probabilité normale
      probabilities.push({
        card,
        count,
        probability: (count / total) * 100
      })
    }
  }

  // 5. Trier : cartes avec nextDrawPosition en premier, puis par probabilité décroissante
  return probabilities.sort((a, b) => {
    if (a.nextDrawPosition && b.nextDrawPosition) {
      return a.nextDrawPosition - b.nextDrawPosition
    }
    if (a.nextDrawPosition) return -1
    if (b.nextDrawPosition) return 1
    return b.probability - a.probability
  })
}
```

**Affichage :**
```typescript
// Component: SimulatorSidebar.tsx
{probabilities.map(prob => (
  <div className="flex items-center justify-between">
    <img src={prob.card.imageUrl} className="w-12" />
    <span>{prob.card.name}</span>
    <div>
      {prob.nextDrawPosition ? (
        <span className="text-green-500">
          Next draw #{prob.nextDrawPosition} (100%)
        </span>
      ) : (
        <span>{prob.probability.toFixed(1)}%</span>
      )}
    </div>
    <span className="text-gray-400">{prob.count}x in deck</span>
  </div>
))}
```

**Exemples :**

**Cas 1 : Deck normal (60 cartes, 4x de chaque carte unique)**
```
Carte A: 4/60 = 6.7%
Carte B: 4/60 = 6.7%
...
```

**Cas 2 : Après "Return to top" (carte A placée au-dessus)**
```
Carte A: 100% (Next draw #1) ← Marquée isSeen: true
Carte B: 0%
Carte C: 0%
... (toutes les autres à 0% car une carte est vue au top)
```

**Cas 3 : Après "Scry 3" → B au top, C au fond**
```
Carte B: 100% (Next draw #1) ← isSeen: true
Carte A: 3/57 = 5.3%
Carte C: 0% (au fond) ← isSeenBottom: true, exclue du calcul
```

**Cas 4 : Après avoir pioché la carte B**
```
Carte A: 3/56 = 5.4%
Carte D: 4/56 = 7.1%
Carte C: 0% (toujours au fond)
```

---

### 🖱️ Système Drag & Drop

**Library:** `@dnd-kit/core`

**Zones de drop :**
```typescript
type DragDropZone =
  | 'hand'          // Main
  | 'board'         // Terrain
  | 'inkZone'       // Zone d'encre
  | 'discard'       // Défausse
  | 'deck_top'      // Dessus du deck
  | 'deck_middle'   // Milieu (position aléatoire)
  | 'deck_bottom'   // Fond du deck
  | 'scry_viewed'   // Zone Scry: cartes à trier
  | 'scry_hand'     // Zone Scry: vers la main
  | 'scry_top'      // Zone Scry: vers le dessus
  | 'scry_bottom'   // Zone Scry: vers le fond
```

**Implémentation :**

```typescript
// 1. Contexte global
<DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
  {/* Tous les composants du simulateur */}
</DndContext>

// 2. Carte draggable
<Draggable id={`hand-${card.instanceId}`} data={{ source: 'hand' }}>
  <img src={card.card.imageUrl} />
</Draggable>

// 3. Zone droppable
<Droppable id="board">
  {/* Zone de drop pour le terrain */}
</Droppable>

// 4. Gestion du drop
const handleDragEnd = (event: DragEndEvent) => {
  const { active, over } = event

  const card = findCard(active.id)
  const sourceZone = active.data.current?.source
  const targetZone = over.id

  // Main → Board
  if (sourceZone === 'hand' && targetZone === 'board') {
    actions.playCard(card)
  }

  // Main → Ink
  if (sourceZone === 'hand' && targetZone === 'inkZone') {
    actions.inkCard(card)
  }

  // Hand → Discard
  if (sourceZone === 'hand' && targetZone === 'discard') {
    actions.discard(card)
  }

  // ... etc
}

// 5. Overlay pendant le drag
<DragOverlay>
  {draggingCard && (
    <img
      src={draggingCard.card.imageUrl}
      className="opacity-60 cursor-grabbing w-32"
    />
  )}
</DragOverlay>
```

**Matrice de compatibilité Drag & Drop :**

|  Source ↓ / Target →  | Board | Ink | Discard | Deck | Hand |
|-----------------------|-------|-----|---------|------|------|
| **Hand**              |  ✅   | ✅  |   ✅    |  ✅  |  -   |
| **Board**             |   -   | ✅  |   ✅    |  ✅  |  ✅  |
| **Discard**           |   -   |  -  |    -    |  ✅  |  ✅  |
| **Ink Zone**          |   -   |  -  |    -    |   -  |   -  |

---

### 📜 Historique des actions

**Component:** `HistoryPanel.tsx`

**Structure :**
```typescript
interface GameAction {
  type: GameActionType
  timestamp: Date
  turn: number
  translationKey: string  // Clé de traduction dans t.simulator
  params?: {
    count?: number
    cardName?: string
    position?: 'top' | 'bottom' | 'random'
  }
}
```

**Types d'actions :**
```typescript
type GameActionType =
  | 'draw'                    // Pioché 1 carte
  | 'discard'                 // Défaussé 1 carte
  | 'mulligan_keep'           // Gardé la main
  | 'mulligan_partial'        // Mulligan partiel (X cartes)
  | 'mulligan_all'            // Mulligan complet (7 cartes)
  | 'shuffle'                 // Mélangé le deck
  | 'return_to_deck_top'      // Renvoyé au-dessus du deck
  | 'return_to_deck_bottom'   // Renvoyé au fond du deck
  | 'return_to_deck_random'   // Renvoyé aléatoirement dans le deck
  | 'return_to_hand'          // Récupéré en main
  | 'next_turn'               // Passé au tour suivant
  | 'play_card'               // Joué une carte
  | 'play_action_card'        // Joué une carte ACTION
  | 'ink_card'                // Encré une carte
  | 'return_from_board'       // Renvoyé du terrain à la main
  | 'scry_start'              // Commencé un scry
  | 'scry_complete'           // Terminé un scry
```

**Affichage :**
```typescript
<div className="space-y-2 max-h-96 overflow-y-auto">
  {history.map((action, index) => (
    <div key={index} className="flex items-start gap-2 text-sm">
      <span className="text-gray-500">T{action.turn}</span>
      <span className="text-gray-400">
        {formatTime(action.timestamp)}
      </span>
      <span>
        {translateAction(action.translationKey, action.params)}
      </span>
    </div>
  ))}
</div>
```

**Exemple d'historique :**
```
T1  10:23:45  Drew 7 cards (Classic mode)
T1  10:23:52  Kept hand
T1  10:24:01  Played Mickey Mouse - Brave Little Tailor
T1  10:24:05  Inked Stitch - Rock Star
T2  10:24:10  Next turn (Turn 2)
T2  10:24:12  Drew 1 card
T2  10:24:18  Played Be Prepared (ACTION)
T2  10:24:25  Looking at top 3 cards (Scry 3)
T2  10:24:40  Completed scry (3 cards sorted)
```

**Utilité :**
- ⏮️ **Revoir les actions** passées
- 🐛 **Débugger** les problèmes de deck
- 📊 **Analyser** le déroulement de la partie
- 🎓 **Apprendre** de ses erreurs

---

### 🧪 Tests du simulateur

**Fichier:** `gameSimulatorUtils.test.ts`

**Couverture :**
```typescript
describe('gameSimulatorUtils', () => {
  describe('shuffleArray', () => {
    it('shuffles array randomly')
    it('resets isSeen and isSeenBottom flags')
    it('preserves array length')
  })

  describe('createDeckInstances', () => {
    it('creates unique instance for each card')
    it('respects quantity in DeckCard')
  })

  describe('processMulligan', () => {
    it('removes selected cards from hand')
    it('draws new cards from deck')
    it('shuffles mulliganed cards back into deck')
    it('handles mulligan all (7 cards)')
    it('handles partial mulligan (3 cards)')
  })

  describe('returnCardToDeck', () => {
    it('places card on top with isSeen: true')
    it('places card on bottom with isSeenBottom: true')
    it('shuffles when position is random')
  })

  describe('calculateProbabilities', () => {
    it('calculates correct probabilities for normal deck')
    it('shows 100% for cards marked isSeen at top')
    it('shows 0% for other cards when top cards are seen')
    it('excludes cards with isSeenBottom from calculation')
    it('handles all cards at bottom edge case')
    it('sorts by nextDrawPosition then probability')
  })

  describe('shouldGoToBoard', () => {
    it('returns true for CHARACTER')
    it('returns true for ITEM')
    it('returns true for LOCATION')
    it('returns false for ACTION')
  })
})
```

**Tests d'intégration :**
```typescript
describe('useGameSimulator', () => {
  it('initializes game in starting phase')
  it('completes starting hand in classic mode')
  it('completes starting hand in manual mode')
  it('processes mulligan keep')
  it('processes mulligan partial')
  it('processes mulligan all')
  it('draws card from deck')
  it('plays card to board (CHARACTER)')
  it('plays action card (animation flow)')
  it('inks card from hand')
  it('discards card from hand')
  it('shuffles deck')
  it('returns card to deck (top/bottom/random)')
  it('starts scry')
  it('moves cards in scry zones')
  it('completes scry with correct deck order')
  it('cancels scry')
  it('advances turn counter')
  it('resets game to starting phase')
})
```

**Commande pour lancer les tests :**
```bash
cd frontend
npm run test:run -- gameSimulatorUtils.test
```

---

### 🎨 Interface utilisateur

#### En-tête (SimulatorHeader)

```
┌─────────────────────────────────────────────────────────┐
│  ← Back    |    [Deck Name]    |    Turn: 3    | 🔄Reset│
└─────────────────────────────────────────────────────────┘
```

#### Zone de jeu principale

```
┌─────────────────────────────────────────────────────────┐
│                     PLAY AREA                           │
├─────────────────────────────────────────────────────────┤
│  Board (Terrain)                                        │
│  ┌───┐ ┌───┐ ┌───┐                                      │
│  │ 🃏│ │ 🃏│ │ 🃏│  ← CHARACTER/ITEM/LOCATION            │
│  └───┘ └───┘ └───┘                                      │
│                                                          │
│  Ink Zone: 5 💧    |    Deck: 45 📚    |    Discard: 8   │
│                                                          │
│  Controls: [Draw] [Shuffle] [Next Turn] [Scry]          │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                      HAND                               │
├─────────────────────────────────────────────────────────┤
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐                         │
│  │ 🃏│ │ 🃏│ │ 🃏│ │ 🃏│ │ 🃏│  ← Drag to play/ink/discard│
│  └───┘ └───┘ └───┘ └───┘ └───┘                         │
└─────────────────────────────────────────────────────────┘
```

#### Barre latérale (Sidebar)

```
┌─────────────────────────┐
│   DECK PROBABILITIES    │
├─────────────────────────┤
│ 🃏 Mickey (Next #1) 100%│
│ 🃏 Stitch      7.5%  3x │
│ 🃏 Elsa        5.2%  2x │
│ 🃏 Maleficent  2.1%  1x │
│ ...                     │
├─────────────────────────┤
│      DISCARD (8)        │
├─────────────────────────┤
│ 🃏 Last discarded card  │
│ [View all]              │
├─────────────────────────┤
│       HISTORY           │
├─────────────────────────┤
│ T3  Drew 1 card         │
│ T3  Played Mickey       │
│ T2  Inked Stitch        │
│ T2  Next turn           │
│ ...                     │
└─────────────────────────┘
```

---

### 🚀 Utilisation

#### Démarrer une simulation

1. Aller sur un deck (`/decks/:id`)
2. Cliquer sur "Simuler une partie"
3. Choisir le mode de main de départ :
   - **Classic** → 7 cartes aléatoires
   - **Manual** → Sélectionner 7 cartes spécifiques
4. Décider du mulligan
5. Commencer à jouer !

#### Actions courantes

**Piocher une carte :**
```
Cliquer sur le bouton "Draw" OU
Cliquer sur la pile "Deck"
```

**Jouer une carte :**
```
Glisser-déposer de la main vers le Board
OU
Cliquer sur la carte → Menu → "Play"
```

**Encrer une carte :**
```
Glisser-déposer de la main vers "Ink Zone"
OU
Cliquer sur la carte → Menu → "Ink"
```

**Mélanger le deck :**
```
Cliquer sur le bouton "Shuffle"
```

**Regarder le deck (Scry) :**
```
Cliquer sur "Scry" → Entrer le nombre de cartes
Organiser les cartes dans les zones
Confirmer
```

---

### 🎯 Cas d'usage

#### Tester la courbe de mana

**Objectif :** Vérifier si on a assez de cartes à faible coût pour jouer dès les premiers tours.

**Méthode :**
1. Lancer plusieurs simulations (5-10 parties)
2. Noter combien de cartes de coût 1-2 sont en main au tour 1
3. Si < 2 cartes jouables → Ajouter plus de cartes de faible coût

---

#### Optimiser le mulligan

**Objectif :** Savoir quelles cartes renvoyer en mulligan.

**Méthode :**
1. Mode **Classic** pour main aléatoire
2. Tester différentes décisions de mulligan
3. Comparer les mains résultantes
4. Identifier les patterns (ex: toujours mulligan les cartes de coût 6+)

---

#### Tester les combos

**Objectif :** Vérifier la probabilité d'avoir 2 cartes spécifiques ensemble.

**Méthode :**
1. Mode **Manual** pour forcer certaines cartes en main
2. Jouer les cartes dans l'ordre du combo
3. Utiliser les probabilités pour voir quand piocher la 2e carte

**Exemple :**
```
Combo : Mickey (coût 3) + Be Prepared (coût 2)

Tour 1: Mickey en main (manuel)
Tour 2: Probabilité de piocher Be Prepared = 4/53 = 7.5%
Tour 3: Probabilité = 4/52 = 7.7%
...
```

---

#### Analyser la consistance

**Objectif :** Vérifier si le deck fonctionne régulièrement.

**Méthode :**
1. Lancer 10 simulations en mode Classic
2. Noter :
   - Nombre de cartes jouables tour 1-3
   - Nombre de mulligan complets nécessaires
   - Tours où on manque d'encre
3. Si > 50% des parties nécessitent mulligan → Revoir la construction

---

### 📦 Architecture des fichiers

```
frontend/src/
├── pages/
│   └── DeckSimulatorPage.tsx          # Page principale (275 lignes)
├── hooks/
│   ├── useGameSimulator.ts            # Hook principal (782 lignes)
│   └── useDeckProbabilities.ts        # Calcul probabilités
├── utils/
│   ├── gameSimulatorUtils.ts          # Logique métier (309 lignes)
│   └── gameSimulatorUtils.test.ts     # Tests unitaires
├── components/simulator/
│   ├── SimulatorHeader.tsx            # En-tête avec reset
│   ├── SimulatorHand.tsx              # Affichage main
│   ├── SimulatorPlayArea.tsx          # Zone de jeu principale
│   ├── SimulatorBoard.tsx             # Terrain
│   ├── SimulatorInkZone.tsx           # Zone d'encre
│   ├── SimulatorDeckPile.tsx          # Pile deck
│   ├── SimulatorDiscardPile.tsx       # Pile défausse
│   ├── SimulatorControls.tsx          # Boutons actions
│   ├── SimulatorSidebar.tsx           # Barre latérale
│   ├── HistoryPanel.tsx               # Historique actions
│   ├── StartingHandModal.tsx          # Modal main de départ
│   ├── MulliganModal.tsx              # Modal mulligan
│   ├── SimulatorScryPanel.tsx         # Interface scry
│   ├── ActionCardAnimation.tsx        # Animation ACTION cards
│   └── ReturnToDeckModal.tsx          # Modal retour au deck
└── types/
    └── simulator.types.ts             # Types TypeScript (154 lignes)
```

**Total :** ~17 fichiers, ~2000 lignes de code

---

### 🔑 Points clés

✅ **Simulation réaliste**
- Fisher-Yates shuffle authentique
- Gestion complète des zones de jeu
- Respect des règles du jeu (ACTION → discard, etc.)

✅ **Calcul de probabilités précis**
- Prend en compte les cartes vues (scry, return to top)
- Exclut les cartes au fond du deck
- Affiche la position exacte de pioche pour les cartes connues

✅ **Interface intuitive**
- Drag & Drop pour toutes les actions
- Animations fluides (ACTION cards)
- Historique détaillé
- Probabilités en temps réel

✅ **Flexibilité**
- Mode Classic (aléatoire) OU Manuel (contrôlé)
- Mulligan partiel ou complet
- Scry avec réorganisation libre
- Return to deck (top/middle/bottom)

✅ **Pédagogique**
- Historique de toutes les actions
- Statistiques de probabilités
- Tests de scénarios spécifiques

---

## Tests automatisés

### 📊 Couverture

**Frontend:**
- ✅ **33 tests** passés
- `DeckBuilderPage.test.tsx` → 21 tests
- `DecksPage.test.tsx` → 12 tests

**Backend:**
- ✅ Tests de validation
- ✅ Tests de permissions
- ✅ Tests d'API

**Total: 33+ tests automatisés**

---

### 🧪 Framework de test

**Frontend:**
```json
{
  "test": "vitest",
  "framework": "Vitest 2.1.9",
  "environment": "jsdom",
  "library": "@testing-library/react"
}
```

---

### 🔬 Exemples de tests

#### DeckBuilderPage - Accès non authentifié

```typescript
describe('DeckBuilderPage - Unauthenticated Access', () => {
  it('should be accessible without authentication', async () => {
    (useAuth as any).mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      token: null,
    })

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument()
    })
  })

  it('should not show owner-only actions when not authenticated', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument()
    })

    const actionsButton = screen.getByRole('button', { name: /actions/i })
    await user.click(actionsButton)

    await waitFor(() => {
      // Should see public actions
      expect(screen.getByText('Exporter')).toBeInTheDocument()
      expect(screen.getByText('Partager')).toBeInTheDocument()

      // Should not see owner-only actions
      expect(screen.queryByText('Modifier')).not.toBeInTheDocument()
      expect(screen.queryByText('Supprimer')).not.toBeInTheDocument()
    })
  })
})
```

#### DecksPage - Filtres par tags

```typescript
describe('DecksPage - Tag Filters', () => {
  it('filters decks when a single tag is selected', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DecksPage />)

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' })
    await user.click(myDecksTab)

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument()
    })

    // Click on "Aggro" tag
    const aggroButton = screen.getByRole('button', { name: 'Aggro' })
    await user.click(aggroButton)

    await waitFor(() => {
      // Should show only Aggro deck
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument()

      // Should not show other decks
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument()
    })
  })
})
```

---

### ▶️ Commandes de test

```bash
# Frontend
cd frontend
npm run test                              # Mode watch
npm run test:run                          # Run once
npm run test:run -- DeckBuilderPage.test  # Test spécifique
npm run test:ui                           # Interface visuelle

# Backend
cd backend
npm run test                              # Mode watch
npm run test:run                          # Run once
```

---

## Base de données

### 📊 Modèle Prisma

Fichier: `backend/prisma/schema.prisma`

#### Table Deck

```prisma
model Deck {
  id          String      @id @default(cuid())
  userId      String
  name        String
  format      DeckFormat
  colors      String[]    @default([])
  archetypes  String[]    @default([])
  isValid     Boolean     @default(false)
  isPublic    Boolean     @default(false)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  // Relations
  user        User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  deckCards   DeckCard[]

  @@index([userId])
  @@index([format])
  @@index([isPublic])
}
```

#### Table DeckCard

```prisma
model DeckCard {
  id       String  @id @default(cuid())
  deckId   String
  cardId   String
  quantity Int     @default(1)

  // Relations
  deck     Deck    @relation(fields: [deckId], references: [id], onDelete: Cascade)
  card     Card    @relation(fields: [cardId], references: [id], onDelete: Restrict)

  @@unique([deckId, cardId])
  @@index([deckId])
}
```

#### Enum DeckFormat

```prisma
enum DeckFormat {
  INFINITY
  CORE
}
```

---

### 🔍 Index optimisés

```sql
-- Performance des requêtes
CREATE INDEX idx_decks_user ON Deck(userId);
CREATE INDEX idx_decks_format ON Deck(format);
CREATE INDEX idx_decks_public ON Deck(isPublic);
CREATE INDEX idx_deckCards_deck ON DeckCard(deckId);
CREATE UNIQUE INDEX idx_deckCards_deck_card ON DeckCard(deckId, cardId);
```

---

## Validation des decks

### Règles de validation

#### ✅ Règles communes (tous formats)

1. **Total de 60 cartes**
   ```typescript
   const totalCards = deckCards.reduce((sum, dc) => sum + dc.quantity, 0)
   if (totalCards !== 60) return false
   ```

2. **Maximum 4 exemplaires par carte**
   ```typescript
   const hasInvalidQuantity = deckCards.some(dc => dc.quantity > 4)
   if (hasInvalidQuantity) return false
   ```

3. **1 ou 2 couleurs d'encre**
   ```typescript
   const allColors = new Set<string>()
   deckCards.forEach(dc => {
     dc.card.colors.forEach(color => allColors.add(color))
   })
   if (allColors.size > 2) return false
   ```

#### 🎮 Règles CORE

- Cartes avec `coreAllowed = true`
- Cartes avec `coreBannedSince = null`

#### ♾️ Règles INFINITY

- Cartes avec `infinityAllowed = true`
- Cartes avec `infinityBannedSince = null`

---

### Messages d'erreur

```typescript
const ERROR_MESSAGES = {
  TOTAL_CARDS: 'Deck must contain exactly 60 cards',
  MAX_COPIES: 'Cannot have more than 4 copies of {cardName}',
  INK_COLORS: 'Deck cannot have more than 2 ink colors',
  FORMAT_CORE: '{cardName} is not allowed in CORE format',
  FORMAT_INFINITY: '{cardName} is not allowed in INFINITY format',
}
```

---

## Gestion des permissions

### Niveaux d'accès

#### 🌍 Public (non authentifié)
- ✅ Consulter les decks publics
- ✅ Voir les détails d'un deck public
- ✅ Exporter un deck public
- ✅ Partager le lien d'un deck public
- ❌ Créer un deck
- ❌ Dupliquer un deck
- ❌ Modifier un deck
- ❌ Supprimer un deck

#### 👤 Authentifié (non propriétaire)
- ✅ Tout ce que Public peut faire
- ✅ Créer ses propres decks
- ✅ Dupliquer les decks des autres
- ✅ Gérer ses propres decks
- ❌ Modifier les decks des autres
- ❌ Supprimer les decks des autres

#### 👑 Propriétaire
- ✅ Tout ce qu'Authentifié peut faire
- ✅ Modifier son deck
- ✅ Supprimer son deck
- ✅ Changer la visibilité (public/privé)

---

### Implémentation backend

```typescript
// Route publique avec auth optionnelle
router.get('/:id', async (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  let userId: string | undefined

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
      userId = decoded.userId
    } catch (e) {
      // Continue sans userId
    }
  }

  const deck = await DeckService.getDeckById(id, userId)
  // ...
})

// Routes protégées
router.use(authenticate) // Toutes les routes après nécessitent auth

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  // Vérification de propriété
  const deck = await DeckService.getDeckById(id, req.userId)
  if (!deck) return res.status(404).json({ error: 'Deck not found' })

  // Modification autorisée car deck appartient à l'utilisateur
})
```

---

### Implémentation frontend

```typescript
// Vérification de propriété
const { user, isAuthenticated } = useAuth()
const isOwner = user?.id === deck?.userId

// Affichage conditionnel
{isOwner && (
  <button onClick={handleEdit}>Modifier</button>
)}

{isAuthenticated && !isOwner && (
  <button onClick={handleDuplicate}>Dupliquer</button>
)}

// Toujours visible
<button onClick={handleExport}>Exporter</button>
<button onClick={handleShare}>Partager</button>
```

---

## Comment utiliser

### 🚀 Démarrage

**1. Backend:**
```bash
cd backend

# Installation
npm install

# Migration Prisma
npx prisma migrate deploy

# Démarrer le serveur
npm run dev
```

**2. Frontend:**
```bash
cd frontend

# Installation
npm install

# Démarrer Vite
npm run dev
```

**3. Accéder à l'application:**
```
http://localhost:5173/decks
```

---

### 📝 Créer un deck

**Via l'interface:**
1. Aller sur `/decks`
2. Cliquer sur le bouton "+" (authentification requise)
3. Remplir le formulaire :
   - Nom du deck
   - Format (CORE ou INFINITY)
   - Visibilité (Public/Privé)
4. Cliquer sur "Créer"

**Via l'API:**
```bash
curl -X POST http://localhost:3000/api/decks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Mon deck Aggro",
    "format": "INFINITY",
    "isPublic": false
  }'
```

---

### ➕ Ajouter des cartes

**Via l'interface:**
1. Ouvrir le deck (`/decks/:id`)
2. Aller dans l'onglet "Edit"
3. Rechercher une carte
4. Cliquer sur "+" pour l'ajouter
5. Modifier la quantité si nécessaire

**Via l'API:**
```bash
curl -X POST http://localhost:3000/api/decks/:deckId/cards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "cardId": "card-id-here",
    "quantity": 2
  }'
```

---

### 🔍 Rechercher des decks

**Via l'interface:**
1. Aller sur `/decks`
2. Utiliser les filtres :
   - Onglet "Communauté" pour les decks publics
   - Onglet "Mes decks" pour vos decks (authentifié)
   - Filtrer par couleur, format, tags

**Via l'API:**
```bash
# Decks publics
curl http://localhost:3000/api/decks/public?format=CORE

# Mes decks
curl http://localhost:3000/api/decks \
  -H "Authorization: Bearer <token>"
```

---

### 📤 Exporter un deck

**Formats disponibles:**
- 📝 **Texte simple** (liste)
- 🎮 **DreamBorn** (format d'import)
- 🔗 **JSON** (données brutes)

**Exemple de format texte:**
```
Mon deck Aggro (INFINITY)
60 cards

2x Mickey Mouse - Brave Little Tailor (TFC 001)
4x Stitch - Rock Star (ROF 123)
...
```

---

### 🔄 Dupliquer un deck

**Via l'interface:**
1. Ouvrir un deck (`/decks/:id`)
2. Cliquer sur "Actions"
3. Sélectionner "Dupliquer"
4. Le nouveau deck est créé avec le suffixe " (copie)"

**Via l'API:**
```bash
curl -X POST http://localhost:3000/api/decks/:deckId/duplicate \
  -H "Authorization: Bearer <token>"
```

---

## 🎯 Points forts

### ✅ Accessibilité
- **Consultation publique** sans authentification
- **Partage facile** via URL
- **Interface intuitive** et responsive

### ✅ Validation
- **Automatique** à chaque modification
- **Règles du jeu** respectées (CORE/INFINITY)
- **Feedback immédiat** sur les erreurs

### ✅ Performance
- **Requêtes optimisées** avec index PostgreSQL
- **React Query** pour mise en cache
- **Chargement rapide** des decks

### ✅ UX/UI
- **3 modes d'affichage** pour tous les goûts
- **Filtres puissants** (couleurs, format, tags)
- **Statistiques détaillées** du deck
- **Persistance** des préférences (localStorage)

### ✅ Sécurité
- **Permissions granulaires** (public, auth, owner)
- **JWT authentication** optionnelle
- **Validation côté serveur** pour toutes les actions

---

## 📚 Ressources

### Fichiers clés

**Backend:**
- `backend/src/routes/decks.routes.ts` → Routes API
- `backend/src/services/deck/DeckService.ts` → Logique métier
- `backend/src/services/deck/DeckValidator.ts` → Validation des règles

**Frontend:**
- `frontend/src/pages/DecksPage.tsx` → Liste de decks
- `frontend/src/pages/DeckBuilderPage.tsx` → Détail d'un deck
- `frontend/src/services/deckService.ts` → Appels API
- `frontend/src/types/deck.types.ts` → Types TypeScript

**Tests:**
- `frontend/src/pages/DecksPage.test.tsx` → 12 tests
- `frontend/src/pages/DeckBuilderPage.test.tsx` → 21 tests

---

## 🐛 Dépannage

### Problème: Deck invalide sans raison apparente

**Solution:**
```bash
# Vérifier les règles de validation
curl http://localhost:3000/api/decks/:deckId/validate \
  -H "Authorization: Bearer <token>"
```

### Problème: Impossible de modifier un deck

**Vérifier:**
1. Vous êtes authentifié
2. Vous êtes le propriétaire du deck
3. Le token JWT est valide

### Problème: Deck public non visible

**Vérifier:**
1. Le champ `isPublic` est à `true`
2. Le deck existe dans la base de données
3. L'API `/api/decks/public` retourne bien le deck

---

## 📝 Changelog

### Version actuelle (2025-01-13)

✅ **Fonctionnalités:**
- Création et gestion de decks (CORE/INFINITY)
- Validation automatique des règles du jeu
- 3 modes d'affichage (stack, badge, list)
- Système de filtres (couleurs, format, tags)
- Accès public sans authentification
- Actions : Export, Share, Duplicate, Edit, Delete
- Détection automatique des couleurs du deck
- Statistiques détaillées (courbe de mana, types, etc.)

✅ **Tests:**
- 33 tests automatisés (frontend)
- Tests d'accès non authentifié
- Tests de filtres et permissions
- Couverture des cas limites

✅ **Permissions:**
- Consultation publique des decks publics
- Actions réservées aux utilisateurs authentifiés
- Modification/suppression réservée au propriétaire
- JWT optionnel pour consultation

✅ **Qualité:**
- TypeScript strict
- Code modulaire et réutilisable
- Documentation complète
- Architecture découplée

---

**🎉 Fonctionnalité complète et production-ready !**
