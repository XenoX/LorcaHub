# Cache Invalidation Strategy

## Comment ça fonctionne ?

LorcaHub utilise plusieurs mécanismes pour garantir que les utilisateurs obtiennent toujours la dernière version de l'application après une mise en production :

### 1. Vite Build Hashing (automatique)

Vite génère automatiquement des hashes uniques pour tous les fichiers JS/CSS lors du build :
- `index-a1b2c3d4.js` au lieu de `index.js`
- Ces hashes changent à chaque modification du fichier
- Les navigateurs téléchargent automatiquement les nouveaux fichiers

### 2. Service Worker avec mise à jour intelligente

Le Service Worker (PWA) vérifie automatiquement les mises à jour :
- **Toutes les 30 minutes** : vérification périodique
- **Au focus de la fenêtre** : quand l'utilisateur revient sur l'onglet (max 1 fois par 5 minutes)
- **Type : `prompt`** : l'utilisateur est notifié et peut choisir quand mettre à jour

### 3. Notification élégante de mise à jour

Quand une nouvelle version est détectée :
- Un composant `UpdateNotification` s'affiche en haut à droite
- L'utilisateur peut choisir de mettre à jour immédiatement ou plus tard
- Le rechargement se fait proprement avec `updateSW(true)`

### 4. Workbox Configuration

Dans `vite.config.ts`, Workbox est configuré pour :
- `cleanupOutdatedCaches: true` : supprime les anciens caches
- Cache les assets statiques (JS, CSS, fonts, images)
- Stratégie `NetworkFirst` pour les appels API
- Stratégie `CacheFirst` pour les images de cartes (avec expiration de 30 jours)

## Pour les développeurs

### Forcer une mise à jour en production

1. Build l'application : `npm run build`
2. Deploy le nouveau build
3. Les utilisateurs connectés verront la notification dans les 30 minutes maximum
4. Les nouveaux visiteurs obtiennent automatiquement la dernière version

### Tester en local

```bash
# Build production
npm run build

# Servir le build
npm run preview

# Ouvrir dans le navigateur et observer les logs console
```

### Debugging

- Ouvrir DevTools → Application → Service Workers
- Observer les logs console : `🔍 Vérification des mises à jour...`
- Forcer l'update : `registration.update()` dans la console

### Cache des images de cartes

Les images de cartes sont cachées pendant 30 jours pour améliorer les performances :
- Cache name : `lorcana-card-images`
- Max entries : 500 images
- Expiration : 30 jours

Pour vider ce cache en local :
1. DevTools → Application → Cache Storage
2. Supprimer `lorcana-card-images`

## Configuration files

- **`vite.config.ts`** : Configuration Vite et PWA/Workbox
- **`src/main.tsx`** : Enregistrement du Service Worker et gestion des mises à jour
- **`src/components/UpdateNotification.tsx`** : Composant de notification

## Stratégie de cache par type de contenu

| Type | Stratégie | Expiration | Notes |
|------|-----------|------------|-------|
| JS/CSS/Fonts | Précache | Versionné | Hash automatique par Vite |
| API calls | NetworkFirst | 5 minutes | Toujours à jour si réseau disponible |
| Images cartes | CacheFirst | 30 jours | Les images ne changent jamais |
| Auth routes | No cache | - | Jamais cachées pour la sécurité |

## Références

- [Vite PWA Plugin](https://vite-pwa-org.netlify.app/)
- [Workbox Strategies](https://developer.chrome.com/docs/workbox/modules/workbox-strategies/)
- [Service Worker Lifecycle](https://web.dev/service-worker-lifecycle/)
