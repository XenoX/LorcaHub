# Debug Tools

Ce dossier contient des outils de debug qui ne doivent **PAS** être exposés en production.

## debug-sw.html

Outil de debug pour le Service Worker.

### Utilisation en développement

Pour utiliser cet outil localement :

1. Ouvrir le fichier directement dans le navigateur :
   ```
   file:///path/to/LorcaHub/frontend/src/debug/debug-sw.html
   ```

2. Ou copier temporairement dans `public/` pour le développement :
   ```bash
   cp src/debug/debug-sw.html public/
   # Après utilisation, supprimer :
   rm public/debug-sw.html
   ```

⚠️ **IMPORTANT** : Ne jamais commiter ce fichier dans le dossier `public/`.
