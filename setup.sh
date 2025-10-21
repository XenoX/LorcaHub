#!/bin/bash

# =============================================================================
# LORCAHUB - INITIAL SETUP SCRIPT
# =============================================================================
#
# This script sets up LorcaHub for the first time on a new server
#
# Usage:
#   ./setup.sh [environment]
#
# Examples:
#   ./setup.sh production
#   ./setup.sh staging
#
# =============================================================================

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ENV=${1:-production}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# =============================================================================
# WELCOME
# =============================================================================

clear
echo ""
echo "=========================================="
echo "  LORCAHUB - INITIAL SETUP"
echo "=========================================="
echo ""
echo "Environment: $ENV"
echo "Project directory: $SCRIPT_DIR"
echo ""

read -p "This will set up LorcaHub from scratch. Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
fi

echo ""

# =============================================================================
# CHECK PREREQUISITES
# =============================================================================

log_info "Checking prerequisites..."

# Node.js
if ! command -v node &> /dev/null; then
    log_error "Node.js is not installed"
    log_info "Install Node.js 20+ from: https://nodejs.org/"
    exit 1
fi
NODE_VERSION=$(node -v)
log_success "Node.js: $NODE_VERSION"

# npm
if ! command -v npm &> /dev/null; then
    log_error "npm is not installed"
    exit 1
fi
NPM_VERSION=$(npm -v)
log_success "npm: $NPM_VERSION"

# PostgreSQL
if ! command -v psql &> /dev/null; then
    log_warning "PostgreSQL CLI (psql) not found"
    log_info "Make sure PostgreSQL is installed and accessible"
else
    PSQL_VERSION=$(psql --version)
    log_success "PostgreSQL: $PSQL_VERSION"
fi

# Redis
if ! command -v redis-cli &> /dev/null; then
    log_warning "Redis CLI not found"
    log_info "Make sure Redis is installed and running"
else
    log_success "Redis CLI: found"
fi

echo ""

# =============================================================================
# ENVIRONMENT FILES SETUP
# =============================================================================

log_info "Setting up environment files..."

# Backend .env
if [ ! -f "$BACKEND_DIR/.env.$ENV" ]; then
    log_info "Creating backend/.env.$ENV from template..."

    if [ -f "$BACKEND_DIR/.env.$ENV.template" ]; then
        cp "$BACKEND_DIR/.env.$ENV.template" "$BACKEND_DIR/.env.$ENV"

        # Generate JWT_SECRET
        log_info "Generating JWT_SECRET..."
        JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')

        # Replace placeholder in .env file
        if grep -q "JWT_SECRET=<openssl rand -base64 64>" "$BACKEND_DIR/.env.$ENV"; then
            if [[ "$OSTYPE" == "darwin"* ]]; then
                sed -i '' "s|JWT_SECRET=<openssl rand -base64 64>|JWT_SECRET=$JWT_SECRET|" "$BACKEND_DIR/.env.$ENV"
            else
                sed -i "s|JWT_SECRET=<openssl rand -base64 64>|JWT_SECRET=$JWT_SECRET|" "$BACKEND_DIR/.env.$ENV"
            fi
            log_success "JWT_SECRET generated and inserted"
        fi

        log_warning "Please edit backend/.env.$ENV and fill in all remaining values:"
        log_info "  nano $BACKEND_DIR/.env.$ENV"
        echo ""
        log_info "Required variables:"
        log_info "  - DATABASE_URL"
        log_info "  - REDIS_URL"
        log_info "  - ALLOWED_ORIGINS"
        log_info "  - DISCORD_CLIENT_ID"
        log_info "  - DISCORD_CLIENT_SECRET"
        log_info "  - DISCORD_REDIRECT_URI"
        log_info "  - FRONTEND_URL"
        echo ""

        read -p "Press ENTER when you've filled the .env.$ENV file..."
    else
        log_error "Template not found: $BACKEND_DIR/.env.$ENV.template"
        exit 1
    fi
else
    log_success "backend/.env.$ENV already exists"
fi

# Frontend .env
if [ ! -f "$FRONTEND_DIR/.env.$ENV" ]; then
    log_info "Creating frontend/.env.$ENV from template..."

    if [ -f "$FRONTEND_DIR/.env.$ENV.template" ]; then
        cp "$FRONTEND_DIR/.env.$ENV.template" "$FRONTEND_DIR/.env.$ENV"

        log_warning "Please edit frontend/.env.$ENV and fill in VITE_API_URL:"
        log_info "  nano $FRONTEND_DIR/.env.$ENV"
        echo ""

        read -p "Press ENTER when you've filled the .env.$ENV file..."
    else
        log_error "Template not found: $FRONTEND_DIR/.env.$ENV.template"
        exit 1
    fi
else
    log_success "frontend/.env.$ENV already exists"
fi

echo ""

# =============================================================================
# BACKEND SETUP
# =============================================================================

log_info "Setting up backend..."
cd "$BACKEND_DIR"

# Install dependencies
log_info "Installing backend dependencies..."
npm install

# Generate Prisma client
log_info "Generating Prisma client..."
npm run prisma:generate

# Load environment variables
export $(cat ".env.$ENV" | grep -v '^#' | xargs)

# Database setup
log_info "Setting up database..."
log_warning "This will run database migrations"
read -p "Continue? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npx prisma migrate deploy
    log_success "Database migrations completed"
else
    log_warning "Skipping database migrations"
fi

# Build backend
log_info "Building backend..."
npm run build

log_success "Backend setup completed"
echo ""

# =============================================================================
# FRONTEND SETUP
# =============================================================================

log_info "Setting up frontend..."
cd "$FRONTEND_DIR"

# Install dependencies
log_info "Installing frontend dependencies..."
npm install

# Build frontend
log_info "Building frontend for $ENV..."
if [ "$ENV" = "production" ]; then
    npm run build
else
    npm run build -- --mode $ENV
fi

log_success "Frontend setup completed"
echo ""

# =============================================================================
# PM2 SETUP (OPTIONAL)
# =============================================================================

if command -v pm2 &> /dev/null; then
    log_info "PM2 is installed"

    read -p "Do you want to set up PM2 for process management? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "Starting backend with PM2..."
        cd "$BACKEND_DIR"
        pm2 start dist/server.js --name "lorcahub-api" --env $ENV
        pm2 save

        log_info "Setting up PM2 startup script..."
        pm2 startup

        log_success "PM2 configured"
        log_info "Useful PM2 commands:"
        log_info "  pm2 list              - List all processes"
        log_info "  pm2 logs lorcahub-api - View logs"
        log_info "  pm2 monit             - Monitor processes"
        log_info "  pm2 restart lorcahub-api - Restart backend"
    fi
else
    log_warning "PM2 not installed"
    log_info "Install PM2 for easier process management:"
    log_info "  npm install -g pm2"
fi

echo ""

# =============================================================================
# SYSTEMD SETUP (OPTIONAL)
# =============================================================================

if command -v systemctl &> /dev/null && [ "$ENV" = "production" ]; then
    log_info "Systemd is available"

    read -p "Do you want to create a systemd service? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        SERVICE_FILE="/etc/systemd/system/lorcahub.service"

        cat > /tmp/lorcahub.service << EOF
[Unit]
Description=LorcaHub API
After=network.target postgresql.service redis.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$BACKEND_DIR
Environment="NODE_ENV=$ENV"
EnvironmentFile=$BACKEND_DIR/.env.$ENV
ExecStart=/usr/bin/node $BACKEND_DIR/dist/server.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

        log_info "Systemd service file created at /tmp/lorcahub.service"
        log_info "To install it, run:"
        log_info "  sudo cp /tmp/lorcahub.service $SERVICE_FILE"
        log_info "  sudo systemctl daemon-reload"
        log_info "  sudo systemctl enable lorcahub"
        log_info "  sudo systemctl start lorcahub"
    fi
fi

echo ""

# =============================================================================
# DATA IMPORT (OPTIONAL)
# =============================================================================

log_info "Data Import"
echo ""

read -p "Do you want to import Lorcana cards data? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    cd "$BACKEND_DIR"
    log_info "Importing cards from LorcanaJSON..."
    npm run import:cards

    log_success "Cards imported"

    read -p "Do you want to import official decks? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        npm run import:decks
        log_success "Decks imported"
    fi
fi

echo ""

# =============================================================================
# SECURITY REMINDERS
# =============================================================================

log_warning "=========================================="
log_warning "  SECURITY REMINDERS"
log_warning "=========================================="
echo ""
echo "  ✓ Change default database passwords"
echo "  ✓ Configure firewall (ufw/iptables)"
echo "  ✓ Set up SSL/TLS certificates (Let's Encrypt)"
echo "  ✓ Configure nginx/Apache as reverse proxy"
echo "  ✓ Restrict .env.$ENV file permissions: chmod 600"
echo "  ✓ Enable automatic security updates"
echo "  ✓ Set up monitoring and logging"
echo "  ✓ Configure backup strategy"
echo ""

# Restrict .env permissions
chmod 600 "$BACKEND_DIR/.env.$ENV" 2>/dev/null || true
chmod 600 "$FRONTEND_DIR/.env.$ENV" 2>/dev/null || true
log_success "Environment file permissions set to 600"

echo ""

# =============================================================================
# COMPLETION
# =============================================================================

log_success "=========================================="
log_success "  SETUP COMPLETED!"
log_success "=========================================="
echo ""
log_info "Next steps:"
echo ""
log_info "  1. Configure nginx/Apache:"
log_info "     See: /tmp/guide_configuration_production.md"
echo ""
log_info "  2. Set up SSL certificates:"
log_info "     sudo certbot --nginx -d yourdomain.com"
echo ""
log_info "  3. Start the backend:"
if command -v pm2 &> /dev/null; then
    log_info "     pm2 start dist/server.js --name lorcahub-api"
else
    log_info "     cd $BACKEND_DIR && node dist/server.js"
fi
echo ""
log_info "  4. Test the API:"
log_info "     curl http://localhost:3000/health"
echo ""
log_info "  5. Deploy frontend to web server:"
log_info "     Frontend build is in: $FRONTEND_DIR/dist"
echo ""
log_success "Happy deploying! 🚀"
echo ""

exit 0
