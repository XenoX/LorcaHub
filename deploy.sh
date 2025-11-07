#!/bin/bash

# Script de déploiement pour LorcaHub
# Usage: ./deploy.sh

set -e  # Exit on error

echo "🚀 Starting LorcaHub deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
    echo -e "${GREEN}==>${NC} $1"
}

print_error() {
    echo -e "${RED}ERROR:${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}WARNING:${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ] && [ ! -d "backend" ] && [ ! -d "frontend" ]; then
    print_error "This script must be run from the project root directory"
    exit 1
fi

# Step 1: Git pull
print_step "Pulling latest changes from origin/main..."
git pull origin main
if [ $? -ne 0 ]; then
    print_error "Git pull failed"
    exit 1
fi

# Step 2: Install dependencies in backend
print_step "Installing backend dependencies..."
cd backend
npm install
if [ $? -ne 0 ]; then
    print_error "Backend npm install failed"
    exit 1
fi
cd ..

# Step 3: Install dependencies in frontend
print_step "Installing frontend dependencies..."
cd frontend
npm install
if [ $? -ne 0 ]; then
    print_error "Frontend npm install failed"
    exit 1
fi
cd ..

# Step 4: Generate Prisma client
print_step "Generating Prisma client..."
cd backend
npx prisma generate
if [ $? -ne 0 ]; then
    print_error "Prisma generate failed"
    exit 1
fi

# Step 5: Build backend
print_step "Building backend..."
npm run build:prod
if [ $? -ne 0 ]; then
    print_error "Backend build failed"
    exit 1
fi

# Step 6: Run migrations
print_step "Running database migrations..."
npx prisma migrate deploy
if [ $? -ne 0 ]; then
    print_error "Prisma migrate failed"
    exit 1
fi
cd ..

# Step 7: Restart PM2 services
print_step "Restarting PM2 services..."
pm2 restart all
if [ $? -ne 0 ]; then
    print_warning "PM2 restart failed. Services may need to be started manually."
else
    print_step "PM2 services restarted successfully"
fi

# Show PM2 status
print_step "Current PM2 status:"
pm2 status

echo ""
echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
