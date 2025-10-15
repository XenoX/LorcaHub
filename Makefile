# Makefile for Lorcana Game Project

.PHONY: help start stop test fresh install backend frontend docker-up docker-down clean fixtures import-decks decks

# Default target
help:
	@echo "🎮 Lorcana Game - Makefile Commands"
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
	@echo ""
	@echo "🔄 Database:"
	@echo "  make fresh        - Reset DB, run migrations, import cards"
	@echo "  make import-cards - Import cards from LorcanaJSON"
	@echo "  make import-decks - Import official decks from LorcanaJSON"
	@echo "  make decks        - Alias for import-decks"
	@echo "  make fixtures     - Create test data (users, decks, likes)"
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
