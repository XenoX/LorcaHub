<p align="center">
  <img src="frontend/public/lorcahub_gold_logo.png" alt="LorcaHub" width="120" />
</p>

<h1 align="center">LorcaHub</h1>

<p align="center">
  The community platform for <strong>Disney Lorcana TCG</strong> players: deck building, collection tracking, tournaments, teams and more.
</p>

<p align="center">
  <a href="https://lorcahub.com">lorcahub.com</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="LICENSE">License (AGPL-3.0)</a>
</p>

<p align="center">
  <img src="frontend/public/screenshots/deck.png" alt="Deck builder" width="45%" />
  <img src="frontend/public/screenshots/collection.png" alt="Collection" width="45%" />
</p>

---

## Features

- **Deck builder**: search and filters, live format validation (CORE / Infinity), stats, sharing, image and PDF export, likes, public deck browsing
- **Collection**: per-finish quantities (normal / foil / special), wishlist, playset tracking, CardMarket prices, sharing
- **Tournaments**: Swiss pairing and single elimination, standings, match reporting, decklist submission, in-match chat, real-time updates
- **Teams and creators**: team pages with map, content creator directory
- **Duels and tools**: online duel rooms, lore counter, deck play tracking and stats
- **Card data**: automatic import of every set, errata, CORE rotation computed from release dates
- **Multilingual UI**: English, French, German, Spanish and Italian
- **PWA**: installable, with offline asset caching

## Tech stack

| Layer    | Stack |
|----------|-------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, i18next, Socket.io client |
| Backend  | Node.js 20+, Express, TypeScript, Prisma (PostgreSQL), Redis, Socket.io, JWT + Discord OAuth2 |
| Storage  | PostgreSQL 16, Redis 7, Backblaze B2 (S3-compatible) for images |
| Tests    | Vitest (backend and frontend), Playwright (e2e) |

## Getting started

### Prerequisites

- Node.js 20+ and npm
- Docker and Docker Compose (for PostgreSQL and Redis)
- `make` (optional but recommended)

### Quick start

```bash
git clone https://github.com/XenoX/LorcaHub.git
cd LorcaHub

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

make install          # install backend + frontend dependencies
docker compose up -d  # start PostgreSQL + Redis
make fresh            # reset the DB, run migrations and import cards
make start     # start Docker + backend (http://localhost:3000) + frontend (http://localhost:5173)
```

Run `make help` to list every available command.

<details>
<summary>Without make</summary>

```bash
docker compose up -d

cd backend
npm install
npx prisma migrate deploy
npx prisma generate
npm run import:cards   # first run only
npm run dev            # http://localhost:3000

# in another terminal
cd frontend
npm install
npm run dev            # http://localhost:5173
```

</details>

### Environment variables

Defaults in `backend/.env.example` and `frontend/.env.example` work out of the box for local development. Only a few features need external credentials, and the app runs fine without them:

| Variable | Needed for |
|----------|------------|
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Discord login: create an app on the [Discord Developer Portal](https://discord.com/developers/applications) with `http://localhost:3000/auth/discord/callback` as OAuth2 redirect |
| `B2_*` | Uploading images to Backblaze B2 |
| `VITE_GOOGLE_MAPS_API_KEY` | Location autocomplete on team pages: a [Google Cloud](https://console.cloud.google.com/) key with Places API and Maps JavaScript API enabled |

Never commit a real `.env` file: they are git-ignored.

## Useful commands

```bash
make test            # backend + frontend tests
make test-backend    # backend tests only
make test-frontend   # frontend tests only
make fresh           # reset the DB, run migrations, re-import cards (deletes local data)
make import-cards    # re-import card data
make ts              # TypeScript checks

cd backend && npx prisma studio   # database GUI
```

## Project structure

```
LorcaHub/
├── backend/
│   ├── prisma/              # Prisma schema and migrations
│   └── src/
│       ├── config/          # env, database, Redis, Socket.io setup
│       ├── middleware/      # auth, CSRF, rate limiting, errors
│       ├── routes/          # Express routes (/api/*)
│       ├── services/        # business logic, grouped by domain
│       ├── scripts/         # card imports and maintenance scripts
│       └── server.ts
├── frontend/
│   ├── public/              # static assets (logos, sounds, PWA icons)
│   ├── e2e/                 # Playwright tests
│   └── src/
│       ├── components/      # React components, grouped by domain
│       ├── pages/           # routed pages
│       ├── stores/          # Zustand stores
│       ├── services/        # API clients
│       └── i18n/            # translations (en, fr, de, es, it)
└── docker-compose.yml       # PostgreSQL + Redis for local dev
```

## Deployment

Production runs as a single Docker image: nginx serves the frontend and proxies the Node API. See the [`Dockerfile`](Dockerfile) for build arguments and runtime environment.

The image is built and pushed to GitHub Container Registry by the *Build & Push Docker image* workflow, then deployed with [Dokploy](https://dokploy.com).

```bash
docker build --build-arg VITE_API_URL=https://your-domain.com -t lorcahub .
docker run -p 8080:8080 --env-file backend/.env -v lorcahub_uploads:/app/backend/uploads lorcahub
```

## Contributing

Contributions are welcome: bug reports, features, translations and docs. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

Found a security issue? **Do not open a public issue.** See the [security section](CONTRIBUTING.md#reporting-a-security-issue).

## License

LorcaHub's source code is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-or-later).
If you run a modified version of LorcaHub as a network service, you must make your modified source code available to its users.

## Disclaimer

LorcaHub is an unofficial, fan-made project. It is not affiliated with, endorsed, sponsored or approved by Disney or Ravensburger.
Disney Lorcana, card names, card images, set logos and related artwork are trademarks and/or copyrights of Disney and Ravensburger. These assets are **not** covered by the AGPL license of this repository.
Card data is provided by [LorcanaJSON](https://lorcanajson.org) and errata by [hexastix](https://hexastix.github.io).
