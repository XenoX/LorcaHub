# GitHub Secrets Configuration

Ce fichier documente les secrets nécessaires pour les workflows GitHub Actions.

## Configuration des Secrets

Allez dans votre repository GitHub : **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

### Secrets requis pour le déploiement en production

| Nom du Secret | Description | Exemple |
|---------------|-------------|---------|
| `PROD_HOST` | Adresse IP ou nom de domaine du serveur | `123.45.67.89` ou `server.example.com` |
| `PROD_USERNAME` | Nom d'utilisateur SSH | `xenox` ou `root` |
| `PROD_SSH_KEY` | Clé privée SSH (contenu complet du fichier) | Contenu de `~/.ssh/id_rsa` ou `~/.ssh/id_ed25519` |
| `PROD_PORT` | Port SSH (optionnel, défaut: 22) | `22` ou `2222` |
| `PROD_APP_PATH` | Chemin absolu vers l'application sur le serveur | `/home/xenox/LorcaHub` |

### Variables d'environnement pour l'application (optionnel)

Si vous voulez aussi déployer les variables d'environnement depuis GitHub:

| Nom du Secret | Description | Exemple |
|---------------|-------------|---------|
| `PROD_DATABASE_URL` | URL de connexion à la base de données | `postgresql://user:pass@localhost:5432/lorcahub` |
| `PROD_JWT_SECRET` | Secret pour les JWT | `your-super-secret-key-here` |
| `PROD_FRONTEND_URL` | URL du frontend | `https://lorcahub.com` |
| `PROD_BACKEND_URL` | URL du backend | `https://api.lorcahub.com` |

## Comment générer une clé SSH pour GitHub Actions

Si vous n'avez pas encore de clé SSH dédiée pour le déploiement:

```bash
# Sur votre machine locale
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_actions_deploy

# Copier la clé publique sur le serveur
ssh-copy-id -i ~/.ssh/github_actions_deploy.pub user@server

# Afficher la clé privée pour la copier dans GitHub Secrets
cat ~/.ssh/github_actions_deploy
```

## Comment ajouter un secret dans GitHub

1. Allez sur : `https://github.com/VOTRE_USER/LorcaHub/settings/secrets/actions`
2. Cliquez sur **"New repository secret"**
3. Nom : `PROD_HOST` (par exemple)
4. Valeur : `123.45.67.89` (votre IP)
5. Cliquez sur **"Add secret"**
6. Répétez pour chaque secret

## Environment Protection (optionnel mais recommandé)

Pour plus de sécurité, vous pouvez créer un environnement "production" avec des règles:

1. Allez dans **Settings** → **Environments** → **New environment**
2. Nom : `production`
3. Configurez les règles :
   - ✅ **Required reviewers** : Demander une approbation manuelle avant déploiement
   - ✅ **Wait timer** : Attendre X minutes avant déploiement
   - ✅ **Deployment branches** : Limiter aux branches `main` uniquement

## Test du déploiement

Une fois les secrets configurés, pour tester:

```bash
# Commitez et pushez sur main
git add .
git commit -m "Test deployment"
git push origin main

# Surveillez l'exécution dans l'onglet "Actions" de GitHub
```

## Déploiement manuel depuis l'interface GitHub

Vous pouvez aussi déclencher un déploiement manuellement :
1. Allez dans l'onglet **"Actions"**
2. Sélectionnez **"Deploy to Production"**
3. Cliquez sur **"Run workflow"**
4. Sélectionnez la branche `main`
5. Cliquez sur **"Run workflow"**

## Structure attendue sur le serveur

Le workflow suppose cette structure sur le serveur :

```
/home/xenox/LorcaHub/
├── frontend/
│   ├── dist/          # Buildé par GitHub Actions et commité
│   └── package.json
├── backend/
│   ├── dist/          # Compilé TypeScript (si applicable)
│   ├── src/
│   └── package.json
├── .git/
└── ...
```

## Dépannage

### Erreur: Permission denied (publickey)
- Vérifiez que la clé SSH est correctement ajoutée dans les secrets
- Vérifiez que la clé publique est bien dans `~/.ssh/authorized_keys` sur le serveur
- Vérifiez les permissions : `chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys`

### Erreur: npm ci failed
- Vérifiez que Node.js est installé sur le serveur
- Vérifiez que `package-lock.json` existe

### Le backend ne redémarre pas
- Adaptez la commande de redémarrage dans le workflow selon votre setup (PM2, systemd, docker, etc.)
