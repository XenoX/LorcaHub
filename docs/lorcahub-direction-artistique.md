# Direction Artistique - LorcaHub

## 📋 Table des matières
1. [Vue d'ensemble](#vue-densemble)
2. [Concept de marque](#concept-de-marque)
3. [Logo](#logo)
4. [Palette de couleurs](#palette-de-couleurs)
5. [Typographie](#typographie)
6. [Éléments visuels](#éléments-visuels)
7. [Interface utilisateur](#interface-utilisateur)
8. [Animations et interactions](#animations-et-interactions)
9. [Guidelines d'utilisation](#guidelines-dutilisation)
10. [Assets et ressources](#assets-et-ressources)

---

## 🎯 Vue d'ensemble

**LorcaHub** est LA plateforme de référence pour les joueurs du jeu de cartes Disney Lorcana. Le site permet de consulter toutes les cartes, créer et partager des decks, gérer sa collection et jouer en ligne.

### Positionnement
- **Mission** : Centraliser et simplifier l'expérience Lorcana pour tous les joueurs
- **Vision** : Devenir le hub incontournable de la communauté Lorcana francophone et internationale
- **Valeurs** : Accessibilité, Performance, Communauté, Innovation

### Audience cible
- **Primaire** : Joueurs actifs de Lorcana (15-35 ans)
- **Secondaire** : Collectionneurs et fans Disney
- **Tertiaire** : Nouveaux joueurs cherchant à apprendre

---

## 💫 Concept de marque

### Personnalité de la marque
- **Moderne** : Interface clean et contemporaine
- **Magique** : Rappel subtil de l'univers Disney et de l'encre magique
- **Technique** : Plateforme robuste et professionnelle
- **Accueillante** : Accessible aux débutants comme aux experts

### Ton de communication
- **Professionnel** mais pas intimidant
- **Enthousiaste** sans être enfantin
- **Clair** et direct dans les explications
- **Inclusif** pour tous les niveaux de joueurs

---

## 🎨 Logo

### Concept : Le Hub Étoilé

#### Description
Un hexagone central (représentant le "hub") avec 6 branches qui rayonnent vers l'extérieur, chacune représentant une des 6 couleurs d'encre du jeu Lorcana. Design géométrique moderne façon "réseau connecté" symbolisant la centralisation et la connexion entre joueurs.

#### Structure géométrique
```
         Améthyste (violet)
              /\
       Acier /  \ Ambre
      (gris) \  / (jaune)
             \/
       Saphir -- Émeraude
       (bleu)    (vert)
              
          Rubis (rouge)
```

### Variantes du logo

#### 1. Logo complet horizontal
- Hexagone étoilé + "LorcaHub" à droite
- Utilisation : Header du site, communications officielles
- Taille minimum : 200px de largeur

#### 2. Icône seule
- Hexagone étoilé sans texte
- Utilisation : Favicon, app mobile, avatar réseaux sociaux
- Taille minimum : 16x16px

#### 3. Version monochrome
- Nuances de gris/noir
- Utilisation : Documents imprimés, fonds complexes
- Couleurs : #1F2937, #6B7280, #D1D5DB

#### 4. Version glow (fond sombre)
- Avec effet de lueur/néon
- Utilisation : Mode sombre, écrans de chargement
- Effet : Gaussian blur 4px

#### 5. Version animée
- Branches qui pulsent ou rotation douce
- Utilisation : Loading states, hover effects
- Durée animation : 2-3 secondes

### Espace de protection
- Minimum : 1/4 de la hauteur du logo autour
- Aucun élément ne doit empiéter sur cet espace

---

## 🎨 Palette de couleurs

### Couleurs principales

#### Couleur primaire - Violet Mystique
- **Hex** : #6B46C1
- **RGB** : 107, 70, 193
- **Usage** : Éléments principaux, CTA primaires, headers

#### Couleurs d'encre Lorcana

| Encre         | Hex     | RGB           | Usage                                  |
|---------------|---------|---------------|----------------------------------------|
| **Améthyste** | #8B5CF6 | 139, 92, 246  | Magie, mystère, cartes améthyste       |
| **Ambre**     | #FFC107 | 255, 193, 7   | Énergie, optimisme, cartes ambre       |
| **Émeraude**  | #10B981 | 16, 185, 129  | Nature, flexibilité, cartes émeraude   |
| **Rubis**     | #EF4444 | 239, 68, 68   | Passion, action, cartes rubis          |
| **Saphir**    | #3B82F6 | 59, 130, 246  | Intelligence, stratégie, cartes saphir |
| **Acier**     | #6B7280 | 107, 114, 128 | Force, défense, cartes acier           |

### Couleurs secondaires

#### Interface
- **Fond sombre** : #1E293B
- **Fond clair** : #FFFFFF
- **Texte principal** : #1F2937 (clair) / #F9FAFB (sombre)
- **Texte secondaire** : #6B7280 (clair) / #9CA3AF (sombre)

#### Accents
- **Or (Rare/Légendaire)** : #FFD700
- **Succès** : #10B981
- **Warning** : #F59E0B
- **Erreur** : #EF4444

### Dégradés
```css
/* Dégradé principal */
background: linear-gradient(135deg, #6B46C1 0%, #8B5CF6 100%);

/* Dégradé magique */
background: linear-gradient(90deg, #8B5CF6 0%, #3B82F6 50%, #10B981 100%);
```

---

## 📝 Typographie

### Police principale
**Inter** - Sans-serif moderne et lisible
- Disponible sur [Google Fonts](https://fonts.google.com/specimen/Inter)
- Fallback : system-ui, -apple-system, sans-serif

### Hiérarchie typographique

| Élément     | Taille | Poids | Line Height | Usage                |
|-------------|--------|-------|-------------|----------------------|
| **H1**      | 48px   | 800   | 1.2         | Titres de page       |
| **H2**      | 36px   | 700   | 1.3         | Sections principales |
| **H3**      | 28px   | 600   | 1.4         | Sous-sections        |
| **H4**      | 24px   | 600   | 1.4         | Titres de cartes     |
| **Body**    | 16px   | 400   | 1.6         | Texte principal      |
| **Small**   | 14px   | 400   | 1.5         | Métadonnées          |
| **Caption** | 12px   | 500   | 1.4         | Labels, tooltips     |

### Police alternative (optionnelle)
**Poppins** - Pour les éléments d'accent
- Utilisation : Boutons, badges, navigation

---

## 🎭 Éléments visuels

### Iconographie
- **Style** : Outline, 2px stroke width
- **Bibliothèque recommandée** : Lucide Icons ou Heroicons
- **Taille standard** : 20x20px, 24x24px
- **Couleur** : Inherit ou couleurs d'encre selon contexte

### Cartes
```css
.card {
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}
```

### Boutons
```css
/* Primaire */
.btn-primary {
  background: #6B46C1;
  color: white;
  border-radius: 8px;
  padding: 12px 24px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: #5A3AA6;
  transform: scale(1.02);
}

/* Secondaire */
.btn-secondary {
  background: transparent;
  border: 2px solid #6B46C1;
  color: #6B46C1;
}
```

### Badges d'encre
Chaque type d'encre a son propre badge coloré avec icône distinctive :
- Forme : Hexagone ou cercle
- Taille : 32x32px standard
- Effet : Ombre colorée légère matching la couleur

---

## 💻 Interface utilisateur

### Layout
- **Grille** : 12 colonnes, gap de 24px
- **Container max-width** : 1280px
- **Padding mobile** : 16px
- **Padding desktop** : 24px

### Composants principaux

#### Header/Navigation
- Logo à gauche
- Navigation centrée
- Actions utilisateur à droite
- Sticky on scroll avec backdrop-filter

#### Cartes Lorcana Display
```css
.lorcana-card {
  border-radius: 4.5% / 3.3%; /* Ratio carte TCG */
  overflow: hidden;
  aspect-ratio: 63 / 88;
}

.lorcana-card-glow {
  box-shadow: 0 0 20px rgba(encre-color, 0.4);
}
```

#### Deck Builder
- Drag & drop fluide
- Compteurs d'encre visuels
- Courbe de mana interactive
- Validation en temps réel

### Modes d'affichage
- **Mode clair** : Fond blanc, textes sombres
- **Mode sombre** : Fond #1E293B, textes clairs
- **Transition** : 200ms ease

---

## ✨ Animations et interactions

### Micro-animations
```css
/* Hover générique */
transition: all 0.2s ease;

/* Pulse pour notifications */
@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}
```

### États de chargement
- **Skeleton screens** pour les listes
- **Logo animé** pour chargement global
- **Progress bars** pour les actions longues
- **Spinners** couleur d'encre pour actions rapides

### Feedback utilisateur
- **Toast notifications** : Coin bas-droit, auto-dismiss 3s
- **Confirmations** : Modal centré avec backdrop
- **Erreurs** : Bordure rouge + message explicite
- **Succès** : Check vert animé

---

## 📏 Guidelines d'utilisation

### ✅ À FAIRE
- Utiliser les couleurs d'encre pour catégoriser
- Maintenir une hiérarchie visuelle claire
- Respecter les espacements définis
- Privilégier la lisibilité
- Animer avec parcimonie et purpose
- Tester en mode clair ET sombre

### ❌ À ÉVITER
- Mélanger plus de 2 couleurs d'encre simultanément
- Utiliser des ombres trop prononcées
- Déformer le logo ou ses proportions
- Créer des contrastes insuffisants
- Surcharger l'interface d'effets
- Ignorer l'accessibilité

### Accessibilité
- **Contraste minimum** : WCAG AA (4.5:1 pour texte)
- **Tailles de clic** : Minimum 44x44px sur mobile
- **Focus visible** : Outline de 2px minimum
- **Alt text** : Pour toutes les images de cartes
- **Navigation clavier** : 100% fonctionnelle

---

### Variables CSS
```css
:root {
  /* Couleurs principales */
  --primary: #6B46C1;
  --primary-dark: #5A3AA6;
  
  /* Encres */
  --ink-amethyst: #8B5CF6;
  --ink-amber: #FFC107;
  --ink-emerald: #10B981;
  --ink-ruby: #EF4444;
  --ink-sapphire: #3B82F6;
  --ink-steel: #6B7280;
  
  /* UI */
  --bg-primary: #FFFFFF;
  --bg-secondary: #F3F4F6;
  --text-primary: #1F2937;
  --text-secondary: #6B7280;
  
  /* Espacements */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  
  /* Radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
}

/* Mode sombre */
[data-theme="dark"] {
  --bg-primary: #1E293B;
  --bg-secondary: #334155;
  --text-primary: #F9FAFB;
  --text-secondary: #9CA3AF;
}
```

---

*Ce document est un guide vivant et sera mis à jour régulièrement en fonction de l'évolution du projet LorcaHub.*
