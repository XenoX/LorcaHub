# Configuration de Google Places API pour l'autocomplétion de localisation

## Étapes de configuration

### 1. Obtenir une clé API Google Maps

1. Aller sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créer un nouveau projet ou sélectionner un projet existant
3. Activer l'API "Places API" et "Maps JavaScript API"
4. Créer des identifiants (clé API)
5. Restreindre la clé API pour la sécurité :
   - Restrictions d'application : Référents HTTP (sites web)
   - Ajouter vos domaines autorisés
   - Restrictions d'API : Limiter aux APIs Places et Maps JavaScript

### 2. Installer les types TypeScript

```bash
cd frontend
npm install --save-dev @types/google.maps
```

### 3. Ajouter la clé API aux variables d'environnement

**Fichier: `frontend/.env`**
```env
VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```

**Fichier: `frontend/.env.production`**
```env
VITE_GOOGLE_MAPS_API_KEY=your_production_api_key_here
```

### 4. Redémarrer le serveur de développement

```bash
make start
```

## Fonctionnalités implémentées

- ✅ Composant `LocationAutocomplete` avec autocomplétion Google Places
- ✅ Hook `useGooglePlaces` pour charger le script Google Maps
- ✅ Intégré dans les modales de création et modification d'équipe
- ✅ Fallback gracieux : si la clé API n'est pas configurée, affiche un input normal avec un message informatif
- ✅ Support multilingue (français par défaut)
- ✅ Restriction aux villes uniquement pour une meilleure UX

## Comportement

- **Avec clé API** : L'utilisateur tape et obtient des suggestions de villes en temps réel
- **Sans clé API** : Un input texte normal s'affiche avec un message indiquant que l'autocomplétion n'est pas disponible

## Coût

Google Places API offre :
- 💰 $200 de crédit mensuel gratuit
- 📍 ~28 000 requêtes d'autocomplétion gratuites par mois
- 💡 Largement suffisant pour un usage normal de LorcaHub

## Sécurité

⚠️ **Important** : Ne jamais committer les clés API dans le dépôt Git !
- Les fichiers `.env` sont déjà dans `.gitignore`
- Utiliser des clés différentes pour développement et production
- Configurer les restrictions d'API dans Google Cloud Console
