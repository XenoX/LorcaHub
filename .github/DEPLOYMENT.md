# Guide de Déploiement Automatique

Ce document explique comment fonctionne le déploiement automatique avec GitHub Actions.

## 📋 Vue d'ensemble

Le projet utilise 3 workflows GitHub Actions :

1. **Build Frontend** (`build-frontend.yml`) - Build automatique et commit de `dist/`
2. **Deploy Production** (`deploy-production.yml`) - Déploiement automatique sur le serveur
3. **Update Environment Variables** (`update-env-vars.yml`) - Mise à jour manuelle des variables d'environnement

## 🚀 Flux de travail

### Développement quotidien

```bash
# 1. Travaillez sur une branche feature
git checkout -b feat/ma-nouvelle-feature

# 2. Faites vos modifications (PAS BESOIN de build localement!)
# Modifiez vos fichiers frontend/backend

# 3. Committez SANS builder
git add .
git commit -m "✨ Add new feature"

# 4. Pushez vers GitHub
git push origin feat/ma-nouvelle-feature

# 5. GitHub Actions va automatiquement:
#    - Builder le frontend
#    - Committer dist/ si nécessaire
#    - Pusher le commit de build
```

### Déploiement en production

```bash
# 1. Mergez votre feature dans main
git checkout main
git merge feat/ma-nouvelle-feature

# 2. Pushez vers GitHub
git push origin main

# 3. GitHub Actions va automatiquement:
#    - Builder le frontend
#    - Se connecter au serveur via SSH
#    - Puller les derniers changements
#    - Installer les dépendances backend
#    - Redémarrer le backend
#    - Le frontend est déjà buildé (dist/ commité)
```

## ⚙️ Configuration initiale (à faire une seule fois)

### 1. Générer une clé SSH pour GitHub Actions

```bash
# Sur votre machine locale
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_actions_deploy

# Copier la clé publique sur le serveur
ssh-copy-id -i ~/.ssh/github_actions_deploy.pub user@votre-serveur

# Afficher la clé privée (à copier dans GitHub Secrets)
cat ~/.ssh/github_actions_deploy
```

### 2. Configurer les secrets GitHub

Allez dans : `Settings` → `Secrets and variables` → `Actions` → `New repository secret`

**Secrets obligatoires :**
- `PROD_HOST` : IP ou domaine du serveur (ex: `123.45.67.89`)
- `PROD_USERNAME` : Nom d'utilisateur SSH (ex: `xenox`)
- `PROD_SSH_KEY` : Clé privée SSH complète (contenu de `~/.ssh/github_actions_deploy`)
- `PROD_APP_PATH` : Chemin vers l'app (ex: `/home/xenox/LorcaHub`)

**Secrets optionnels :**
- `PROD_PORT` : Port SSH (défaut: 22)
- `PROD_DATABASE_URL` : URL de la base de données
- `PROD_JWT_SECRET` : Secret JWT
- `PROD_FRONTEND_URL` : URL du frontend (ex: `https://lorcahub.com`)
- `PROD_BACKEND_URL` : URL du backend (ex: `https://api.lorcahub.com`)

Voir [SECRETS.md](./SECRETS.md) pour plus de détails.

### 3. Préparer le serveur de production

```bash
# Sur le serveur
cd /home/xenox/LorcaHub

# Installer PM2 si pas déjà fait
npm install -g pm2

# Premier déploiement manuel
cd backend
npm ci --production
pm2 start dist/index.js --name lorcahub-backend
pm2 save
pm2 startup  # Pour démarrer PM2 au boot

# Configurer PM2 pour auto-restart
pm2 set pm2:autodump true
```

## 🔄 Workflows en détail

### Build Frontend (Automatique)

**Quand:** À chaque push sur `develop`, `main`, ou `feat/**`

**Ce qu'il fait:**
1. Installe Node.js 20
2. Installe les dépendances avec `npm ci`
3. Build avec `npm run build`
4. Commit et push `dist/` si modifié
5. Le commit contient `[skip ci]` pour éviter une boucle

**Résultat:** Vous n'avez plus besoin de builder localement!

### Deploy Production (Automatique)

**Quand:** À chaque push sur `main`

**Ce qu'il fait:**
1. Build le frontend
2. Se connecte au serveur via SSH
3. Crée un backup de l'ancienne version
4. Pull les derniers changements
5. Installe les dépendances backend (`npm ci --production`)
6. Redémarre le backend avec PM2
7. Nettoie les vieux backups (garde les 5 derniers)

**Résultat:** Déploiement automatique en production!

### Update Environment Variables (Manuel)

**Quand:** Déclenché manuellement depuis GitHub

**Comment le lancer:**
1. Allez dans `Actions` → `Update Environment Variables`
2. Cliquez sur `Run workflow`
3. Choisissez la cible (`backend`, `frontend`, ou `both`)
4. Cliquez sur `Run workflow`

**Ce qu'il fait:**
1. Backup les anciens `.env`
2. Crée de nouveaux `.env` avec les secrets GitHub
3. Redémarre les services concernés

## 🔒 Sécurité

### GitHub Environment Protection (Recommandé)

1. Allez dans `Settings` → `Environments` → `New environment`
2. Nom : `production`
3. Ajoutez des règles :
   - ✅ Required reviewers (approbation manuelle)
   - ✅ Deployment branches: `main` uniquement

Ainsi, chaque déploiement en production nécessitera votre approbation.

### Bonnes pratiques

- ✅ Utilisez des clés SSH dédiées pour GitHub Actions
- ✅ Limitez les permissions de l'utilisateur SSH sur le serveur
- ✅ Activez les notifications GitHub pour les déploiements
- ✅ Gardez les backups (le workflow en fait automatiquement)
- ✅ Testez sur `develop` avant de merger dans `main`

## 🐛 Dépannage

### Le workflow échoue avec "Permission denied"

```bash
# Sur le serveur, vérifiez les permissions SSH
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
```

### Le backend ne redémarre pas

Adaptez la commande dans `deploy-production.yml` selon votre setup :

```yaml
# PM2 (par défaut)
pm2 restart lorcahub-backend

# Systemd
sudo systemctl restart lorcahub-backend

# Docker
docker compose restart backend
```

### Le build frontend échoue

```bash
# Vérifiez localement
cd frontend
npm ci
npm run build

# Si ça marche localement, vérifiez les secrets GitHub
```

## 📊 Surveillance des déploiements

### Dans GitHub

- Onglet `Actions` : Voir tous les workflows en cours/terminés
- Badge de status : Ajouter `![Deploy](https://github.com/USER/LorcaHub/workflows/Deploy%20to%20Production/badge.svg)` dans README.md

### Sur le serveur

```bash
# Logs PM2
pm2 logs lorcahub-backend

# Status PM2
pm2 status

# Voir les backups
ls -lh backup-*.tar.gz

# Restaurer un backup si besoin
tar -xzf backup-20241105-143022.tar.gz
```

## 🎯 Workflow typique

```bash
# Lundi : Nouvelle feature
git checkout -b feat/awesome-feature
# ... modifications ...
git commit -am "✨ Add awesome feature"
git push  # GitHub build automatiquement

# Mardi : Tests et review
git push  # Chaque push rebuild automatiquement

# Mercredi : Merge et déploiement
git checkout main
git merge feat/awesome-feature
git push  # Déploiement automatique en prod!

# Jeudi : Hotfix si besoin
git checkout -b fix/critical-bug
# ... fix ...
git commit -am "🐛 Fix critical bug"
git push
git checkout main && git merge fix/critical-bug
git push  # Déploiement immédiat
```

## 📝 Notes

- Le build prend ~2-3 minutes
- Le déploiement prend ~1-2 minutes
- Les backups sont gardés 5 versions
- `[skip ci]` dans un commit évite de déclencher les workflows

## 🔗 Ressources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [SSH Action](https://github.com/appleboy/ssh-action)
- [PM2 Documentation](https://pm2.keymetrics.io/docs/)
