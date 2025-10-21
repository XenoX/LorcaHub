# 🎴 Documentation de la fonctionnalité Cartes

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Fonctionnalités](#fonctionnalités)
4. [Filtres disponibles](#filtres-disponibles)
5. [Backend - API](#backend---api)
6. [Frontend - Interface](#frontend---interface)
7. [Tests automatisés](#tests-automatisés)
8. [Internationalisation (i18n)](#internationalisation-i18n)
9. [Base de données](#base-de-données)
10. [Comment utiliser](#comment-utiliser)

---

## Vue d'ensemble

La fonctionnalité **Cartes** permet aux utilisateurs d'explorer l'intégralité de la collection Disney Lorcana avec un système de filtrage avancé et une interface moderne. Les cartes sont importées depuis l'API publique [lorcanajson.org](https://lorcanajson.org) et stockées dans une base de données PostgreSQL avec support multilingue.

### Langues supportées
- 🇫🇷 Français
- 🇬🇧 Anglais
- 🇩🇪 Allemand
- 🇮🇹 Italien

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                 │
├─────────────────────────────────────────────────────────────┤
│  CardList → CardFilters → CardItem                          │
│  ColorIcon, RarityIcon, InkCost                             │
│  LanguageContext (i18n)                                     │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTP/REST
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (Node.js + Express)               │
├─────────────────────────────────────────────────────────────┤
│  CardRoutes → CardService                                   │
│  Redis Cache (1h TTL)                                       │
└──────────────────┬──────────────────────────────────────────┘
                   │ Prisma ORM
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                DATABASE (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────┤
│  Cards + Translations (EN, FR, DE, IT)                      │
└─────────────────────────────────────────────────────────────┘
```

---

## Fonctionnalités

### ✨ Affichage des cartes
- **Grille responsive** avec cartes cliquables
- **Modal détaillé** au clic sur une carte
- **Scroll infini** avec bouton "Charger plus"
- **Compteur de résultats** en temps réel
- **Images haute qualité** avec lazy loading

### 🔍 Filtrage avancé
- **Recherche textuelle** (nom, texte de carte)
- **20+ critères de filtrage** (voir section dédiée)
- **Filtres combinables** (logique AND/OR)
- **Reset rapide** des filtres
- **État persistant** dans l'URL

### 🌐 Multilingue
- **Traductions complètes** des cartes
- **Fallback automatique** vers l'anglais
- **Interface traduite** (filtres, labels, messages)
- **Icônes avec tooltips localisés**

### ⚡ Performance
- **Cache Redis** (1h TTL) pour les requêtes fréquentes
- **Pagination côté serveur** (50 cartes/page)
- **Index PostgreSQL** optimisés
- **Memoization** des composants React

---

## Filtres disponibles

### 📝 Recherche textuelle
```typescript
query?: string  // Recherche dans nom, fullName, text
```

### 🎨 Couleurs (OR logic)
```typescript
colors?: string[]  // ['Amber', 'Ruby', 'Sapphire', 'Steel', 'Emerald', 'Amethyst']
```
- Sélection multiple
- Une carte avec **au moins une** des couleurs sélectionnées est affichée

### 🎭 Types de cartes
```typescript
types?: CardType[]  // ['CHARACTER', 'ACTION', 'ITEM', 'LOCATION']
includeSongs?: boolean  // Inclure les chansons (ACTION + subtype Song)
```

### 💎 Raretés
```typescript
rarities?: CardRarity[]
// ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'ENCHANTED', 'ICONIC', 'SPECIAL']
```

### 💧 Coût d'encre
```typescript
costs?: number[]  // [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10+]
inkwell?: boolean  // true = encrable, false = non encrable
```

### 📊 Statistiques numériques
```typescript
// Force (Strength)
strengthOperator?: 'min' | 'max' | 'equal'
strengthValue?: number

// Volonté (Willpower)
willpowerOperator?: 'min' | 'max' | 'equal'
willpowerValue?: number

// Lore
loreOperator?: 'min' | 'max' | 'equal'
loreValue?: number
```

**Exemples:**
- `strengthOperator: 'min', strengthValue: 5` → Force ≥ 5
- `willpowerOperator: 'max', willpowerValue: 3` → Volonté ≤ 3
- `loreOperator: 'equal', loreValue: 2` → Lore = 2

### 🎮 Formats de jeu
```typescript
format?: 'CORE' | 'INFINITY'
```

### 📦 Sets et sous-types
```typescript
setCodes?: string[]  // ['TFC', 'ROF', 'ITI', etc.]
subtypes?: string[]  // ['Hero', 'Villain', 'Prince', etc.]
```

### 📄 Pagination
```typescript
limit?: number   // Défaut: 50
offset?: number  // Défaut: 0
```

---

## Backend - API

### 📍 Endpoints

#### `GET /api/cards/search`
Recherche et filtrage des cartes.

**Query Parameters:**
```typescript
{
  query?: string
  language?: string
  color?: string | string[]
  type?: string | string[]
  rarity?: string | string[]
  cost?: number | number[]
  inkwell?: boolean
  setCode?: string | string[]
  subtype?: string | string[]
  includeSongs?: boolean
  format?: 'INFINITY' | 'CORE'
  strengthOperator?: 'min' | 'max' | 'equal'
  strengthValue?: number
  willpowerOperator?: 'min' | 'max' | 'equal'
  willpowerValue?: number
  loreOperator?: 'min' | 'max' | 'equal'
  loreValue?: number
  limit?: number
  offset?: number
}
```

**Réponse:**
```typescript
{
  cards: Card[]
  total: number
  limit: number
  offset: number
}
```

**Exemples:**
```bash
# Recherche simple
GET /api/cards/search?query=Mickey&language=fr

# Filtres combinés
GET /api/cards/search?color=Amber&color=Ruby&type=CHARACTER&rarity=LEGENDARY&limit=20

# Stats numériques
GET /api/cards/search?strengthOperator=min&strengthValue=5&loreOperator=equal&loreValue=2
```

#### `GET /api/cards/:id`
Récupère une carte par son ID.

**Réponse:**
```typescript
Card
```

#### `GET /api/cards`
Récupère toutes les cartes (avec pagination recommandée).

---

### 🔧 CardService

Fichier: `backend/src/services/cards/CardService.ts`

**Méthodes principales:**

```typescript
class CardService {
  // Recherche avec filtres
  static async searchCards(params: CardSearchParams): Promise<CardSearchResponse>

  // Récupération par ID (avec cache Redis)
  static async getCardById(cardId: string, language: string): Promise<Card | null>

  // Toutes les cartes
  static async getAllCards(language: string): Promise<Card[]>

  // Helper privé pour filtres numériques
  private static buildNumericFilter(operator: 'min' | 'max' | 'equal', value: number)
}
```

**Logique de filtrage:**

1. **Filtres couleurs** → OR logic avec `colors: { has: color }`
2. **Filtres types** → IN clause
3. **Chansons** → Cas spécial `type: ACTION AND subtypes: { has: 'Song' }`
4. **Stats numériques** → `gte` (min), `lte` (max), `equals` (equal)
5. **Recherche texte** → `contains` insensible à la casse dans traductions
6. **Priorité langues** → Langue demandée > Fallback anglais

**Cache Redis:**
- Clé: `card:{id}:{language}`
- TTL: 3600 secondes (1 heure)
- Invalidation automatique

---

## Frontend - Interface

### 📦 Structure des composants

```
src/components/cards/
├── CardList.tsx           # Page principale avec grille et modal
├── CardFilters.tsx        # Panneau de filtres (collapsible)
├── CardItem.tsx           # Carte individuelle dans la grille
├── ColorIcon.tsx          # Icône de couleur avec tooltip i18n
├── RarityIcon.tsx         # Icône de rareté avec tooltip i18n
├── InkCost.tsx            # Affichage du coût d'encre
└── [tests]                # Fichiers .test.tsx
```

### 🎨 CardList.tsx

**Responsabilités:**
- Gestion de l'état des filtres
- Appel API avec `useQuery` (React Query)
- Affichage de la grille de cartes
- Modal détaillé
- Scroll infini

**État local:**
```typescript
const [filters, setFilters] = useState<CardFilters>(initialFilters)
const [selectedCard, setSelectedCard] = useState<Card | null>(null)
```

**Hooks utilisés:**
- `useQuery` → Chargement des cartes
- `useLanguage` → Contexte i18n
- `useState` → État local
- `useMemo` → Optimisation

### 🔍 CardFilters.tsx

**Organisation:**
1. **Header** → Titre + Reset + Toggle expand/collapse
2. **Recherche texte** → Input avec placeholder traduit
3. **Couleurs + Raretés** → Grid 2 colonnes avec icônes
4. **Coûts + Encrable** → Sélection visuelle avec icônes
5. **Types + Format** → Boutons avec états actifs
6. **Stats numériques** → 3 colonnes (Strength, Willpower, Lore)

**Props:**
```typescript
interface CardFiltersProps {
  filters: CardFilters
  onChange: (filters: CardFilters) => void
  onReset: () => void
}
```

**Features:**
- Collapsible (bouton ▲/▼)
- Design moderne avec gradients
- Icônes interactives
- Animations hover et scale

### 🃏 CardItem.tsx

**Affichage:**
- Image de la carte
- Hover effect (scale + shadow)
- Click handler pour ouvrir le modal
- Badge rareté (coin supérieur droit)

**Props:**
```typescript
interface CardItemProps {
  card: Card
  onClick: () => void
}
```

### 🎨 ColorIcon.tsx & RarityIcon.tsx

**Fonctionnalités:**
- Affichage d'icônes SVG/PNG
- Tailles: `sm`, `md`, `lg`
- Tooltips traduits (alt + title)
- Support i18n avec hook `useLanguage`

**Mapping des icônes:**
```typescript
// ColorIcon
const COLOR_ICONS = {
  Amber: amberIcon,
  Amethyst: amethystIcon,
  Emerald: emeraldIcon,
  Ruby: rubyIcon,
  Sapphire: sapphireIcon,
  Steel: steelIcon,
}

// RarityIcon
const RARITY_ICONS = {
  COMMON: commonIcon,
  UNCOMMON: uncommonIcon,
  RARE: rareIcon,
  SUPER_RARE: superRareIcon,
  LEGENDARY: legendaryIcon,
  ENCHANTED: enchantedIcon,
  ICONIC: iconicIcon,
  SPECIAL: specialIcon,
}
```

---

## Tests automatisés

### 📊 Couverture

**Backend:**
- ✅ **81 tests** passés
- `CardService.test.ts` → 45 tests
- `importCards.test.ts` → 36 tests

**Frontend:**
- ✅ **82 tests** passés
- `CardList.test.tsx` → 12 tests
- `CardFilters.test.tsx` → 12 tests
- `CardItem.test.tsx` → 6 tests
- `ColorIcon.test.tsx` → 18 tests
- `RarityIcon.test.tsx` → 16 tests
- `InkCost.test.tsx` → 9 tests
- `ScrollToTop.test.tsx` → 9 tests

**Total: 163 tests automatisés**

### 🧪 Framework de test

**Backend:**
```json
{
  "test": "vitest",
  "framework": "Vitest 2.1.9",
  "environment": "node"
}
```

**Frontend:**
```json
{
  "test": "vitest",
  "framework": "Vitest 2.1.9",
  "environment": "jsdom",
  "library": "@testing-library/react"
}
```

### 🔬 Exemples de tests

**Backend - CardService:**
```typescript
it('should filter by strength with min operator', async () => {
  await CardService.searchCards({
    strengthOperator: 'min',
    strengthValue: 5,
  })

  expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        strength: { gte: 5 },
      }),
    })
  )
})
```

**Frontend - ColorIcon:**
```typescript
it('should render Amber icon with correct attributes', () => {
  renderWithLanguage(<ColorIcon color="Amber" />)

  const img = screen.getByRole('img', { name: 'Ambre' })
  expect(img).toBeInTheDocument()
  expect(img).toHaveAttribute('title', 'Ambre')
  expect(img).toHaveClass('w-8', 'h-8')
})
```

### ▶️ Commandes de test

```bash
# Backend
cd backend
npm run test        # Mode watch
npm run test:run    # Run once
npm run test:ui     # Interface visuelle

# Frontend
cd frontend
npm run test        # Mode watch
npm run test:run    # Run once
npm run test:ui     # Interface visuelle
```

---

## Internationalisation (i18n)

### 🌐 Configuration

Fichier: `frontend/src/i18n/translations.ts`

**Structure:**
```typescript
export const translations = {
  fr: { ... },
  en: { ... },
  de: { ... },
  it: { ... },
}

export type Language = keyof typeof translations
```

### 📝 Traductions disponibles

**Couleurs (color):**
```typescript
fr: {
  Amber: 'Ambre',
  Amethyst: 'Améthyste',
  Emerald: 'Émeraude',
  Ruby: 'Rubis',
  Sapphire: 'Saphir',
  Steel: 'Acier',
}
```

**Raretés (rarity):**
```typescript
fr: {
  COMMON: 'Commune',
  UNCOMMON: 'Peu commune',
  RARE: 'Rare',
  SUPER_RARE: 'Super rare',
  LEGENDARY: 'Légendaire',
  ENCHANTED: 'Enchantée',
  ICONIC: 'Iconique',
  SPECIAL: 'Spéciale',
}
```

**Types de cartes (cardType):**
```typescript
fr: {
  CHARACTER: 'Personnage',
  ACTION: 'Action',
  ITEM: 'Objet',
  LOCATION: 'Lieu',
  SONG: 'Chanson',
}
```

**Filtres (filters):**
```typescript
fr: {
  title: 'Filtres',
  reset: 'Réinitialiser',
  searchPlaceholder: 'Nom, texte de la carte...',
  inkableYes: 'Encrable',
  inkableNo: 'Non encrable',
  // ... etc
}
```

### 🪝 Hook useLanguage

```typescript
import { useLanguage } from '@/i18n/LanguageContext'

function MyComponent() {
  const { t, language, changeLanguage } = useLanguage()

  return (
    <div>
      <h1>{t.filters.title}</h1>
      <button onClick={() => changeLanguage('en')}>English</button>
    </div>
  )
}
```

---

## Base de données

### 📊 Modèle Prisma

Fichier: `backend/prisma/schema.prisma`

**Table Card:**
```prisma
model Card {
  id                   String   @id @default(cuid())
  globalId             Int      @unique
  setCode              String
  number               Int
  variant              String?

  // Attributs de jeu
  type                 CardType
  cost                 Int
  inkwell              Boolean
  colors               String[]

  // Stats
  strength             Int?
  willpower            Int?
  lore                 Int?
  moveCost             Int?

  // Métadonnées
  rarity               CardRarity
  imageUrl             String
  imageFoilUrl         String?

  // Légalité par format
  coreAllowed          Boolean
  coreBannedSince      DateTime?
  infinityAllowed      Boolean
  infinityBannedSince  DateTime?

  // Données supplémentaires
  subtypes             String[]
  artists              String[]

  // Relations
  translations         Translation[]

  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt

  @@index([setCode, number])
  @@index([type])
  @@index([rarity])
}
```

**Table Translation:**
```prisma
model Translation {
  id          String  @id @default(cuid())
  cardId      String
  language    String  @db.VarChar(2)

  name        String
  version     String?
  fullName    String
  text        String  @db.Text
  flavorText  String? @db.Text
  imageUrl    String

  card        Card    @relation(fields: [cardId], references: [id])

  @@unique([cardId, language])
  @@index([language])
}
```

### 🔍 Index optimisés

```sql
-- Performance des filtres
CREATE INDEX idx_cards_type ON Card(type);
CREATE INDEX idx_cards_rarity ON Card(rarity);
CREATE INDEX idx_cards_set_number ON Card(setCode, number);
CREATE INDEX idx_translations_language ON Translation(language);
CREATE UNIQUE INDEX idx_translations_card_lang ON Translation(cardId, language);
```

---

## Comment utiliser

### 🚀 Démarrage

**1. Backend:**
```bash
cd backend

# Installation
npm install

# Configuration .env
DATABASE_URL="postgresql://..."
REDIS_URL="redis://localhost:6379"

# Migration Prisma
npx prisma migrate dev

# Import des cartes
npm run import:cards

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
http://localhost:5173/cards
```

### 📥 Import initial des cartes

```bash
cd backend
npm run import:cards
```

**Ce script:**
1. Récupère les cartes depuis lorcanajson.org (EN, FR, DE, IT)
2. Normalise les données
3. Insère dans PostgreSQL via Prisma
4. Skip les cartes déjà existantes
5. Log le nombre de cartes importées

**Sortie:**
```
✅ 300 cartes importées (EN)
✅ 280 traductions importées (FR)
✅ 275 traductions importées (DE)
✅ 278 traductions importées (IT)
```

### 🔄 Mise à jour des cartes

Re-exécutez simplement:
```bash
npm run import:cards
```

Les cartes existantes (via `globalId`) sont skippées automatiquement.

---

## 🎯 Points forts

### ✅ Performance
- Cache Redis 1h
- Pagination serveur
- Index PostgreSQL optimisés
- React Query avec stale-while-revalidate

### ✅ UX/UI
- Design moderne et responsive
- Animations fluides
- Feedback visuel instantané
- Modal détaillé

### ✅ Qualité du code
- **163 tests automatisés**
- TypeScript strict
- Code modulaire et réutilisable
- Documentation inline

### ✅ Extensibilité
- Architecture découplée
- API REST RESTful
- Composants React réutilisables
- Facile d'ajouter de nouveaux filtres

---

## 📚 Ressources

### Documentation externe
- [Lorcana JSON API](https://lorcanajson.org)
- [Prisma Docs](https://www.prisma.io/docs)
- [React Query](https://tanstack.com/query/latest)
- [Vitest](https://vitest.dev)

### Fichiers clés
- `CARD_FILTERS.md` → Spécifications des filtres
- `backend/src/services/cards/CardService.ts` → Logique backend
- `frontend/src/components/cards/CardList.tsx` → Interface principale
- `frontend/src/i18n/translations.ts` → Traductions

---

## 🐛 Dépannage

### Problème: Aucune carte ne s'affiche

**Solution:**
```bash
cd backend
npm run import:cards
```

### Problème: Traductions manquantes

**Vérifier:**
1. La langue est supportée (fr, en, de, it)
2. Les traductions existent dans la BDD
3. Le fallback anglais fonctionne

### Problème: Tests qui échouent

**Backend:**
```bash
cd backend
npm run test:run
```

**Frontend:**
```bash
cd frontend
npm run test:run
```

---

## 📝 Changelog

### Version actuelle (2025-01-08)

✅ **Fonctionnalités:**
- Recherche et filtrage avancé (20+ filtres)
- Interface multilingue (FR/EN/DE/IT)
- Modal détaillé pour chaque carte
- Scroll infini avec pagination
- Cache Redis pour performances
- Bouton "Retour en haut"

✅ **Tests:**
- 163 tests automatisés
- Couverture backend + frontend
- Mocks Prisma et Redis
- Tests i18n

✅ **Qualité:**
- TypeScript strict
- Code documenté
- Architecture modulaire
- Performance optimisée

---

**🎉 Fonctionnalité complète et production-ready !**
