# Scripts de Base de Données

Ce dossier contient les scripts pour gérer les données de la base de données.

## Scripts Disponibles

### 1. `importCards.ts` - Import des Cartes

Importe toutes les cartes et leurs traductions depuis l'API LorcanaJSON.

**Usage:**
```bash
npm run import:cards
# ou
make import-cards
```

**Fonctionnalités:**
- Importe les sets et leurs traductions (EN, FR, DE, IT)
- Importe les cartes avec toutes leurs propriétés
- Crée les traductions pour chaque carte
- Gère les doublons (ne réimporte pas les cartes existantes)

---

### 2. `createFixtures.ts` - Création de Données de Test

Crée des données de test pour le développement et les démonstrations.

**Usage:**
```bash
npm run fixtures
# ou
make fixtures
```

**Fonctionnalités:**
- ✅ Vérifie si les cartes existent (sinon, les importe automatiquement)
- 👥 Crée 8 utilisateurs de test
- 🎴 Crée 8 decks variés (différentes couleurs, formats, archétypes)
- ❤️ Génère des likes aléatoires sur les decks publics
- 🔄 Gère les doublons (ne recrée pas ce qui existe déjà)

**Données créées:**

| Utilisateur  | Deck               | Couleurs        | Format   | Archétypes            | Public    |
|--------------|--------------------|-----------------|----------|-----------------------|-----------|
| LoraPlayer   | Amber Control      | Amber           | Infinity | Control               | ✅         |
| MickeyFan    | Ruby Aggro         | Ruby            | Infinity | Aggro, Competitive    | ✅         |
| ElsaQueen    | Sapphire Midrange  | Sapphire        | Core     | Midrange              | ✅         |
| StitchLover  | Amber Steel        | Amber, Steel    | Infinity | Control, Competitive  | ✅         |
| BelleDreamer | Emerald Ruby Songs | Emerald, Ruby   | Infinity | Combo, Fun            | ✅         |
| SimbaKing    | Amethyst Steel     | Amethyst, Steel | Core     | Midrange, Competitive | ✅         |
| ArielWaves   | Budget Starter     | Amber           | Infinity | Budget, Fun           | ✅         |
| MulanWarrior | Sapphire Control   | Sapphire        | Core     | Control               | ❌ (privé) |

**Identifiants de test:**
```
Email: lora@example.com
Password: password123

(Tous les utilisateurs de test utilisent le même mot de passe)
```

**Autres comptes:**
- mickey@example.com
- elsa@example.com
- stitch@example.com
- belle@example.com
- simba@example.com
- ariel@example.com
- mulan@example.com

---

## Workflow Recommandé

### Première Installation
```bash
make fresh      # Reset DB + migrations + import cards
make fixtures   # Create test data
```

### Réinitialisation Complète
```bash
make fresh      # Reset everything
make fixtures   # Recreate test data
```

### Ajouter Plus de Données de Test
```bash
npm run fixtures
# ou
make fixtures
```

Le script gère intelligemment les doublons, vous pouvez donc l'exécuter plusieurs fois sans créer de données en double.

---

## Notes Importantes

- 🔍 **Vérification Automatique:** Le script `createFixtures.ts` vérifie automatiquement si les cartes existent avant de créer les fixtures
- 📦 **Import Automatique:** Si aucune carte n'est trouvée, le script lance automatiquement l'import
- 🔄 **Idempotent:** Les scripts peuvent être exécutés plusieurs fois sans créer de doublons
- 🎲 **Likes Aléatoires:** Les likes sont générés aléatoirement (1-5 likes par deck public)
- 🎴 **Cartes Aléatoires:** Les cartes des decks sont sélectionnées aléatoirement parmi les cartes correspondant aux couleurs du deck

---

## Dépannage

### "No cards found in database"
Le script lancera automatiquement l'import des cartes. Patientez quelques minutes.

### "Error creating user"
Vérifiez que la base de données est bien démarrée avec `docker compose up -d`.

### "No cards found for deck"
Assurez-vous que l'import des cartes s'est bien terminé. Lancez manuellement `npm run import:cards` si nécessaire.
