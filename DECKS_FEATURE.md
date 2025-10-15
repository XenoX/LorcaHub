# 🃏 Documentation de la fonctionnalité Decks

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Fonctionnalités](#fonctionnalités)
4. [Backend - API](#backend---api)
5. [Frontend - Interface](#frontend---interface)
6. [Tests automatisés](#tests-automatisés)
7. [Base de données](#base-de-données)
8. [Validation des decks](#validation-des-decks)
9. [Gestion des permissions](#gestion-des-permissions)
10. [Comment utiliser](#comment-utiliser)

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
