# Makefile for LorcaHub Project

.PHONY: help start stop test fresh install backend frontend docker-up docker-down clean import-decks decks migrate
.PHONY: rollback audit ts restore-prod test-e2e test-e2e-ui

# Default target
help:
	@echo "🎮 LorcaHub - Makefile Commands"
	@echo ""
	@echo "📦 Setup:"
	@echo "  make install      - Install all dependencies (backend + frontend)"
	@echo ""
	@echo "🚀 Development:"
	@echo "  make start        - Start Docker + Backend + Frontend"
	@echo "  make stop         - Stop all Docker containers"
	@echo "  make backend      - Start only backend (requires Docker running)"
	@echo "  make frontend     - Start only frontend"
	@echo ""
	@echo "🧪 Testing:"
	@echo "  make test         - Run all tests (backend + frontend)"
	@echo "  make test-backend - Run backend tests only"
	@echo "  make test-frontend- Run frontend tests only"
	@echo "  make test-e2e     - Run E2E tests (Playwright)"
	@echo "  make test-e2e-ui  - Run E2E tests with Playwright UI"
	@echo ""
	@echo "🔄 Database:"
	@echo "  make migrate      - Run database migrations (dev or prod)"
	@echo "  make fresh        - Reset DB, run migrations, import cards"
	@echo "  make restore-prod - Restore production DB to local (dev only)"
	@echo "  make import-cards - Import cards from LorcanaJSON"
	@echo "  make import-decks - Import official decks from LorcanaJSON"
	@echo "  make decks        - Alias for import-decks"
	@echo ""
	@echo "🚢 Deployment:"
	@echo "  make ts           - Check TypeScript compilation without building"
	@echo "  make rollback     - Show available backups"
	@echo ""
	@echo "🔒 Security:"
	@echo "  make audit        - Run npm audit"
	@echo "  make audit-fix    - Fix npm vulnerabilities"
	@echo ""
	@echo "🧹 Cleanup:"
	@echo "  make clean        - Remove node_modules and build artifacts"
	@echo ""

# Install dependencies
install:
	@echo "📦 Installing backend dependencies..."
	cd backend && npm install
	@echo "📦 Installing frontend dependencies..."
	cd frontend && npm install
	@echo "✅ Dependencies installed!"

# Start Docker containers
docker-up:
	@echo "🐳 Starting Docker containers..."
	docker compose up -d
	@echo "⏳ Waiting for services to be ready..."
	@sleep 5
	@echo "✅ Docker containers started!"

# Stop Docker containers
docker-down:
	@echo "🛑 Stopping Docker containers..."
	docker compose down
	@echo "✅ Docker containers stopped!"

# Stop containers (alias)
stop: docker-down

# Start everything (Docker + Backend + Frontend)
start:
	@echo "🐳 Starting Docker containers..."
	@docker compose up -d
	@echo "⏳ Waiting for Redis and PostgreSQL to be ready..."
	@sleep 8
	@echo "✅ Docker containers ready!"
	@echo ""
	@echo "🚀 Starting backend and frontend..."
	@echo "ℹ️  Backend will run on http://localhost:3000"
	@echo "ℹ️  Frontend will run on http://localhost:5173"
	@echo ""
	@echo "⚠️  Press Ctrl+C to stop both servers"
	@echo ""
	@trap 'kill 0' INT; \
		cd backend && npm run dev & \
		cd frontend && npm run dev & \
		wait

# Start backend only
backend:
	@echo "🔧 Starting backend..."
	cd backend && ./start.sh

# Start frontend only
frontend:
	@echo "🎨 Starting frontend..."
	cd frontend && npm run dev

# Run all tests
test:
	@echo "🧪 Running backend tests..."
	cd backend && npm run test:run
	@echo ""
	@echo "🧪 Running frontend tests..."
	cd frontend && npm run test:run
	@echo ""
	@echo "✅ All tests completed!"

# Run backend tests only
test-backend:
	@echo "🧪 Running backend tests..."
	cd backend && npm run test:run

# Run frontend tests only
test-frontend:
	@echo "🧪 Running frontend tests..."
	cd frontend && npm run test:run

# Run E2E tests with Playwright
test-e2e:
	@echo "🎭 Running E2E tests..."
	cd frontend && npx playwright test --config=e2e/playwright.config.ts

# Run E2E tests with Playwright UI
test-e2e-ui:
	@echo "🎭 Running E2E tests with UI..."
	cd frontend && npx playwright test --config=e2e/playwright.config.ts --ui

# Run database migrations (detects dev vs prod)
migrate:
	@echo "📦 Running database migrations..."
	@if [ "$(NODE_ENV)" = "production" ]; then \
		echo "🚀 Production mode: running migrate deploy..."; \
		cd backend && npx prisma migrate deploy; \
	else \
		echo "🔧 Development mode: running migrate dev..."; \
		cd backend && npx prisma migrate dev; \
	fi
	@echo "✅ Migrations completed!"

# Fresh database setup
fresh:
	@if [ "$(NODE_ENV)" = "production" ]; then \
		echo "❌ ERROR: Cannot run 'make fresh' in production environment!"; \
		echo "⚠️  This command will reset the database and should only be used in development."; \
		exit 1; \
	fi
	@echo "🔄 Resetting database..."
	cd backend && ./reset-db.sh
	@echo ""
	@echo "📦 Running migrations..."
	cd backend && npx prisma migrate dev --name init
	@echo ""
	@echo "📥 Importing cards..."
	cd backend && npm run import:cards
	@echo ""
	@echo "✅ Fresh database ready!"

# Restore production database to local
restore-prod:
	@if [ "$(NODE_ENV)" = "production" ]; then \
		echo "❌ ERROR: Cannot run 'make restore-prod' in production environment!"; \
		echo "⚠️  This command is for development only."; \
		exit 1; \
	fi
	@echo "🔄 Restoring production database to local..."
	cd backend && ./restore-prod-db.sh

# Import cards
import-cards:
	@echo "📥 Importing cards..."
	cd backend && npm run import:cards
	@echo "✅ Cards imported!"

# Alias for import-cards
cards: import-cards

# Import official decks
import-decks:
	@echo "🃏 Importing official decks from LorcanaJSON..."
	cd backend && npm run import:decks
	@echo "✅ Official decks imported!"

# Alias for import-decks
decks: import-decks

# Clean build artifacts and dependencies
clean:
	@echo "🧹 Cleaning backend..."
	rm -rf backend/node_modules
	rm -rf backend/dist
	@echo "🧹 Cleaning frontend..."
	rm -rf frontend/node_modules
	rm -rf frontend/dist
	@echo "✅ Cleanup completed!"

# =============================================================================
# DEPLOYMENT COMMANDS
# =============================================================================

# Type-check TypeScript files without building
ts:
	@echo "🔍 Checking TypeScript errors in backend..."
	cd backend && npx tsc --noEmit
	@echo "✅ Backend TypeScript check passed!"
	@echo ""
	@echo "🔍 Checking TypeScript errors in frontend..."
	cd frontend && npx tsc --noEmit
	@echo "✅ Frontend TypeScript check passed!"
	@echo ""
	@echo "✅ All TypeScript checks passed!"

# Rollback
rollback:
	@echo "⏮️  Available backups:"
	chmod +x rollback.sh
	./rollback.sh

# =============================================================================
# SECURITY
# =============================================================================

audit:
	@echo "🔍 Running security audit..."
	@echo "📦 Backend:"
	cd backend && npm audit
	@echo ""
	@echo "📦 Frontend:"
	cd frontend && npm audit

audit-fix:
	@echo "🔧 Fixing security vulnerabilities..."
	cd backend && npm audit fix
	cd frontend && npm audit fix
	@echo "✅ Vulnerabilities fixed!"

# =============================================================================
# UTILITIES
# =============================================================================

health:
	@echo "🏥 Checking application health..."
	@curl -f http://localhost:3000/health || echo "❌ Backend not responding"

version:
	@echo "📌 Versions:"
	@echo "  Node.js: $$(node -v)"
	@echo "  npm: $$(npm -v)"
	@echo "  PM2: $$(pm2 -v 2>/dev/null || echo 'not installed')"
	@echo "  PostgreSQL: $$(psql --version 2>/dev/null || echo 'not installed')"
	@echo "  Redis: $$(redis-cli --version 2>/dev/null || echo 'not installed')"
