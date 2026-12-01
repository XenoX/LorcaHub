# Contributing to LorcaHub

Thanks for taking the time to contribute! LorcaHub is a community project and every bug report, feature, translation or doc fix helps.

## Table of contents

- [Ways to contribute](#ways-to-contribute)
- [Development setup](#development-setup)
- [Workflow](#workflow)
- [Coding guidelines](#coding-guidelines)
- [Tests](#tests)
- [Database changes](#database-changes)
- [Translations](#translations)
- [Commit messages](#commit-messages)
- [Pull requests](#pull-requests)
- [Reporting a security issue](#reporting-a-security-issue)
- [License](#license)

## Ways to contribute

- **Report a bug**: open an issue with steps to reproduce, what you expected, what happened, and screenshots or console errors if relevant.
- **Suggest a feature**: open an issue describing the use case first. For anything larger than a small fix, please discuss it in an issue before writing code, so we can agree on the approach and avoid wasted work.
- **Fix something**: issues labelled `good first issue` or `help wanted` are a good place to start.
- **Translate**: improve or complete one of the supported languages (see [Translations](#translations)).

## Development setup

Follow the [Getting started](README.md#getting-started) section of the README. In short:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
make install
docker compose up -d
make fresh
make start
```

You do **not** need Discord, Backblaze B2 or Google Maps credentials to work on most features. Features depending on them are simply disabled when the variables are empty.

## Workflow

1. Fork the repository and clone your fork.
2. Create a branch from **`develop`** (not `main`):
   ```bash
   git checkout develop
   git checkout -b feat/short-description   # or fix/..., docs/..., refactor/...
   ```
3. Make your changes, with tests where it makes sense.
4. Make sure everything passes locally (see [Tests](#tests)).
5. Push your branch and open a pull request **against `develop`**.

`main` is the production branch. It is updated by the maintainers from `develop`.

> **Note:** `frontend/dist/` is git-ignored: the production build is made by CI at deploy time.

## Coding guidelines

- **TypeScript everywhere.** Avoid `any` when a proper type is reasonable.
- **Follow the existing structure**:
  - backend: routes in `backend/src/routes`, business logic in `backend/src/services/<domain>`, no business logic in route handlers;
  - frontend: components grouped by domain in `frontend/src/components`, pages in `frontend/src/pages`, API calls in `frontend/src/services`.
- **Keep it focused.** One pull request = one topic. Avoid unrelated refactors or reformatting.
- **No hard-coded secrets, hosts or credentials.** Add new configuration to `backend/src/config/env.ts` and document it in `.env.example`.
- **User-facing text must be translated** (no hard-coded strings in components).
- **Security matters**: validate user input on the backend, never trust the client, and sanitize any user-provided HTML (see `backend/src/utils/sanitizeHtml.ts`).
- Frontend lint: `cd frontend && npm run lint`.

## Tests

```bash
make test            # backend + frontend (Vitest)
make ts              # TypeScript checks
```

Backend tests expect PostgreSQL and Redis to be running (`docker compose up -d`).

End-to-end tests use Playwright:

```bash
cd frontend
npx playwright test -c e2e/playwright.config.ts
```

CI runs the TypeScript checks and the full Vitest suites on every pull request. A PR cannot be merged while CI is red.

When fixing a bug, a test reproducing it is very welcome. When adding a feature, please add tests for the business logic (services, utils, validators).

## Database changes

The schema lives in `backend/prisma/schema.prisma`.

1. Edit the schema.
2. Create a migration with a descriptive name:
   ```bash
   cd backend
   npx prisma migrate dev --name add_something
   ```
3. Commit both the schema change and the generated `prisma/migrations/<timestamp>_<name>/` folder.

Rules:

- **Never edit a migration that has already been merged**: create a new one instead.
- Migrations must contain real SQL (CI rejects empty or comment-only migrations).
- Think about existing production data: provide defaults or a data migration for new required columns.

## Translations

UI translations live in `frontend/src/i18n/locales/<lang>/`, one file per domain. Supported languages: `en`, `fr`, `de`, `es`, `it`.

- English (`en`) is the reference: add every new key there first.
- Add the same key to the other languages. If you can't translate it, copy the English text so nothing is missing, and mention it in the PR.
- Native speakers reviewing existing translations are very welcome!

## Commit messages

We use [gitmoji](https://gitmoji.dev) followed by a short message in English, in the imperative mood:

```
✨ Add playset counter to collection view
🐛 Fix Swiss pairing when a player drops mid-round
♻️ Extract deck validation into its own service
📝 Document the card import process
✅ Add tests for CORE rotation dates
🌐 Complete Italian translations for tournaments
```

Most common: ✨ feature · 🐛 bug fix · ♻️ refactor · 💄 UI/style · ⚡️ performance · ✅ tests · 📝 docs · 🌐 i18n · 🗃️ database · 🔒️ security · ⬆️ dependencies.

## Pull requests

Before opening a PR, check that:

- [ ] the branch is based on `develop` and the PR targets `develop`;
- [ ] `make test` and `make ts` pass;
- [ ] new user-facing text is translated;
- [ ] database changes come with a migration;
- [ ] the PR description explains **what** changes and **why**, with screenshots or a short video for UI changes, and links the related issue (`Closes #123`).

A maintainer will review your PR. Please be patient: this is a side project maintained on free time. Feedback is part of the process and never personal.

## Reporting a security issue

**Please do not report security vulnerabilities through public issues, discussions or pull requests.**

Use GitHub's [private vulnerability reporting](https://github.com/XenoX/LorcaHub/security/advisories/new) or email **contact@lorcahub.com** with:

- a description of the issue and its impact;
- steps to reproduce or a proof of concept;
- any suggestion for a fix.

You will get an answer as soon as possible. Please give us reasonable time to fix the issue before any public disclosure.

## License

By contributing, you agree that your contributions will be licensed under the [AGPL-3.0-or-later](LICENSE) license of the project.

Do not submit content you don't have the right to share (for example copyrighted images, sounds or code under an incompatible license).
