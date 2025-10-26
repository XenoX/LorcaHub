# Makefile for LorcaHub Project

.PHONY: help start stop test fresh install backend frontend docker-up docker-down clean fixtures fixtures-prices import-decks decks migrate
.PHONY: deploy deploy-staging setup setup-staging rollback audit build pm2-start pm2-stop pm2-logs

# Default target
help:
	@echo "🎮 LorcaHub - Makefile Commands"
	@echo ""
	@echo "📦 Setup:"
	@echo "  make install      - Install all dependencies (backend + frontend)"
	@echo "  make setup        - Initial setup for production"
	@echo "  make setup-staging- Initial setup for staging"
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
	@echo ""
	@echo "🔄 Database:"
	@echo "  make migrate      - Run database migrations (dev or prod)"
	@echo "  make fresh        - Reset DB, run migrations, import cards"
	@echo "  make import-cards - Import cards from LorcanaJSON"
	@echo "  make import-decks - Import official decks from LorcanaJSON"
	@echo "  make decks        - Alias for import-decks"
	@echo "  make fixtures     - Create test data (users, decks, likes)"
	@echo "  make fixtures-prices - Create CardMarket price fixtures"
	@echo ""
	@echo "🚢 Deployment:"
	@echo "  make build        - Build backend and frontend"
	@echo "  make deploy       - Deploy to production"
	@echo "  make deploy-staging- Deploy to staging"
	@echo "  make rollback     - Show available backups"
	@echo ""
	@echo "🔧 Production Services (PM2):"
	@echo "  make pm2-start    - Start services with PM2"
	@echo "  make pm2-stop     - Stop PM2 services"
	@echo "  make pm2-logs     - View PM2 logs"
	@echo "  make pm2-monit    - Monitor PM2 services"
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
start: docker-up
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
backend: docker-up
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

# Run database migrations (detects dev vs prod)
migrate: docker-up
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
fresh: docker-up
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

# Import cards
import-cards: docker-up
	@echo "📥 Importing cards from LorcanaJSON..."
	cd backend && npm run import:cards
	@echo "✅ Cards imported!"

# Create test fixtures
fixtures: docker-up
	@echo "🎲 Creating test fixtures..."
	cd backend && npm run fixtures
	@echo "✅ Fixtures created!"

# Create CardMarket price fixtures
fixtures-prices: docker-up
	@echo "🎲 Creating CardMarket price fixtures..."
	cd backend && npm run fixtures:cardmarket-prices
	@echo "✅ Price fixtures created!"

# Import official decks
import-decks: docker-up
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

# Build for production
build:
	@echo "🔍 Checking TypeScript errors in backend..."
	cd backend && npx tsc --noEmit
	@echo "✅ Backend TypeScript check passed!"
	@echo ""
	@echo "🔍 Checking TypeScript errors in frontend..."
	cd frontend && npx tsc --noEmit
	@echo "✅ Frontend TypeScript check passed!"
	@echo ""
	@echo "🏗️  Building backend for production..."
	cd backend && NODE_ENV=production npm run build
	@echo ""
	@echo "🏗️  Building frontend for production..."
	cd frontend && NODE_ENV=production npm run build
	@echo ""
	@echo "✅ Production build completed!"
	@echo "📦 Backend dist: backend/dist/"
	@echo "📦 Frontend dist: frontend/dist/"

# Initial setup
setup:
	@echo "🚀 Running initial setup for production..."
	chmod +x setup.sh
	./setup.sh production

setup-staging:
	@echo "🚀 Running initial setup for staging..."
	chmod +x setup.sh
	./setup.sh staging

# Deploy
deploy:
	@echo "🚢 Deploying to production..."
	chmod +x deploy.sh
	./deploy.sh production

deploy-staging:
	@echo "🚢 Deploying to staging..."
	chmod +x deploy.sh
	./deploy.sh staging

# Rollback
rollback:
	@echo "⏮️  Available backups:"
	chmod +x rollback.sh
	./rollback.sh

# =============================================================================
# PM2 COMMANDS
# =============================================================================

pm2-start:
	@echo "▶️  Starting services with PM2..."
	pm2 start ecosystem.config.js --env production

pm2-start-staging:
	@echo "▶️  Starting services with PM2 (staging)..."
	pm2 start ecosystem.config.js --env staging

pm2-stop:
	@echo "⏹️  Stopping PM2 services..."
	pm2 stop all

pm2-restart:
	@echo "🔄 Restarting PM2 services..."
	pm2 restart all

pm2-logs:
	@echo "📋 Viewing PM2 logs..."
	pm2 logs

pm2-monit:
	@echo "📊 Opening PM2 monitor..."
	pm2 monit

pm2-status:
	@echo "📊 PM2 status:"
	pm2 list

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
