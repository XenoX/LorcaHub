# 📚 Documentation LorcaHub

Bienvenue dans la documentation complète de LorcaHub, la plateforme web pour Disney Lorcana TCG.

## 📋 Table des matières

### 🎯 Documentation des fonctionnalités

- **[CARDS_FEATURE.md](./CARDS_FEATURE.md)** - Fonctionnalité de consultation et filtrage des cartes
  - Recherche avancée avec 20+ filtres
  - Support multilingue (FR, EN, DE, IT)
  - Cache Redis pour performances
  - 163 tests automatisés

- **[DECKS_FEATURE.md](./DECKS_FEATURE.md)** - Fonctionnalité de création et gestion des decks
  - Formats CORE et INFINITY
  - Validation automatique des règles
  - Trois modes d'affichage (empilé, badge, liste)
  - Import/Export (texte, JSON, image)
  - Partage et duplication

- **[COLLECTION_FEATURE.md](./COLLECTION_FEATURE.md)** - Fonctionnalité de gestion de collection
  - Suivi des cartes normales et foil
  - Statistiques de progression par set
  - Import/Export JSON et CSV
  - Collections publiques/privées
  - Intégration avec les decks (pourcentage de possession)
  - 92 tests automatisés

### 🛠️ Documentation technique

- **[SCRIPTS.md](./SCRIPTS.md)** - Scripts npm disponibles
  - Scripts backend (dev, build, test, import)
  - Scripts frontend (dev, build, test)
  - Scripts de maintenance

### 🎨 Design et Direction artistique

- **[lorcahub-direction-artistique.md](./lorcahub-direction-artistique.md)** - Direction artistique du projet
  - Charte graphique
  - Palette de couleurs
  - Composants UI
  - Guidelines UX

## 🚀 Démarrage rapide

### Prérequis
- Node.js 20+
- PostgreSQL 15+
- Redis 7+

### Installation

**Backend:**
```bash
cd backend
npm install
npx prisma migrate dev
npm run import:cards
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Accéder à l'application:**
```
http://localhost:5173
```

## 🧪 Tests

**Lancer tous les tests:**
```bash
# Backend
cd backend
npm run test:run

# Frontend
cd frontend
npm run test:run
```

**Couverture totale:**
- **Backend:** 81+ tests
- **Frontend:** 722 tests
- **Total:** 803+ tests automatisés

## 📦 Structure du projet

```
LorcaHub/
├── backend/              # API Node.js + Express
│   ├── src/
│   │   ├── routes/      # Routes API
│   │   ├── services/    # Logique métier
│   │   ├── scripts/     # Scripts d'import
│   │   └── config/      # Configuration
│   └── prisma/          # Schéma base de données
│
├── frontend/            # Application React + Vite
│   ├── src/
│   │   ├── components/  # Composants React
│   │   ├── pages/       # Pages de l'application
│   │   ├── services/    # Services API
│   │   ├── contexts/    # Contexts React
│   │   └── i18n/        # Traductions
│
└── docs/                # Documentation
    ├── CARDS_FEATURE.md
    ├── DECKS_FEATURE.md
    ├── COLLECTION_FEATURE.md
    ├── SCRIPTS.md
    ├── CLAUDE.md
    └── lorcahub-direction-artistique.md
```

## 🌐 Fonctionnalités principales

### 🃏 Cartes
- Consultation de toutes les cartes Disney Lorcana
- Filtrage avancé (couleur, rareté, type, coût, stats)
- Support multilingue complet
- Modal détaillé pour chaque carte

### 🎴 Decks
- Création et gestion de decks
- Validation automatique des règles Lorcana
- Export multi-format (texte, JSON, image)
- Partage et duplication
- Decks publics et communauté

### 📦 Collection
- Suivi de votre collection personnelle
- Cartes normales et foil
- Statistiques de progression
- Import/Export de données
- Collections publiques

### 👤 Compte utilisateur
- Authentification Discord OAuth
- Profil personnalisable
- Données personnelles exportables (GDPR)
- Suppression de compte

## 🔗 Liens utiles

### Documentation externe
- [Lorcana JSON API](https://lorcanajson.org) - Source des données
- [Prisma Docs](https://www.prisma.io/docs) - ORM utilisé
- [React Query](https://tanstack.com/query/latest) - Gestion d'état
- [Vitest](https://vitest.dev) - Framework de test

### Ressources Lorcana
- [Site officiel Disney Lorcana](https://www.disneylorcana.com)
- [Règles officielles](https://www.disneylorcana.com/rules)
- [Assets officiels Ravensburger](https://brand.ravensburger-group.com)

## 🤝 Contribution

Pour contribuer au projet :
1. Lisez la documentation des fonctionnalités concernées
2. Ajoutez des tests pour vos modifications
3. Assurez-vous que tous les tests passent

## 📝 Changelog

Voir les sections Changelog de chaque fichier de fonctionnalité :
- [Changelog Cartes](./CARDS_FEATURE.md#changelog)
- [Changelog Decks](./DECKS_FEATURE.md#changelog)
- [Changelog Collection](./COLLECTION_FEATURE.md#changelog)

## 📄 Licence

ISC License

---

**🎉 Documentation complète et à jour !**

Pour toute question, consultez la documentation appropriée ou créez une issue sur GitHub.
