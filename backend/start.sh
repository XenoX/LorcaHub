#!/bin/bash

# Script de démarrage du backend LorcaHub
# Ce script gère l'installation, les migrations et l'import des cartes

set -e  # Arrêt en cas d'erreur

echo "🚀 Starting LorcaHub Backend..."
echo ""

# Vérifier que Docker est lancé
echo "📦 Checking Docker services..."
if ! docker compose ps | grep -q "lorcahub-postgres.*running"; then
    echo "⚠️  PostgreSQL container not running. Starting Docker services..."
    cd ..
    docker compose up -d
    cd backend
    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 5
fi

if ! docker compose ps | grep -q "lorcahub-redis.*running"; then
    echo "⚠️  Redis container not running. Starting Docker services..."
    cd ..
    docker compose up -d
    cd backend
    echo "⏳ Waiting for Redis to be ready..."
    sleep 3
fi

echo "✅ Docker services are running"
echo ""

# Installer les dépendances si nécessaire
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo "✅ Dependencies installed"
    echo ""
else
    echo "✅ Dependencies already installed"
    echo ""
fi

# Lancer les migrations Prisma
echo "🔄 Running Prisma migrations..."
npx prisma migrate deploy
npx prisma generate
echo "✅ Database schema up to date"
echo ""

# Vérifier si les cartes sont déjà importées
echo "🃏 Checking if cards are imported..."

# Simple check using Docker exec to query PostgreSQL
CARD_COUNT=$(docker exec lorcahub-postgres psql -U lorcahub -d lorcahub -t -c "SELECT COUNT(*) FROM \"Card\";" 2>/dev/null | xargs || echo "0")

if [ "$CARD_COUNT" = "0" ] || [ -z "$CARD_COUNT" ]; then
    echo "📥 No cards found. Importing cards from LorcanaJSON..."
    echo "⏳ This may take a few minutes (1000+ cards with EN/FR/DE translations)..."
    npm run import:cards
    echo "✅ Cards imported successfully"
    echo ""
else
    echo "✅ Cards already imported ($CARD_COUNT cards in database)"
    echo ""
fi

# Démarrer le serveur
echo "🎮 Starting development server..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
npm run dev
