#!/bin/bash

# Script pour réinitialiser complètement la base de données
# À utiliser uniquement en développement !

set -e

echo "⚠️  WARNING: This will DELETE all data in the database!"
echo ""
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Operation cancelled"
    exit 0
fi

echo ""
echo "🗑️  Dropping database..."
npx prisma migrate reset --force --skip-seed

echo ""
echo "✅ Database reset complete!"
echo ""
echo "You can now run ./start.sh to initialize and start the backend"
