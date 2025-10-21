# Scripts de Démarrage

Ce document explique les scripts utilitaires créés pour faciliter le développement.

## 📜 Scripts Disponibles

### `backend/start.sh` - Démarrage Automatique

Script principal pour démarrer le backend. Il gère automatiquement toutes les étapes nécessaires.

**Ce qu'il fait :**
1. ✅ Vérifie et démarre Docker (PostgreSQL + Redis) si nécessaire
2. ✅ Installe les dépendances npm si `node_modules/` n'existe pas
3. ✅ Applique les migrations Prisma
4. ✅ Importe les cartes depuis LorcanaJSON (uniquement si la base est vide)
5. ✅ Démarre le serveur de développement

**Utilisation :**
```bash
cd backend
./start.sh
```

### `backend/reset-db.sh` - Réinitialisation de la Base

Script pour réinitialiser complètement la base de données. **⚠️ ATTENTION : Supprime toutes les données !**

**Ce qu'il fait :**
1. Demande confirmation
2. Supprime toute la base de données
3. Réapplique toutes les migrations depuis zéro

**Utilisation :**
```bash
cd backend
./reset-db.sh
```

Après le reset, relancez `./start.sh` pour réimporter les cartes.

## 🔄 Gestion des Migrations (Développement)

Pendant le développement, au lieu de créer de nouvelles migrations à chaque modification :

1. **Modifier le schéma Prisma** : Éditez `backend/prisma/schema.prisma`

2. **Mettre à jour la migration initiale** : Éditez directement le fichier SQL :
   ```
   backend/prisma/migrations/20251007123728_init/migration.sql
   ```

3. **Réinitialiser la base** :
   ```bash
   ./reset-db.sh
   ```

4. **Relancer** :
   ```bash
   ./start.sh
   ```

Cette approche permet de garder une seule migration propre pendant le développement.

## 📝 Exemple de Workflow

### Premier démarrage complet
```bash
# 1. Cloner/Initialiser le projet
cd LorcaHub

# 2. Démarrer le backend (tout est automatique)
cd backend
./start.sh

# 3. Dans un autre terminal, démarrer le frontend
cd ../frontend
npm install
npm run dev
```

### Modification du schéma de base de données
```bash
# 1. Éditer le schéma Prisma
nano backend/prisma/schema.prisma

# 2. Éditer la migration SQL initiale
nano backend/prisma/migrations/20251007123728_init/migration.sql

# 3. Réinitialiser la base
cd backend
./reset-db.sh

# 4. Redémarrer (réimporte les cartes automatiquement)
./start.sh
```

### Développement quotidien
```bash
# Terminal 1 - Backend
cd backend
./start.sh

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## 🐛 Dépannage

### "Docker services not running"
Le script démarre automatiquement les services Docker. Si ça échoue :
```bash
cd LorcaHub
docker compose up -d
docker compose ps  # Vérifier que tout tourne
```

### "Cards already imported" mais la base semble vide
Réinitialisez complètement :
```bash
cd backend
./reset-db.sh
./start.sh
```

### Erreur de connexion PostgreSQL
Vérifiez que le container tourne :
```bash
docker compose ps
docker compose logs postgres
```

Si besoin, redémarrez Docker :
```bash
docker compose down
docker compose up -d
```

### Problème avec les migrations Prisma
En développement, le plus simple est de reset :
```bash
cd backend
./reset-db.sh
./start.sh
```

## 📦 Structure des Migrations

```
backend/prisma/migrations/
└── 20251007123728_init/
    └── migration.sql        # Migration initiale consolidée
```

**Important** : Pendant le développement, toutes les modifications du schéma doivent être reflétées dans cette migration initiale. Évitez de créer plusieurs migrations jusqu'au déploiement en production.

## 🚀 Production

Pour la production, vous devrez :
1. Créer de vraies migrations incrémentales (`npx prisma migrate dev`)
2. Ne jamais utiliser `reset-db.sh`
3. Utiliser `npx prisma migrate deploy` pour appliquer les migrations

Les scripts actuels sont conçus pour le **développement** uniquement.
