---
name: add-lorcana-set
description: Use when adding a new Lorcana set / chapter / expansion to LorcaHub (a new set releases every quarter) — wiring its acronym, collection logos, tournament banner and CORE rotation. Triggers include "nouveau chapitre", "new set", "set 14", "ajouter une extension", a new tournament-assets image, or new files under public/logo/sets.
---

# Add a new Lorcana set to LorcaHub

## Overview
A new Lorcana chapter ships roughly every quarter. The card data (Set row, names, dates,
legality) arrives automatically via the import (`npm run import:cards`). The **manual** work
is wiring the set's presentation assets (acronym, collection logo, tournament banner) into a
handful of hard-coded maps. This is a reference checklist for that recurring task.

Cards/sets themselves come from the import; CORE legality rotates automatically by date via
`backend/src/utils/coreRotation.ts` — you do **not** hand-edit `coreAllowed`.

## Inputs you need
- `setCode` (e.g. `13`) and 2–3 letter acronym (e.g. `ATV` for *Attack of the Vine!*).
- Tournament banner image → `backend/uploads/tournament-assets/set<N>.<ext>` (jpeg/webp).
- Collection logos → `frontend/public/logo/sets/<NN>_<CODE>_<lang>.png` for `en`, `fr`, `de`, `it`
  (`NN` = number padded to 2 digits, e.g. `13`). Missing locales fall back to EN automatically.

## Checklist (code maps to update)

1. **Acronym + name** — `frontend/src/utils/sets.ts`
   - `SET_ACRONYMS`: `'<N>': '<CODE>'` (must be 3 uppercase letters — a test enforces it).
   - `SET_NAMES`: `'<N>': '<English CardMarket name>'`.

2. **Tests** — `frontend/src/utils/sets.test.ts`
   - Add `toHaveProperty('<N>', '<CODE>')` and `formatSetReference('<N>') === '<N><CODE>'`.

3. **Tournament banner** — TWO maps, keep them **identical**:
   - `backend/src/utils/tournamentBanner.ts` → `SET_BANNERS`
   - `frontend/src/utils/tournamentImages.ts` → `SET_BANNERS`
   - Add `'<N>': '/uploads/tournament-assets/set<N>.<ext>'`. No other logic changes — the banner
     auto-applies to tournaments starting on/after the set's **`prereleaseDate`**.

4. **Collection logo** — `frontend/src/components/collection/SetCollectionBlock.tsx`
   - `SET_LOGO_MAP`: `'<N>': { code: '<LOGO_CODE>', logoNumber: <N> }`.
   - URL built as `/logo/sets/<NN>_<LOGO_CODE>_<lang>.png`; an `onError` handler already falls
     back to EN then hides, so a missing locale logo is safe.

## Gotchas
- **`SET_LOGO_MAP.code` is NOT always the acronym.** Logo filenames use their own code
  (e.g. set 3 acronym `INK` but logo `ITI`; set 8 `JAF` vs `ROJ`). Match the code to the actual
  filenames in `public/logo/sets/`, not to `SET_ACRONYMS`.
- **Two `SET_BANNERS` maps** (backend + frontend) must stay in sync, or the stored vs displayed
  banner diverge.
- Banner switches at **prerelease**, not release date.
- `wil: 'WIL'` in `i18n/.../decks.ts` is the *Willpower* stat abbreviation, NOT a set — leave it.

## Rotation note
When the new set starts a new block, the oldest CORE block rotates out. This is **fully
automatic** and needs no manual step: CORE legality for expansions is date-authoritative
(`backend/src/utils/coreRotation.ts` → `deriveCoreAllowedByDate`, blocks of 4, keep the 2
most-recent released blocks), and an in-app daily scheduler
(`backend/src/config/coreRotationScheduler.ts`, 04:00 + a pass on every backend startup)
runs `recomputeCoreLegality` (`backend/src/services/core/CoreRotationService.ts`) to
materialize `Set.coreAllowed`/`Card.coreAllowed`, re-validate decks and reload caches. The
whole frontend (game-modes/official, /collection, deck + tournament validation) cascades from
those booleans — nothing to hand-edit. Reprints keep their own legal `setCode` (9+), so a
rotated-out card reprinted later stays legal. To force it immediately without waiting for
04:00 or a restart: `npm run recompute:core-legality` (add `-- --dry-run --verbose` to preview).

## Verify
- `cd frontend && npx tsc --noEmit` and `cd backend && npx tsc --noEmit`.
- `cd frontend && npx vitest run src/utils/sets.test.ts`.
- `/collection`: new set block shows its logo (and a missing-locale logo falls back to EN, not a broken image).
- A tournament dated ≥ the set's prereleaseDate, with no `imageUrl`, gets the new banner.
