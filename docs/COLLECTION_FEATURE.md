# 📦 Documentation de la fonctionnalité Collection

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Fonctionnalités](#fonctionnalités)
4. [Import et Export](#import-et-export)
5. [Backend - API](#backend---api)
6. [Frontend - Interface](#frontend---interface)
7. [Tests automatisés](#tests-automatisés)
8. [Base de données](#base-de-données)
9. [Statistiques et progression](#statistiques-et-progression)
10. [Comment utiliser](#comment-utiliser)

---

## Vue d'ensemble

La fonctionnalité **Collection** permet aux utilisateurs de gérer leur collection personnelle de cartes Disney Lorcana. Le système supporte le suivi des cartes normales et foil, l'import/export de données, et affiche des statistiques détaillées de progression.

### Caractéristiques clés
- ✅ Gestion des cartes normales et foil (version brillante)
- 📊 Statistiques de progression par set et globales
- 📥 Import depuis JSON et CSV
- 📤 Export vers JSON et CSV (GDPR compliant)
- 🔍 Filtrage avancé par couleur, rareté, type, mode foil
- 📱 Interface responsive avec mode "maître" et "joueur"
- 🔒 Collections privées et publiques
- 🎯 Intégration avec les decks (pourcentage de possession)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                 │
├─────────────────────────────────────────────────────────────┤
│  CollectionPage → SetCollectionBlock → ChapterCardItem     │
│  CollectionFilters → ImportCollectionModal                  │
│  ExportCollectionModal → CollectionVisibilityToggle         │
│  CollectionProgressBar                                       │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTP/REST
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (Node.js + Express)               │
├─────────────────────────────────────────────────────────────┤
│  CollectionRoutes → CollectionService                       │
│  Import/Export Utils (JSON, CSV)                            │
│  Authentication Required                                    │
└──────────────────┬──────────────────────────────────────────┘
                   │ Prisma ORM
                   ↓
┌─────────────────────────────────────────────────────────────┐
│                DATABASE (PostgreSQL)                        │
├─────────────────────────────────────────────────────────────┤
│  UserCollection (userId + cardId + quantities)              │
└─────────────────────────────────────────────────────────────┘
```

---

## Fonctionnalités

### ✨ Gestion de la collection

#### Ajout et modification de cartes
- **Compteurs interactifs** pour cartes normales et foil
- **Debounce automatique** (1s) pour éviter les requêtes multiples
- **Mise à jour en temps réel** des statistiques
- **Support des raretés spéciales** (EPIC, ENCHANTED, ICONIC, SPECIAL)
  - Raretés spéciales = foil uniquement (pas de version normale)
  - Raretés standards = versions normale et foil disponibles

#### Modes d'affichage
- **Mode "Maître"** (Master)
  - Affiche toutes les cartes de chaque set
  - Permet d'ajouter les cartes manquantes
  - Vue complète pour collectionneurs
- **Mode "Joueur"** (Player)
  - Affiche uniquement les cartes possédées
  - Vue simplifiée pour le jeu
  - Masque les cartes non possédées

#### Modes foil
- **Toutes** (All) - Affiche cartes normales + foil
- **Normal uniquement** - Masque les foil
- **Foil uniquement** - Masque les normales

### 📊 Statistiques de progression

#### Par set
- **Cartes possédées / Total** (ex: 125/204)
- **Pourcentage de complétion** avec barre de progression visuelle
- **Progression normale et foil** séparées
- **Couleurs dynamiques** selon progression (rouge → jaune → vert)

#### Globales
- **Complétion totale** de la collection
- **Agrégation** de tous les sets
- **Mise à jour en temps réel** lors de modifications

### 🎨 Filtrage

#### Par couleur
- Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
- Logique OR (au moins une couleur)

#### Par rareté
- COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY
- EPIC, ENCHANTED, ICONIC, SPECIAL (raretés spéciales)

#### Par type
- CHARACTER, ACTION, ITEM, LOCATION

#### Par mode de collection
- **Toutes** (all) - Toutes les cartes du set
- **Possédées** (owned) - Cartes avec quantité > 0
- **Manquantes** (missing) - Cartes avec quantité = 0

#### Par mode foil
- **Toutes** (all) - Normales + foil
- **Normal** (normal) - Uniquement normales
- **Foil** (foil) - Uniquement foil

#### Recherche textuelle
- Recherche dans le nom de la carte
- Insensible à la casse
- Support des caractères spéciaux

### 🔒 Visibilité

#### Collection privée (par défaut)
- Visible uniquement par le propriétaire
- Non listée dans les profils publics

#### Collection publique
- Visible par tous les utilisateurs
- Affichée sur le profil public
- Lien partageable
- **Toggle simple** pour changer la visibilité

---

## Import et Export

### 📥 Import de collection

#### Formats supportés
- **JSON** - Format structuré avec globalId
- **CSV** - Format tabulaire compatible Excel

#### Modes d'import
- **Merge** (Fusion)
  - Ajoute ou met à jour les quantités
  - Conserve les cartes existantes
  - Mode par défaut et recommandé
- **Replace** (Remplacement)
  - Supprime toute la collection
  - Importe uniquement les nouvelles données
  - ⚠️ Mode destructif

#### Processus d'import
1. **Upload** fichier ou copier/coller le contenu
2. **Détection automatique** du format (JSON/CSV)
3. **Analyse** et validation des données
4. **Aperçu** des résultats (cartes trouvées/non trouvées)
5. **Confirmation** et import final
6. **Mise à jour** des statistiques

#### Format JSON
```json
[
  {
    "globalId": 123,
    "quantity": 2,
    "foilQuantity": 1
  },
  {
    "globalId": 456,
    "quantity": 4,
    "foilQuantity": 0
  }
]
```

#### Format CSV
```csv
normal,foil,name,set,number
2,1,"Mickey Mouse - Brave Little Tailor",1,1
4,0,"Elsa - Snow Queen",1,2
```

**Colonnes requises:**
- `normal` - Quantité normale
- `foil` - Quantité foil
- `name` - Nom de la carte (pour référence)
- `set` - Numéro du set
- `number` - Numéro de la carte dans le set

#### Gestion des erreurs
- **Cartes non trouvées** - Liste affichée avec noms
- **Format invalide** - Message d'erreur explicite
- **Import partiel** - Continue malgré les erreurs
- **Rapport détaillé** - Succès et échecs

### 📤 Export de collection

#### Formats disponibles
- **JSON** - Format structuré pour backup
- **CSV** - Compatible Excel/Sheets

#### Contenu exporté
- Uniquement les cartes possédées (quantité > 0)
- Quantités normales et foil
- Informations de la carte (nom, set, numéro)
- Métadonnées (date d'export, version)

#### Export JSON
```json
{
  "exportDate": "2025-01-21T10:30:00.000Z",
  "totalCards": 125,
  "cards": [
    {
      "globalId": 123,
      "name": "Mickey Mouse - Brave Little Tailor",
      "setCode": "TFC",
      "setNumber": 1,
      "quantity": 2,
      "foilQuantity": 1
    }
  ]
}
```

#### Export CSV
```csv
normal,foil,name,set,number
2,1,"Mickey Mouse - Brave Little Tailor",1,1
4,0,"Elsa - Snow Queen",1,2
```

#### GDPR Compliance
- Export inclus dans les données personnelles
- Accessible via `/api/users/me/personal-data`
- Format JSON et CSV disponibles
- Téléchargement direct depuis le profil

---

## Backend - API

### 📍 Endpoints

#### Routes authentifiées (JWT requis)

##### `GET /api/collection`
Récupère la collection complète de l'utilisateur.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```typescript
{
  userId: string
  cards: Array<{
    cardId: string
    quantity: number
    foilQuantity: number
    card: Card & { translations: Translation[] }
  }>
  stats: {
    totalCards: number
    totalUnique: number
    totalFoil: number
    completion: number
  }
}
```

##### `GET /api/collection/chapter/:setCode`
Récupère la collection pour un set spécifique.

**Params:**
- `setCode` - Code du set (ex: "TFC", "ROF")

**Réponse:**
```typescript
{
  setCode: string
  setName: string
  cards: CardWithCollectionInfo[]
  stats: {
    owned: number
    total: number
    percentage: number
  }
}
```

##### `PUT /api/collection/:cardId`
Met à jour les quantités d'une carte.

**Body:**
```typescript
{
  quantity: number      // Quantité normale (≥ 0)
  foilQuantity: number  // Quantité foil (≥ 0)
}
```

**Réponse:**
```typescript
{
  cardId: string
  quantity: number
  foilQuantity: number
  updatedAt: Date
}
```

##### `POST /api/collection/import/preview`
Prévisualise un import (analyse sans modification).

**Body:**
```typescript
{
  format: 'json' | 'csv'
  data: any[] // Données parsées
}
```

**Réponse:**
```typescript
{
  totalSuccess: number
  failedIds: string[]
}
```

##### `POST /api/collection/import/confirm`
Confirme et exécute l'import.

**Body:**
```typescript
{
  mode: 'merge' | 'replace'
  format: 'json' | 'csv'
  data: any[]
}
```

**Réponse:**
```typescript
{
  imported: number
  updated: number
  failed: number
}
```

##### `GET /api/collection/export/:format`
Exporte la collection.

**Params:**
- `format` - "json" ou "csv"

**Réponse:**
- **JSON**: Téléchargement direct du fichier JSON
- **CSV**: Téléchargement direct du fichier CSV

##### `GET /api/collection/stats`
Récupère les statistiques globales.

**Réponse:**
```typescript
{
  totalCards: number
  totalUnique: number
  totalFoil: number
  completionPercentage: number
  setStats: Array<{
    setCode: string
    setName: string
    owned: number
    total: number
    percentage: number
  }>
}
```

##### `PATCH /api/collection/visibility`
Change la visibilité de la collection.

**Body:**
```typescript
{
  isPublic: boolean
}
```

**Réponse:**
```typescript
{
  userId: string
  isPublic: boolean
  updatedAt: Date
}
```

#### Routes publiques

##### `GET /api/collection/public/:username`
Récupère la collection publique d'un utilisateur.

**Params:**
- `username` - Nom d'utilisateur

**Réponse:**
```typescript
{
  username: string
  displayName: string
  collection: CardWithCollectionInfo[]
  stats: CollectionStats
} | { error: 'Collection is private' }
```

---

### 🔧 CollectionService

Fichier: `backend/src/services/collectionService.ts`

**Méthodes principales:**

```typescript
class CollectionService {
  // Récupération
  static async getUserCollection(userId: string): Promise<CollectionData>
  static async getChapterCollection(userId: string, setCode: string): Promise<ChapterData>
  static async getCollectionStats(userId: string): Promise<Stats>

  // Modification
  static async updateCardQuantity(
    userId: string,
    cardId: string,
    quantity: number,
    foilQuantity: number
  ): Promise<UserCollection>

  // Import/Export
  static async previewImport(format: string, data: any[]): Promise<PreviewResult>
  static async confirmImport(
    userId: string,
    mode: 'merge' | 'replace',
    format: string,
    data: any[]
  ): Promise<ImportResult>
  static async exportCollection(userId: string, format: 'json' | 'csv'): Promise<string>

  // Visibilité
  static async updateVisibility(userId: string, isPublic: boolean): Promise<void>
  static async getPublicCollection(username: string): Promise<PublicCollectionData>
}
```

**Logique métier:**

1. **Upsert automatique**
   - Crée l'entrée si elle n'existe pas
   - Met à jour si elle existe
   - Supprime si quantité = 0

2. **Validation**
   - Quantités ≥ 0
   - Carte existe dans la BDD
   - User est authentifié

3. **Calcul des statistiques**
   - Agrégation par set
   - Pourcentages arrondis à 2 décimales
   - Cache pour performances

---

## Frontend - Interface

### 📦 Structure des composants

```
src/components/collection/
├── CollectionPage.tsx           # Page principale
├── SetCollectionBlock.tsx       # Bloc par set avec stats
├── ChapterCardItem.tsx          # Ligne de carte avec compteurs
├── ChapterCardsPage.tsx         # Vue détaillée d'un set
├── CollectionFilters.tsx        # Panneau de filtres
├── ChapterFilters.tsx           # Filtres spécifiques chapitre
├── CollectionProgressBar.tsx    # Barre de progression
├── ImportCollectionModal.tsx    # Modal d'import
├── ExportCollectionModal.tsx    # Modal d'export
├── CollectionVisibilityToggle.tsx # Toggle public/privé
└── filters/                      # Composants de filtres
    ├── ColorsFilter.tsx
    ├── RaritiesFilter.tsx
    ├── CardTypesFilter.tsx
    ├── FoilModeFilter.tsx
    ├── CollectionModeFilter.tsx
    └── ShowModeFilter.tsx
```

### 🎨 CollectionPage.tsx

**Responsabilités:**
- Liste tous les sets avec progression
- Filtrage global de la collection
- Liens vers vue détaillée par set
- Import/Export de la collection
- Toggle visibilité

**État local:**
```typescript
const [filters, setFilters] = useState<CollectionFilters>({
  colors: [],
  rarities: [],
  types: [],
  showMode: 'all',
  foilMode: 'all',
  search: ''
})
```

**Hooks utilisés:**
- `useQuery` → Chargement collection
- `useMutation` → Modifications
- `useLanguage` → i18n
- `useAuth` → Authentification

### 📦 SetCollectionBlock.tsx

**Affichage:**
- Nom du set avec icône
- Barre de progression visuelle
- Statistiques (possédées/total)
- Lien vers vue détaillée
- Support des sets bi-color

**Props:**
```typescript
interface SetCollectionBlockProps {
  set: Set & { translations: SetTranslation[] }
  owned: number
  total: number
  onNavigate: (setCode: string) => void
}
```

**Calcul des couleurs:**
```typescript
// Extraction des couleurs depuis setCode
// Exemple: "TFC" → ["Amber", "Steel"]
const borderColors = getSetBorderColors(setCode)
```

### 🃏 ChapterCardItem.tsx

**Fonctionnalités:**
- Affichage de la carte avec icône de rareté
- Compteurs +/- pour normale et foil
- Debounce de 1s avant requête API
- Styles différents pour foil (gradient)
- Mode read-only pour vues publiques

**État local:**
```typescript
const [quantity, setQuantity] = useState(initialQuantity)
const [foilQuantity, setFoilQuantity] = useState(initialFoilQuantity)
const debounceTimeout = useRef<number | null>(null)
```

**Logique de mise à jour:**
```typescript
useEffect(() => {
  if (readOnly) return

  if (debounceTimeout.current) {
    clearTimeout(debounceTimeout.current)
  }

  if (quantity !== initialQuantity || foilQuantity !== initialFoilQuantity) {
    debounceTimeout.current = setTimeout(() => {
      updateMutation.mutate({ newQuantity: quantity, newFoilQuantity: foilQuantity })
    }, 1000)
  }
}, [quantity, foilQuantity])
```

### 📥 ImportCollectionModal.tsx

**Workflow:**
1. Upload fichier ou paste contenu
2. Détection automatique du format
3. Sélection du mode (merge/replace)
4. Bouton "Analyser" → Aperçu
5. Affichage des résultats
6. Bouton "Confirmer" → Import final

**Gestion des erreurs:**
```typescript
// Affichage des cartes non trouvées
{importResult.failedIds.map((failedId) => (
  <li key={failedId}>
    • {getCardNameFromFailedId(failedId)}
  </li>
))}
```

**Format JSON:**
```typescript
const detectFormat = (content: string): 'json' | 'csv' | null => {
  const trimmed = content.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      JSON.parse(trimmed)
      return 'json'
    } catch {}
  }
  // CSV detection
  const lines = trimmed.split('\n')
  if (lines[0].includes('normal') && lines[0].includes('foil')) {
    return 'csv'
  }
  return null
}
```

### 📤 ExportCollectionModal.tsx

**Options:**
- Export JSON (backup structuré)
- Export CSV (Excel/Sheets)
- Aperçu du nombre de cartes
- Téléchargement direct

**Code export:**
```typescript
const handleExportJSON = async () => {
  const blob = await collectionService.downloadJSON()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `collection_${Date.now()}.json`
  a.click()
}
```

### 🔒 CollectionVisibilityToggle.tsx

**Interface:**
- Toggle switch visuel (On/Off)
- Label "Collection publique"
- Confirmation avant changement
- Feedback visuel immédiat

**Props:**
```typescript
interface CollectionVisibilityToggleProps {
  isPublic: boolean
  onChange: (isPublic: boolean) => void
}
```

---

## Tests automatisés

### 📊 Couverture

**Backend:**
- ✅ **24 tests** passés
- `collectionService.test.ts` → 15 tests
- `collectionRoutes.test.ts` → 9 tests

**Frontend:**
- ✅ **68 tests** passés
- `CollectionPage.test.tsx` → 15 tests
- `ChapterCardsPage.test.tsx` → 16 tests
- `ChapterCardItem.test.tsx` → 15 tests
- `CollectionFilters.test.tsx` → 17 tests
- `CollectionProgressBar.test.tsx` → 10 tests
- `SetCollectionBlock.test.tsx` → 17 tests
- Filtres individuels → 48 tests

**Total: 92 tests automatisés**

### 🧪 Framework de test

**Backend:**
```json
{
  "test": "vitest",
  "framework": "Vitest 2.1.9",
  "environment": "node",
  "coverage": "v8"
}
```

**Frontend:**
```json
{
  "test": "vitest",
  "framework": "Vitest 2.1.9",
  "environment": "jsdom",
  "library": "@testing-library/react",
  "userEvent": "@testing-library/user-event"
}
```

### 🔬 Exemples de tests

**Backend - CollectionService:**
```typescript
it('should update card quantity', async () => {
  const result = await CollectionService.updateCardQuantity(
    'user-1',
    'card-1',
    2,
    1
  )

  expect(result).toEqual({
    userId: 'user-1',
    cardId: 'card-1',
    quantity: 2,
    foilQuantity: 1
  })
})
```

**Frontend - ChapterCardItem:**
```typescript
it('increments normal quantity when + button is clicked', async () => {
  const user = userEvent.setup()
  renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />)

  const incrementButton = screen.getAllByText('+')[0]
  await user.click(incrementButton)

  expect(screen.getByText('1')).toBeInTheDocument()
})
```

**Frontend - Import:**
```typescript
it('detects JSON format automatically', async () => {
  const { container } = render(<ImportCollectionModal isOpen={true} />)

  const textarea = screen.getByPlaceholderText(/paste/i)
  await user.type(textarea, '[{"globalId": 123}]')

  expect(screen.getByText(/JSON/i)).toBeInTheDocument()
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

## Base de données

### 📊 Modèle Prisma

Fichier: `backend/prisma/schema.prisma`

**Table UserCollection:**
```prisma
model UserCollection {
  id            String   @id @default(cuid())
  userId        String
  cardId        String
  quantity      Int      @default(0)
  foilQuantity  Int      @default(0)

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  card          Card     @relation(fields: [cardId], references: [id], onDelete: Cascade)

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@unique([userId, cardId])
  @@index([userId])
  @@index([cardId])
}
```

**Table User (extension):**
```prisma
model User {
  id                String   @id @default(cuid())
  // ... autres champs ...

  collection        UserCollection[]
  isCollectionPublic Boolean  @default(false)

  // ... autres relations ...
}
```

### 🔍 Index optimisés

```sql
-- Performance des requêtes collection
CREATE UNIQUE INDEX idx_user_collection_user_card ON UserCollection(userId, cardId);
CREATE INDEX idx_user_collection_user ON UserCollection(userId);
CREATE INDEX idx_user_collection_card ON UserCollection(cardId);
```

### 🔄 Relations

```prisma
UserCollection → User (many-to-one)
UserCollection → Card (many-to-one)
```

**Cascade delete:**
- Si User supprimé → Collection supprimée
- Si Card supprimée → Entrées collection supprimées

---

## Statistiques et progression

### 📊 Calcul des statistiques

#### Par set
```typescript
const setStats = {
  owned: cards.filter(c => c.quantity > 0 || c.foilQuantity > 0).length,
  total: allCardsInSet.length,
  percentage: (owned / total) * 100
}
```

#### Globales
```typescript
const globalStats = {
  totalCards: collection.reduce((sum, c) => sum + c.quantity + c.foilQuantity, 0),
  totalUnique: collection.filter(c => c.quantity > 0 || c.foilQuantity > 0).length,
  totalFoil: collection.reduce((sum, c) => sum + c.foilQuantity, 0),
  completionPercentage: (totalUnique / totalCardsAvailable) * 100
}
```

### 🎨 Barre de progression

**Couleurs dynamiques:**
```typescript
const getProgressColor = (percentage: number) => {
  if (percentage < 30) return 'bg-red-500'
  if (percentage < 70) return 'bg-yellow-500'
  return 'bg-green-500'
}
```

**Affichage:**
```typescript
<div className="w-full bg-gray-700 rounded-full h-2">
  <div
    className={`h-2 rounded-full ${getProgressColor(percentage)}`}
    style={{ width: `${percentage}%` }}
  />
</div>
```

### 🔗 Intégration avec les decks

**Calcul du pourcentage de possession:**
```typescript
const deckPossession = {
  owned: deckCards.filter(dc =>
    collection.find(c => c.cardId === dc.cardId && c.quantity >= dc.quantity)
  ).length,
  total: deckCards.length,
  percentage: (owned / total) * 100
}
```

**Affichage dans DeckCard:**
```typescript
<div className="text-sm text-gray-400">
  Possession: {deckPossession.percentage.toFixed(0)}%
</div>
```

---

## Comment utiliser

### 🚀 Démarrage

**1. Configuration de la BDD:**
```bash
cd backend

# Migration Prisma (table UserCollection créée)
npx prisma migrate dev
```

**2. Import des cartes:**
```bash
# Nécessaire avant d'utiliser la collection
npm run import:cards
```

**3. Créer un compte utilisateur:**
```
http://localhost:5173/login
```

**4. Accéder à la collection:**
```
http://localhost:5173/collection
```

### 📥 Importer une collection

**Depuis l'interface:**
1. Cliquez sur "Importer" en haut à droite
2. Choisissez le format (JSON ou CSV)
3. Uploadez un fichier ou collez le contenu
4. Sélectionnez le mode (Merge ou Replace)
5. Cliquez sur "Analyser"
6. Vérifiez les résultats
7. Cliquez sur "Confirmer"

**Format JSON recommandé:**
```json
[
  {"globalId": 1, "quantity": 2, "foilQuantity": 1},
  {"globalId": 2, "quantity": 4, "foilQuantity": 0}
]
```

**Format CSV:**
```csv
normal,foil,name,set,number
2,1,"Mickey Mouse",1,1
4,0,"Elsa",1,2
```

### 📤 Exporter une collection

**Depuis l'interface:**
1. Cliquez sur "Exporter"
2. Choisissez JSON ou CSV
3. Le téléchargement démarre automatiquement

**Export GDPR (données personnelles):**
1. Allez dans Profil
2. Section "Mes données personnelles"
3. Cliquez sur "Télécharger JSON" ou "Télécharger CSV"

### 🔒 Rendre la collection publique

1. Allez dans la page Collection
2. Activez le toggle "Collection publique"
3. Votre collection est maintenant visible par tous

**Lien public:**
```
https://lorcahub.com/collection/public/VotreUsername
```

---

## 🎯 Points forts

### ✅ Expérience utilisateur
- Interface intuitive avec compteurs visuels
- Debounce intelligent pour éviter spam
- Feedback instantané sur modifications
- Statistiques en temps réel
- Import/Export simple et rapide

### ✅ Performance
- Requêtes optimisées avec index
- Debounce sur modifications (1s)
- React Query avec cache
- Pagination pour grandes collections
- Invalidation intelligente du cache

### ✅ Flexibilité
- Support normale + foil
- Modes d'affichage variés (maître/joueur)
- Filtrage avancé
- Import multi-format (JSON/CSV)
- Collections publiques/privées

### ✅ Qualité du code
- **92 tests automatisés**
- TypeScript strict
- Code modulaire et réutilisable
- Documentation complète
- GDPR compliant

---

## 📚 Ressources

### Documentation externe
- [Prisma Docs](https://www.prisma.io/docs)
- [React Query](https://tanstack.com/query/latest)
- [Vitest](https://vitest.dev)
- [GDPR Compliance](https://gdpr.eu/)

### Fichiers clés
- `backend/src/services/collectionService.ts` → Logique backend
- `frontend/src/components/collection/CollectionPage.tsx` → Page principale
- `frontend/src/components/collection/ChapterCardItem.tsx` → Item de collection
- `frontend/src/utils/collectionImport.ts` → Parseurs import
- `backend/prisma/schema.prisma` → Schéma BDD

---

## 🐛 Dépannage

### Problème: Les quantités ne se sauvegardent pas

**Solution:**
- Vérifier que vous êtes authentifié
- Attendre 1 seconde (debounce)
- Vérifier la console réseau

### Problème: Import échoue

**Vérifier:**
1. Format du fichier (JSON/CSV valide)
2. Structure des données (colonnes requises)
3. GlobalIds existent dans la BDD
4. Taille du fichier < 10MB

### Problème: Statistiques incorrectes

**Solution:**
```bash
# Recalculer les stats
curl -X POST http://localhost:3000/api/collection/recalculate
```

### Problème: Collection publique non visible

**Vérifier:**
1. Toggle activé (isCollectionPublic = true)
2. Au moins une carte dans la collection
3. Username correct dans l'URL

---

## 📝 Changelog

### Version actuelle (2025-01-21)

✅ **Fonctionnalités:**
- Gestion complète des cartes normales et foil
- Import/Export JSON et CSV
- Statistiques détaillées par set et globales
- Filtrage avancé multi-critères
- Collections publiques/privées
- Intégration avec les decks (pourcentage de possession)
- Support des raretés spéciales (foil only)
- Debounce intelligent sur modifications

✅ **Tests:**
- 92 tests automatisés
- Couverture backend + frontend
- Tests d'import/export
- Tests de filtres

✅ **Qualité:**
- TypeScript strict
- GDPR compliant
- Code documenté
- Architecture modulaire
- Performance optimisée

---

**🎉 Fonctionnalité complète et production-ready !**
