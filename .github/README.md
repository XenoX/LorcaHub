# GitHub Configuration - LorcaHub

Ce dossier contient la configuration GitHub pour le projet LorcaHub.

## 📁 Structure

```
.github/
├── workflows/
│   └── tests.yml           # Workflow CI pour les tests automatiques
├── BRANCH_PROTECTION.md    # Guide de configuration de la protection de branche
└── README.md               # Ce fichier
```

## 🔄 Workflows

### Tests CI (`workflows/tests.yml`)

Workflow qui s'exécute automatiquement sur chaque Pull Request et push sur `main` ou `develop`.

**Ce qui est testé :**
- ✅ Tests du backend (avec PostgreSQL)
- ✅ Tests du frontend
- ✅ Synthèse globale (échoue si l'un des tests échoue)

**Quand ça s'exécute :**
- Sur chaque Pull Request vers `main` ou `develop`
- Sur chaque push vers `main` ou `develop`

**Durée moyenne :** 3-4 minutes

## 🔒 Protection de Branche

Pour empêcher le merge des Pull Requests si les tests échouent, suivez le guide dans [`BRANCH_PROTECTION.md`](./BRANCH_PROTECTION.md).

**Configuration rapide :**
1. Settings → Branches → Add rule
2. Branch: `main`
3. ☑️ Require status checks: `Tests Summary`
4. Save

## 🚀 Utilisation

### Pour les développeurs

1. **Créez une branche de feature**
   ```bash
   git checkout -b feature/ma-fonctionnalite
   ```

2. **Développez et committez**
   ```bash
   git add .
   git commit -m "feat: ajout de ma fonctionnalité"
   ```

3. **Poussez et créez une PR**
   ```bash
   git push origin feature/ma-fonctionnalite
   ```
   Puis créez une Pull Request sur GitHub

4. **Les tests s'exécutent automatiquement**
   - Attendez que les tests passent (icône verte ✅)
   - Si les tests échouent (icône rouge ❌), corrigez et poussez à nouveau
   - Le merge est automatiquement bloqué si les tests échouent

### Pour les reviewers

- Vérifiez que tous les checks sont verts avant d'approuver
- Le statut des tests est visible dans la PR
- Vous ne pourrez pas merger si les tests échouent

## 🧪 Tester Localement

Avant de pusher, vous pouvez tester localement :

**Backend :**
```bash
cd backend
npm run test:run
```

**Frontend :**
```bash
cd frontend
npm run test:run
```

**Tout en une fois :**
```bash
# Depuis la racine
cd backend && npm run test:run && cd ../frontend && npm run test:run
```

## 📊 Badges de Statut

Vous pouvez ajouter un badge dans le README principal :

```markdown
![Tests](https://github.com/VOTRE-USERNAME/LorcaHub/workflows/Tests%20CI/badge.svg)
```

Remplacez `VOTRE-USERNAME` par votre nom d'utilisateur GitHub.

## 🔧 Maintenance

### Modifier le workflow

1. Éditez `.github/workflows/tests.yml`
2. Committez et poussez
3. Le workflow sera mis à jour automatiquement

### Ajouter un nouveau job

1. Ouvrez `tests.yml`
2. Ajoutez un nouveau job sous `jobs:`
3. Ajoutez-le dans `needs: [...]` du job `tests-summary`

### Variables d'environnement

Les variables d'environnement pour les tests sont définies dans le workflow :
- `DATABASE_URL` - URL de la base de données PostgreSQL de test
- `NODE_ENV` - `test`
- `JWT_SECRET` - Secret JWT pour les tests
- Autres variables Discord pour les tests

## 📝 Conventions

### Nommage des branches

- `feature/nom-fonctionnalite` - Nouvelles fonctionnalités
- `fix/nom-bug` - Corrections de bugs
- `refactor/nom-refactor` - Refactoring
- `docs/nom-doc` - Documentation
- `test/nom-test` - Ajout/modification de tests

### Messages de commit

Suivez la convention [Conventional Commits](https://www.conventionalcommits.org/) :

- `feat:` - Nouvelle fonctionnalité
- `fix:` - Correction de bug
- `refactor:` - Refactoring
- `test:` - Ajout/modification de tests
- `docs:` - Documentation
- `chore:` - Tâches de maintenance

**Exemples :**
```
feat: add collection import feature
fix: correct deck validation logic
test: add tests for card search
docs: update API documentation
```

## 🚨 Dépannage

### Les tests échouent en CI mais passent localement

1. Vérifiez les versions Node.js (CI utilise Node 20)
2. Vérifiez les variables d'environnement
3. Vérifiez la base de données (CI utilise PostgreSQL 15)

### Le workflow ne se déclenche pas

1. Vérifiez que le fichier est dans `.github/workflows/`
2. Vérifiez la syntaxe YAML
3. Consultez l'onglet **Actions** sur GitHub

### Le merge est possible malgré les tests qui échouent

1. Vérifiez la configuration de protection de branche
2. Consultez [`BRANCH_PROTECTION.md`](./BRANCH_PROTECTION.md)

## 📚 Ressources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Protected Branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches)
- [Status Checks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/about-status-checks)
