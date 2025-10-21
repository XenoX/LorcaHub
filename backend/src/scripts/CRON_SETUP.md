# Configuration de la Tâche CRON - Import Nocturne

Ce document explique comment configurer une tâche CRON pour exécuter automatiquement l'import des données toutes les nuits.

## 📋 Qu'est-ce que le script fait ?

Le script `importAll.ts` orchestre l'import complet de toutes les données :

1. **Import des Sets** (chapitres/extensions)
   - Récupère tous les sets depuis lorcanajson.org
   - Met à jour ou crée les sets avec leurs traductions (EN, FR, DE, IT)

2. **Import des Cartes**
   - Récupère toutes les cartes depuis lorcanajson.org
   - Met à jour ou crée les cartes avec toutes leurs données
   - Met à jour ou crée les traductions dans les 4 langues

3. **Import des Decks Officiels**
   - Télécharge les decks officiels depuis lorcanajson.org
   - Met à jour les decks existants ou en crée de nouveaux
   - Remplace les cartes des decks avec les données les plus récentes

## 🔄 Mode de fonctionnement : UPSERT

Tous les imports utilisent le mode **UPSERT** (UPDATE + INSERT) :
- ✅ Si la donnée existe : elle est mise à jour
- ✅ Si la donnée n'existe pas : elle est créée
- ✅ Aucune suppression de données

C'est **100% sûr pour la production** !

## 🚀 Exécution Manuelle

Pour tester le script manuellement :

```bash
cd /chemin/vers/LorcaHub/backend
npm run import:all
```

## ⏰ Configuration de la Tâche CRON

### 1. Créer le script shell

Créez un fichier `/~/lorcahub-import.sh` :

```bash
#!/bin/bash

# Chemin vers le projet
PROJECT_DIR="/var/www/lorcahub/backend"

# Chemin vers le fichier de log
LOG_DIR="/var/log/lorcahub"
LOG_FILE="$LOG_DIR/import-$(date +\%Y-\%m-\%d).log"

# Créer le dossier de logs s'il n'existe pas
mkdir -p $LOG_DIR

# Header du log
echo "======================================" >> $LOG_FILE
echo "Import started at $(date)" >> $LOG_FILE
echo "======================================" >> $LOG_FILE

# Aller dans le dossier du projet
cd $PROJECT_DIR

# Charger les variables d'environnement (si nécessaire)
source .env

# Exécuter l'import
npm run import:all >> $LOG_FILE 2>&1

# Footer du log
echo "" >> $LOG_FILE
echo "======================================" >> $LOG_FILE
echo "Import finished at $(date)" >> $LOG_FILE
echo "======================================" >> $LOG_FILE
echo "" >> $LOG_FILE

# Exit code
exit $?
```

### 2. Rendre le script exécutable

```bash
chmod +x ~/lorcahub-import.sh
```

### 3. Configurer la tâche CRON

Ouvrez l'éditeur de crontab :

```bash
crontab -e
```

Ajoutez l'une de ces lignes selon vos besoins :

```bash
# Tous les jours à 3h du matin
0 3 * * * ~/lorcahub-import.sh

# Tous les jours à 2h30 du matin
30 2 * * * ~/lorcahub-import.sh

# Tous les jours à minuit
0 0 * * * ~/lorcahub-import.sh
```

### Format CRON expliqué

```
* * * * * commande
│ │ │ │ │
│ │ │ │ └─── Jour de la semaine (0-7, 0 et 7 = dimanche)
│ │ │ └───── Mois (1-12)
│ │ └─────── Jour du mois (1-31)
│ └───────── Heure (0-23)
└─────────── Minute (0-59)
```

### Exemples supplémentaires

```bash
# Tous les dimanches à 4h
0 4 * * 0 ~/lorcahub-import.sh

# Deux fois par jour (2h et 14h)
0 2,14 * * * ~/lorcahub-import.sh

# Toutes les 6 heures
0 */6 * * * ~/lorcahub-import.sh
```

## 📊 Vérifier les logs

Les logs sont stockés dans `/var/log/lorcahub/` avec un fichier par jour.

Pour voir le dernier log :

```bash
tail -f /var/log/lorcahub/import-$(date +%Y-%m-%d).log
```

Pour voir tous les logs du mois :

```bash
ls -lh /var/log/lorcahub/
```

## 🔍 Vérifier que la tâche CRON fonctionne

Lister les tâches CRON actives :

```bash
crontab -l
```

Vérifier les logs système de CRON :

```bash
grep CRON /var/log/syslog
```

## 🚨 Dépannage

### Le script ne s'exécute pas

1. Vérifier que le script shell est exécutable :
   ```bash
   ls -l ~/lorcahub-import.sh
   ```

2. Vérifier les permissions sur le dossier de logs :
   ```bash
   ls -ld /var/log/lorcahub/
   ```

3. Tester le script manuellement :
   ```bash
   ~/lorcahub-import.sh
   ```

### Erreurs dans les logs

Si vous voyez des erreurs dans les logs, vérifiez :

1. Que la base de données est accessible
2. Que les variables d'environnement sont correctement chargées
3. Que l'API lorcanajson.org est accessible

## 🔧 Configuration pour Production

Pour un serveur de production, quelques ajustements recommandés :

### 1. Utiliser un utilisateur système dédié

```bash
sudo useradd -r -s /bin/bash lorcahub
sudo -u lorcahub crontab -e
```

### 2. Ajouter des notifications par email

Modifiez le script shell pour envoyer un email en cas d'erreur :

```bash
#!/bin/bash
# ... (début du script)

# Exécuter l'import
if ! npm run import:all >> $LOG_FILE 2>&1; then
    echo "Import failed! Check logs at $LOG_FILE" | mail -s "LorcaHub Import Failed" admin@example.com
    exit 1
fi
```

### 3. Rotation des logs

Créez `/etc/logrotate.d/lorcahub` :

```
/var/log/lorcahub/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
}
```

## 📝 Notes

- L'import complet peut prendre plusieurs minutes (5-15 min selon la connexion)
- Il est recommandé de l'exécuter pendant les heures creuses (nuit)
- Les logs sont essentiels pour diagnostiquer les problèmes
- Le script utilise `npm run`, assurez-vous que Node.js et npm sont dans le PATH
