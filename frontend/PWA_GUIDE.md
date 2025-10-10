# Guide du Service Worker et Cache PWA

## 🎉 Service Worker installé avec succès !

Le Service Worker est maintenant configuré et prêt à cacher les images de cartes pour améliorer les performances.

## 📋 Ce qui a été configuré

### 1. **Plugin Vite PWA**
- ✅ Configuration dans `vite.config.ts`
- ✅ Cache automatique des assets (JS, CSS, fonts)
- ✅ Cache runtime pour les images externes (lorcanajson.org)

### 2. **Stratégies de cache**

#### Images de cartes (lorcanajson.org)
- **Stratégie**: Cache First
- **Expiration**: 30 jours
- **Limite**: 500 images maximum
- **Avantage**: Chargement instantané des cartes déjà consultées

#### API calls (/api/...)
- **Stratégie**: Network First
- **Expiration**: 5 minutes
- **Timeout**: 10 secondes
- **Avantage**: Données toujours fraîches, fallback si offline

### 3. **Fichiers créés/modifiés**
- ✅ `vite.config.ts` - Configuration PWA
- ✅ `src/main.tsx` - Enregistrement du SW
- ✅ `src/vite-env.d.ts` - Types TypeScript
- ✅ `index.html` - Meta tags PWA
- ✅ `public/` - Icônes PWA (192x192, 512x512, favicon)

---

## 🧪 Comment tester le Service Worker

### Étape 1 : Démarrer le serveur de dev
```bash
npm run dev
```

### Étape 2 : Ouvrir les DevTools Chrome/Firefox
1. Ouvrir l'application dans le navigateur (http://localhost:5173)
2. Ouvrir DevTools (F12)
3. Aller dans l'onglet **Application** (Chrome) ou **Storage** (Firefox)

### Étape 3 : Vérifier l'enregistrement du SW
1. Dans **Application** > **Service Workers**
2. Vous devriez voir le Service Worker actif
3. Vérifier le statut : "activated and is running"

### Étape 4 : Tester le cache des images
1. Naviguer vers la page des cartes (`/cards`)
2. Laisser les images se charger
3. Dans DevTools > **Application** > **Cache Storage**
4. Ouvrir le cache `lorcana-card-images`
5. Vous devriez voir les URLs des images mises en cache

### Étape 5 : Tester le mode offline
1. Dans DevTools > **Network** > Cocher "Offline"
2. Rafraîchir la page ou naviguer
3. Les images en cache devraient se charger instantanément
4. Les nouvelles images ne se chargeront pas (normal, offline)

---

## 📊 Mesurer les performances

### Avant le cache (première visite)
```bash
# Dans la console du navigateur
performance.getEntriesByType('resource')
  .filter(r => r.name.includes('lorcanajson'))
  .forEach(r => console.log(r.name, r.duration + 'ms'))
```

### Après le cache (visite suivante)
Les images en cache devraient avoir une durée < 10ms (vs 200-500ms avant)

---

## 🔍 Vérifier le cache manuellement

### Dans la console DevTools :
```javascript
// Lister tous les caches
caches.keys().then(console.log)

// Voir le contenu du cache des images
caches.open('lorcana-card-images').then(cache => {
  cache.keys().then(requests => {
    console.log('Images en cache:', requests.length)
    requests.forEach(r => console.log(r.url))
  })
})

// Nettoyer le cache (pour tester)
caches.delete('lorcana-card-images')
```

---

## 🚀 Optimisations futures

### Option 1 : Préchargement intelligent
Précharger les 50 cartes les plus populaires au premier chargement :
```typescript
// À ajouter dans main.tsx
const preloadPopularCards = async () => {
  const popularCards = [...] // IDs des cartes populaires
  // Précharger via fetch
}
```

### Option 2 : Indicateur de cache
Afficher un badge "🟢 Cached" sur les cartes mises en cache :
```typescript
const isImageCached = async (url: string) => {
  const cache = await caches.open('lorcana-card-images')
  const response = await cache.match(url)
  return !!response
}
```

### Option 3 : Notification de mise à jour discrète
Remplacer la popup par une bannière :
```typescript
// Créer un composant Toast/Notification
<Toast>Nouvelle version disponible</Toast>
```

---

## 🐛 Dépannage

### Le Service Worker ne s'enregistre pas
- Vérifier la console pour les erreurs
- S'assurer que le serveur tourne sur HTTP (localhost) ou HTTPS
- Nettoyer le cache du navigateur (Ctrl+Shift+Del)

### Les images ne se mettent pas en cache
- Vérifier le réseau dans DevTools
- S'assurer que les images viennent bien de lorcanajson.org
- Vérifier que le statut HTTP est 200

### Le cache est plein
- Le cache est limité à 500 images
- Les plus anciennes sont supprimées automatiquement
- Nettoyer manuellement : `caches.delete('lorcana-card-images')`

---

## 📝 Notes importantes

1. **HTTPS requis en production** : Le Service Worker nécessite HTTPS (sauf localhost)
2. **Limite de stockage** : ~50 MB par domaine (navigateur)
3. **Compatibilité** : Tous les navigateurs modernes sauf IE11
4. **Mise à jour automatique** : Le SW vérifie les mises à jour toutes les heures

---

## 🎨 Personnalisation des icônes

Les icônes actuelles sont des placeholders. Pour créer vos propres icônes :

1. Créer une image 512x512 px de votre logo
2. Utiliser [realfavicongenerator.net](https://realfavicongenerator.net/) ou [favicon.io](https://favicon.io/)
3. Remplacer les fichiers dans `public/` :
   - `pwa-192x192.png`
   - `pwa-512x512.png`
   - `apple-touch-icon.png`
   - `favicon.ico`

---

## ✅ Prochaines étapes

1. ✅ Tester en développement (localhost)
2. ⬜ Tester en production (avec HTTPS)
3. ⬜ Mesurer les gains de performance
4. ⬜ Créer des icônes personnalisées
5. ⬜ Ajouter des fonctionnalités bonus (préchargement, indicateurs)

---

**Bon test ! 🚀**
