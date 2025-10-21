# LorcaHub - Online Platform

An online platform for Disney Lorcana TCG with deck building, real-time gameplay, and competitive ranking.

## 📚 Documentation

**[📖 Documentation complète](./docs/)** - Consultez le dossier `docs/` pour la documentation détaillée :
- **[Cartes](./docs/CARDS_FEATURE.md)** - Recherche et filtrage avancé
- **[Decks](./docs/DECKS_FEATURE.md)** - Création et gestion de decks
- **[Collection](./docs/COLLECTION_FEATURE.md)** - Gestion de collection personnelle
- **[Scripts](./docs/SCRIPTS.md)** - Scripts npm disponibles
- **[Direction artistique](./docs/lorcahub-direction-artistique.md)** - Charte graphique

## Tech Stack

### Backend
- Node.js 20+ with TypeScript
- Express.js
- PostgreSQL 15+ with Prisma ORM
- Redis 7+ for caching and queues
- Socket.io for real-time gameplay
- JWT authentication with bcrypt

### Frontend
- React 18+ with TypeScript
- Vite
- Tailwind CSS
- Zustand for state management
- TanStack Query (React Query)
- Socket.io-client

## Getting Started

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- npm or pnpm
- Make (optional, for Makefile commands)

### Quick Start with Makefile (Recommended)

The project includes a Makefile for easy command management:

```bash
# First time setup
make install        # Install all dependencies (backend + frontend)

# Start everything
make start          # Start Docker + Backend + Frontend

# Run tests
make test           # Run all tests (backend + frontend)

# Reset database
make fresh          # Reset DB, run migrations, import cards

# Stop services
make stop           # Stop Docker containers
```

See all available commands with `make help`.

### Quick Start (Alternative)

**Backend:**
```bash
cd backend
./start.sh
```
The script will automatically:
- Start Docker services (PostgreSQL + Redis) if needed
- Install dependencies if needed
- Run database migrations
- Import cards if needed (first run only)
- Start the development server on http://localhost:3000

**Frontend:**
```bash
cd frontend
npm install  # First time only
npm run dev
```
Frontend will run on http://localhost:5173

### Manual Installation (Alternative)

If you prefer manual control:

1. **Start Docker services**
   ```bash
   docker compose up -d
   ```

2. **Backend setup**
   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   npx prisma generate
   npm run import:cards  # First time only
   npm run dev
   ```

3. **Frontend setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Reset Database (Development Only)

To completely reset the database and start fresh:
```bash
cd backend
./reset-db.sh
```
This will delete all data and re-run migrations.

### Environment Variables

Backend (`.env`):
```env
NODE_ENV=development
PORT=3000
DATABASE_URL="postgresql://lorcahub:lorcahub_password@localhost:5432/lorcahub"
REDIS_URL="redis://localhost:6379"
JWT_SECRET=dev_secret_key_change_in_production_12345
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:5173
```

Frontend (`.env`):
```env
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (authenticated)

### Cards
- `GET /api/cards` - Get all cards
- `GET /api/cards/search` - Search cards with filters
- `GET /api/cards/:id` - Get card by ID

### Decks
- `GET /api/decks/public` - Get public decks (public)
- `GET /api/decks/:id` - Get deck by ID (public, with optional authentication for owner features)
- `POST /api/decks` - Create deck (authenticated)
- `GET /api/decks` - Get user's decks (authenticated)
- `PATCH /api/decks/:id` - Update deck (authenticated)
- `DELETE /api/decks/:id` - Delete deck (authenticated)
- `POST /api/decks/:id/cards` - Add card to deck (authenticated)
- `DELETE /api/decks/:id/cards/:cardId` - Remove card from deck (authenticated)
- `POST /api/decks/:id/duplicate` - Duplicate deck (authenticated)
- `GET /api/decks/:id/validate` - Validate deck (authenticated)

### Rankings
- `GET /api/rankings` - Get leaderboard
- `GET /api/rankings/:userId` - Get user ranking

## Project Structure

```
lorcahub/
├── backend/
│   ├── src/
│   │   ├── config/          # Database, Redis, env config
│   │   ├── middleware/      # Auth, error handling
│   │   ├── services/        # Business logic
│   │   ├── routes/          # API routes
│   │   ├── socket/          # Socket.io handlers (Phase 2)
│   │   ├── scripts/         # Import scripts
│   │   └── server.ts        # Main server file
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── stores/          # Zustand stores
│   │   ├── services/        # API services
│   │   └── types/           # TypeScript types
│   └── package.json
└── docker-compose.yml       # PostgreSQL + Redis
```

## Development Status

### ✅ Phase 1 - Foundations (MVP) - COMPLETED
- [x] Project setup (backend + frontend)
- [x] Docker Compose for PostgreSQL + Redis
- [x] Prisma schema and migrations
- [x] Card import script (EN/FR/DE support)
- [x] Authentication (JWT + bcrypt)
- [x] Deck builder API with validation
- [x] Basic frontend structure

### 🚧 Phase 2 - Gameplay (In Progress)
- [ ] Socket.io game service
- [ ] Game state management
- [ ] Game board UI
- [ ] Turn-based gameplay
- [ ] Lorcana rules implementation

### 📋 Phase 3 - Matchmaking (Planned)
- [ ] Redis-based matchmaking queues
- [ ] ELO-based pairing
- [ ] Ranked/Unranked modes
- [ ] Leaderboards

### 📋 Phase 4 - Polish (Planned)
- [ ] Core format support
- [ ] Match history and replays
- [ ] Enhanced UI/UX
- [ ] Animations and sounds

## Key Features

### Multi-Color Card Support
The system fully supports dual-color cards (bi-colors). The `colors` field in the Card model is an array that can contain:
- Empty array `[]` - Colorless cards
- Single color `["Amber"]` - Mono-color cards
- Two colors `["Amber", "Amethyst"]` - Dual-color cards

The deck validator automatically handles multicolor cards when checking the 1-2 ink color rule for decks.

## Database Schema

The database includes the following main models:
- **Card** - Card data with multilingual support
- **User** - User accounts
- **Deck** - User decks with validation
- **UserRanking** - ELO rankings (ranked + unranked)
- **Match** - Game matches
- **MatchHistory** - Match results
- **GameAction** - Game action logs for replays

## Useful Commands

### Makefile Commands

The project includes a Makefile at the root for easy command management:

```bash
# Setup
make install              # Install all dependencies (backend + frontend)

# Development
make start                # Start Docker + Backend + Frontend in parallel
make stop                 # Stop all Docker containers
make backend              # Start only backend (requires Docker running)
make frontend             # Start only frontend

# Testing
make test                 # Run all tests (backend + frontend)
make test-backend         # Run backend tests only
make test-frontend        # Run frontend tests only

# Database
make fresh                # Reset DB, run migrations, import cards
make import-cards         # Import cards from LorcanaJSON

# Cleanup
make clean                # Remove node_modules and build artifacts

# Help
make help                 # Show all available commands
```

### Manual Commands

```bash
# Quick start scripts (backend/)
./start.sh                  # Start backend (handles everything automatically)
./reset-db.sh               # Reset database (WARNING: deletes all data)

# Prisma
npx prisma studio           # Open Prisma Studio (database GUI)
npx prisma migrate deploy   # Apply migrations
npx prisma generate         # Regenerate Prisma Client

# Docker
docker compose up -d        # Start services
docker compose down         # Stop services
docker compose logs         # View logs
docker compose ps           # Check services status

# Development
npm run dev                 # Start backend dev server
npm run build               # Build for production
npm run import:cards        # Import cards from LorcanaJSON API

# Database migrations (development)
# Note: Prefer editing backend/prisma/migrations/20251007123728_init/migration.sql
# directly for schema changes during development
npx prisma migrate dev      # Create new migration (use sparingly)
```

## Contributing

This is a personal project following the roadmap in the project specification document.

## License

ISC
