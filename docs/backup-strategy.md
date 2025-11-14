# Stratégie de Backup PostgreSQL

Ce document décrit la stratégie de backup de la base de données PostgreSQL de LorcaHub, incluant les backups locaux et distants vers Backblaze B2.

## Vue d'ensemble

- **Fréquence** : Toutes les 3 heures
- **Rétention locale** : 7 jours
- **Rétention distante (B2)** : 30 jours
- **Stockage distant** : Backblaze B2
- **Compression** : Format custom PostgreSQL (-F c)

## Architecture

```
┌─────────────────────────────────────┐
│   Serveur Production                │
│                                     │
│  ┌──────────────┐                  │
│  │  PostgreSQL  │                  │
│  └──────┬───────┘                  │
│         │                          │
│         ▼                          │
│  ┌──────────────┐                  │
│  │ Backup Local │ (toutes les 3h)  │
│  │ /var/backups/│                  │
│  └──────┬───────┘                  │
│         │                          │
│         ▼                          │
│  ┌──────────────┐                  │
│  │   rclone     │ (sync immédiat)  │
│  └──────┬───────┘                  │
└─────────┼───────────────────────────┘
          │
          ▼
┌─────────────────────────────────────┐
│   Backblaze B2                      │
│                                     │
│  ✓ Versionning                      │
│  ✓ Retention policy (30 jours)      │
│  ✓ Accessible de partout            │
│  ✓ Haute disponibilité              │
└─────────────────────────────────────┘
```

## Installation et Configuration

### 1. Créer un compte Backblaze B2

1. Créer un compte sur [Backblaze B2](https://www.backblaze.com/b2/sign-up.html)
   - Plan gratuit : 10 GB de stockage
   - Coût après : ~$0.005/GB/mois

2. Créer un Bucket :
   - Aller dans **Buckets** → **Create a Bucket**
   - Nom : `lorcahub-backups`
   - Files in Bucket : **Private**
   - Default Encryption : **Disable** (optionnel)
   - Object Lock : **Disable**

3. Créer une Application Key :
   - Aller dans **App Keys** → **Add a New Application Key**
   - Name of Key : `lorcahub-backup-key`
   - Allow access to Bucket(s) : `lorcahub-backups`
   - Type of Access : **Read and Write**
   - **⚠️ IMPORTANT** : Copier et sauvegarder :
     - `keyID` (Account ID)
     - `applicationKey` (ne sera plus visible après)

### 2. Installer rclone

```bash
# Installer rclone
curl https://rclone.org/install.sh | sudo bash

# Vérifier l'installation
rclone version
```

### 3. Configurer rclone pour Backblaze B2

```bash
# Lancer la configuration interactive
rclone config
```

**Étapes de configuration :**

```
n) New remote
name> b2
Storage> backblaze
  (ou taper le numéro correspondant à "Backblaze B2")

account> <Votre keyID>
  (Coller le keyID copié depuis Backblaze)

key> <Votre applicationKey>
  (Coller l'applicationKey copiée depuis Backblaze)

endpoint>
  (Laisser vide, appuyer sur Entrée)

y) Yes this is OK
q) Quit config
```

**Tester la connexion :**

```bash
# Lister les buckets
rclone lsd b2:

# Devrait afficher :
#           -1 2024-01-14 12:00:00        -1 lorcahub-backups
```

### 4. Créer les répertoires nécessaires

```bash
# Créer les répertoires de backup et logs
sudo mkdir -p /var/backups/lorcahub/postgresql
sudo mkdir -p /var/log/lorcahub

# Donner les permissions appropriées
sudo chown postgres:postgres /var/backups/lorcahub/postgresql
sudo chmod 700 /var/backups/lorcahub/postgresql
```

### 5. Créer le script de backup

Créer le fichier `/opt/scripts/backup-postgresql.sh` :

```bash
#!/bin/bash

# Configuration
BACKUP_DIR="/var/backups/lorcahub/postgresql"
DB_NAME="lorcahub_prod"
DB_USER="lorcahub_user"
DB_HOST="localhost"
DB_PORT="5432"
RETENTION_DAYS=7  # Garder les backups locaux pendant 7 jours
RETENTION_DAYS_REMOTE=30  # Garder les backups distants pendant 30 jours
LOG_FILE="/var/log/lorcahub/postgresql-backup.log"

# Configuration Backblaze B2
B2_REMOTE="b2:lorcahub-backups"  # À configurer avec rclone
ENABLE_B2_SYNC=true  # Mettre à false pour désactiver le sync B2

# Créer le répertoire de backup s'il n'existe pas
mkdir -p "$BACKUP_DIR"

# Nom du fichier avec timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/lorcahub_backup_$TIMESTAMP.sql.gz"

# Logger la date de début
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting backup..." >> "$LOG_FILE"

# Faire le backup avec pg_dump et compression
pg_dump \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -F c \
  -f "$BACKUP_FILE.tmp"

# Vérifier si le backup a réussi
if [ $? -eq 0 ]; then
  # Renommer le fichier temporaire
  mv "$BACKUP_FILE.tmp" "$BACKUP_FILE"

  # Calculer la taille du backup
  BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup completed successfully: $BACKUP_FILE ($BACKUP_SIZE)" >> "$LOG_FILE"

  # Sync vers Backblaze B2
  if [ "$ENABLE_B2_SYNC" = true ]; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Syncing backup to Backblaze B2..." >> "$LOG_FILE"

    rclone copy "$BACKUP_FILE" "$B2_REMOTE/postgresql" \
      --transfers 4 \
      --checkers 8 \
      --retries 3 \
      --low-level-retries 10 \
      --stats 1m \
      --stats-one-line

    if [ $? -eq 0 ]; then
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✅ Backup synced to B2 successfully" >> "$LOG_FILE"

      # Nettoyer les vieux backups sur B2 (plus anciens que RETENTION_DAYS_REMOTE)
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] Cleaning old B2 backups (older than $RETENTION_DAYS_REMOTE days)..." >> "$LOG_FILE"
      rclone delete "$B2_REMOTE/postgresql" \
        --min-age ${RETENTION_DAYS_REMOTE}d \
        --rmdirs

      if [ $? -eq 0 ]; then
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] Old B2 backups cleaned" >> "$LOG_FILE"
      else
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] ⚠️  WARNING: Failed to clean old B2 backups" >> "$LOG_FILE"
      fi
    else
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] ❌ ERROR: Failed to sync backup to B2!" >> "$LOG_FILE"
      # Ne pas échouer le script si le sync B2 échoue
    fi
  fi

  # Rotation: supprimer les backups locaux plus anciens que RETENTION_DAYS
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Cleaning old local backups (older than $RETENTION_DAYS days)..." >> "$LOG_FILE"
  find "$BACKUP_DIR" -name "lorcahub_backup_*.sql.gz" -type f -mtime +$RETENTION_DAYS -delete

  # Afficher le nombre de backups locaux restants
  BACKUP_COUNT=$(ls -1 "$BACKUP_DIR"/lorcahub_backup_*.sql.gz 2>/dev/null | wc -l)
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Total local backups retained: $BACKUP_COUNT" >> "$LOG_FILE"
else
  # Supprimer le fichier temporaire en cas d'erreur
  rm -f "$BACKUP_FILE.tmp"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Backup failed!" >> "$LOG_FILE"
  exit 1
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup process completed." >> "$LOG_FILE"
echo "" >> "$LOG_FILE"
```

**Rendre le script exécutable :**

```bash
sudo chmod +x /opt/scripts/backup-postgresql.sh
```

### 6. Configurer le cron

```bash
# Éditer la crontab
sudo crontab -e

# Ajouter cette ligne pour un backup toutes les 3 heures
0 */3 * * * /opt/scripts/backup-postgresql.sh
```

**Exemples d'horaires alternatifs :**

```bash
# Toutes les heures
0 * * * * /opt/scripts/backup-postgresql.sh

# Tous les jours à 2h du matin
0 2 * * * /opt/scripts/backup-postgresql.sh

# Toutes les 6 heures
0 */6 * * * /opt/scripts/backup-postgresql.sh
```

## Utilisation

### Tester le script manuellement

```bash
# Exécuter le backup
sudo /opt/scripts/backup-postgresql.sh

# Vérifier les logs
tail -f /var/log/lorcahub/postgresql-backup.log
```

### Lister les backups locaux

```bash
ls -lh /var/backups/lorcahub/postgresql/
```

### Lister les backups sur Backblaze B2

```bash
# Lister tous les fichiers
rclone ls b2:lorcahub-backups/postgresql

# Avec plus de détails
rclone lsl b2:lorcahub-backups/postgresql

# Afficher la taille totale
rclone size b2:lorcahub-backups/postgresql
```

### Télécharger un backup depuis B2

```bash
# Lister les backups disponibles
rclone ls b2:lorcahub-backups/postgresql

# Télécharger un backup spécifique
rclone copy b2:lorcahub-backups/postgresql/lorcahub_backup_20250114_120000.sql.gz /tmp/

# Ou télécharger tous les backups
rclone sync b2:lorcahub-backups/postgresql /tmp/backups-restore/
```

## Restauration

### Restaurer depuis un backup local

```bash
# 1. Arrêter les services utilisant la base
sudo systemctl stop lorcahub-backend
sudo systemctl stop lorcahub-frontend

# 2. Se connecter à PostgreSQL
sudo -u postgres psql

# 3. Supprimer et recréer la base (dans psql)
DROP DATABASE lorcahub_prod;
CREATE DATABASE lorcahub_prod OWNER lorcahub_user;
\q

# 4. Restaurer le backup
pg_restore \
  -h localhost \
  -p 5432 \
  -U lorcahub_user \
  -d lorcahub_prod \
  -v \
  /var/backups/lorcahub/postgresql/lorcahub_backup_20250114_120000.sql.gz

# 5. Redémarrer les services
sudo systemctl start lorcahub-backend
sudo systemctl start lorcahub-frontend
```

### Restaurer depuis Backblaze B2

```bash
# 1. Télécharger le backup depuis B2
rclone copy b2:lorcahub-backups/postgresql/lorcahub_backup_20250114_120000.sql.gz /tmp/

# 2. Suivre les étapes de restauration ci-dessus avec le fichier téléchargé
pg_restore -h localhost -U lorcahub_user -d lorcahub_prod /tmp/lorcahub_backup_20250114_120000.sql.gz
```

## Disaster Recovery (Nouveau serveur)

Si ton serveur est complètement perdu et que tu dois tout recréer sur un nouveau serveur :

### 1. Installer PostgreSQL et rclone sur le nouveau serveur

```bash
# Installer PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Installer rclone
curl https://rclone.org/install.sh | sudo bash
```

### 2. Configurer rclone avec les mêmes credentials

```bash
rclone config
# Utiliser les mêmes keyID et applicationKey que précédemment
```

### 3. Recréer la base de données

```bash
# Se connecter à PostgreSQL
sudo -u postgres psql

# Créer l'utilisateur et la base
CREATE USER lorcahub_user WITH PASSWORD 'ton_password';
CREATE DATABASE lorcahub_prod OWNER lorcahub_user;
GRANT ALL PRIVILEGES ON DATABASE lorcahub_prod TO lorcahub_user;
\q
```

### 4. Télécharger le dernier backup depuis B2

```bash
# Lister les backups disponibles
rclone ls b2:lorcahub-backups/postgresql

# Télécharger le plus récent
rclone copy b2:lorcahub-backups/postgresql/lorcahub_backup_XXXXXXXX_XXXXXX.sql.gz /tmp/
```

### 5. Restaurer la base

```bash
pg_restore \
  -h localhost \
  -U lorcahub_user \
  -d lorcahub_prod \
  -v \
  /tmp/lorcahub_backup_XXXXXXXX_XXXXXX.sql.gz
```

### 6. Réinstaller et redémarrer l'application

```bash
# Cloner le projet
git clone https://github.com/XenoX/LorcaHub.git

# Configurer et démarrer l'application
# (voir la documentation d'installation principale)
```

## Monitoring et Alertes

### Vérifier les logs régulièrement

```bash
# Voir les derniers backups
tail -n 50 /var/log/lorcahub/postgresql-backup.log

# Chercher les erreurs
grep "ERROR" /var/log/lorcahub/postgresql-backup.log

# Chercher les warnings
grep "WARNING" /var/log/lorcahub/postgresql-backup.log
```

### Script de vérification de santé

Créer `/opt/scripts/check-backup-health.sh` :

```bash
#!/bin/bash

LOG_FILE="/var/log/lorcahub/postgresql-backup.log"
BACKUP_DIR="/var/backups/lorcahub/postgresql"
MAX_AGE_HOURS=4  # Alerter si le dernier backup a plus de 4h

# Vérifier la date du dernier backup
LATEST_BACKUP=$(ls -t "$BACKUP_DIR"/lorcahub_backup_*.sql.gz 2>/dev/null | head -n 1)

if [ -z "$LATEST_BACKUP" ]; then
  echo "❌ CRITICAL: No backup found!"
  exit 1
fi

# Calculer l'âge du dernier backup
BACKUP_AGE=$(($(date +%s) - $(stat -c %Y "$LATEST_BACKUP")))
BACKUP_AGE_HOURS=$((BACKUP_AGE / 3600))

if [ $BACKUP_AGE_HOURS -gt $MAX_AGE_HOURS ]; then
  echo "⚠️  WARNING: Last backup is $BACKUP_AGE_HOURS hours old (> $MAX_AGE_HOURS hours)"
  exit 1
else
  echo "✅ OK: Last backup is $BACKUP_AGE_HOURS hours old"
fi

# Vérifier s'il y a des erreurs récentes dans les logs
RECENT_ERRORS=$(tail -n 100 "$LOG_FILE" | grep -c "ERROR")

if [ $RECENT_ERRORS -gt 0 ]; then
  echo "⚠️  WARNING: Found $RECENT_ERRORS recent errors in backup logs"
  tail -n 20 "$LOG_FILE" | grep "ERROR"
  exit 1
fi

echo "✅ All backup health checks passed"
```

## Coûts estimés

**Backblaze B2 :**
- Stockage : $0.005/GB/mois
- Téléchargement : Premier 1GB/jour gratuit, puis $0.01/GB
- Transactions : Incluses dans le prix

**Exemple pour LorcaHub :**
- Taille base : ~500 MB compressé
- Backups 30 jours : ~15 GB total
- **Coût mensuel : ~$0.08/mois** (quasi gratuit)

## Sécurité

### Permissions des fichiers de backup

```bash
# Les backups doivent être lisibles uniquement par postgres
sudo chown postgres:postgres /var/backups/lorcahub/postgresql/*
sudo chmod 600 /var/backups/lorcahub/postgresql/*
```

### Chiffrement des credentials rclone

Les credentials rclone sont stockés dans `~/.config/rclone/rclone.conf`. Pour plus de sécurité :

```bash
# Définir un password pour chiffrer la config rclone
rclone config

# s) Set configuration password
# Password> [Votre mot de passe]
```

### Activer le chiffrement côté serveur (optionnel)

Dans Backblaze B2, tu peux activer le Server-Side Encryption (SSE) pour chiffrer les fichiers au repos.

## Troubleshooting

### Le backup local fonctionne mais pas le sync B2

```bash
# Vérifier la connexion à B2
rclone lsd b2:

# Tester manuellement le copy
rclone copy /var/backups/lorcahub/postgresql/lorcahub_backup_20250114_120000.sql.gz b2:lorcahub-backups/postgresql -v

# Vérifier les permissions du bucket
rclone about b2:lorcahub-backups
```

### Erreur "pg_dump: error: connection to server failed"

```bash
# Vérifier que PostgreSQL est démarré
sudo systemctl status postgresql

# Vérifier les credentials
sudo -u postgres psql -h localhost -U lorcahub_user -d lorcahub_prod
```

### Espace disque insuffisant

```bash
# Vérifier l'espace disque
df -h /var/backups

# Réduire RETENTION_DAYS si nécessaire
# Ou augmenter l'espace disque

# Nettoyer manuellement les vieux backups
find /var/backups/lorcahub/postgresql -name "*.sql.gz" -mtime +3 -delete
```

## Checklist de test

À faire régulièrement (tous les 3 mois) :

- [ ] Tester une restauration complète depuis un backup local
- [ ] Tester une restauration complète depuis B2
- [ ] Vérifier que les backups sont bien sur B2
- [ ] Vérifier que les anciens backups sont bien supprimés
- [ ] Vérifier les logs pour des erreurs
- [ ] Vérifier l'espace disque disponible
- [ ] Tester le disaster recovery complet sur un serveur de test
