#!/bin/bash

# =============================================================================
# LORCAHUB - DEPLOYMENT SCRIPT
# =============================================================================
#
# Usage:
#   ./deploy.sh [environment]
#
# Examples:
#   ./deploy.sh production    # Deploy to production
#   ./deploy.sh staging       # Deploy to staging
#   ./deploy.sh               # Deploy to production (default)
#
# =============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# =============================================================================
# CONFIGURATION
# =============================================================================

ENV=${1:-production}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

# Service names (modify if needed)
BACKEND_SERVICE_NAME="lorcahub-api"
FRONTEND_SERVICE_NAME="lorcahub-frontend"

# =============================================================================
# FUNCTIONS
# =============================================================================

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_command() {
    if ! command -v $1 &> /dev/null; then
        log_error "$1 is not installed. Please install it first."
        exit 1
    fi
}

check_env_file() {
    local env_file=$1
    if [ ! -f "$env_file" ]; then
        log_error "Environment file not found: $env_file"
        log_info "Please create it from the template:"
        log_info "  cp ${env_file}.template $env_file"
        log_info "  nano $env_file"
        exit 1
    fi
}

check_env_vars() {
    local env_file=$1
    local missing_vars=()

    # Check for unfilled variables (containing < >)
    if grep -q "=<" "$env_file"; then
        log_error "Some variables in $env_file are not filled (still contain < >)"
        grep "=<" "$env_file"
        exit 1
    fi
}

# =============================================================================
# PRE-FLIGHT CHECKS
# =============================================================================

log_info "Starting deployment for environment: $ENV"
echo ""

log_info "Running pre-flight checks..."

# Check required commands
check_command "node"
check_command "npm"
check_command "git"

# Check if we're in the right directory
if [ ! -d "$BACKEND_DIR" ] || [ ! -d "$FRONTEND_DIR" ]; then
    log_error "Backend or Frontend directory not found. Are you in the project root?"
    exit 1
fi

# Check environment files
check_env_file "$BACKEND_DIR/.env.$ENV"
check_env_file "$FRONTEND_DIR/.env.$ENV"

# Validate environment variables
check_env_vars "$BACKEND_DIR/.env.$ENV"
check_env_vars "$FRONTEND_DIR/.env.$ENV"

log_success "Pre-flight checks passed"
echo ""

# =============================================================================
# GIT CHECKS
# =============================================================================

log_info "Checking Git status..."

# Check if on the right branch
CURRENT_BRANCH=$(git branch --show-current)
if [ "$ENV" = "production" ] && [ "$CURRENT_BRANCH" != "main" ]; then
    log_warning "You are on branch '$CURRENT_BRANCH', not 'main'"
    read -p "Continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Check for uncommitted changes
if [ -n "$(git status --porcelain)" ]; then
    log_warning "You have uncommitted changes"
    git status --short
    read -p "Continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Get current commit hash
COMMIT_HASH=$(git rev-parse --short HEAD)
log_info "Deploying commit: $COMMIT_HASH"
echo ""

# =============================================================================
# BACKUP
# =============================================================================

log_info "Creating backup..."

BACKUP_DIR="$SCRIPT_DIR/backups/$(date +%Y%m%d_%H%M%S)_$COMMIT_HASH"
mkdir -p "$BACKUP_DIR"

# Backup current build if exists
if [ -d "$BACKEND_DIR/dist" ]; then
    cp -r "$BACKEND_DIR/dist" "$BACKUP_DIR/backend_dist"
    log_success "Backend build backed up"
fi

if [ -d "$FRONTEND_DIR/dist" ]; then
    cp -r "$FRONTEND_DIR/dist" "$BACKUP_DIR/frontend_dist"
    log_success "Frontend build backed up"
fi

echo ""

# =============================================================================
# BACKEND DEPLOYMENT
# =============================================================================

log_info "Deploying backend..."
cd "$BACKEND_DIR"

# Install dependencies
log_info "Installing backend dependencies..."
npm ci --production=false

# Run tests (optional, comment out if too slow)
log_info "Running backend tests..."
npm run test:run || {
    log_error "Backend tests failed!"
    read -p "Continue deployment anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
}

# Build
log_info "Building backend..."
npm run build

# Generate Prisma client
log_info "Generating Prisma client..."
npm run prisma:generate

# Run database migrations
log_info "Running database migrations..."
if [ "$ENV" = "production" ]; then
    log_warning "About to run migrations on PRODUCTION database!"
    read -p "Continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Load environment variables for Prisma
export $(cat ".env.$ENV" | grep -v '^#' | xargs)
npx prisma migrate deploy

log_success "Backend built successfully"
echo ""

# =============================================================================
# FRONTEND DEPLOYMENT
# =============================================================================

log_info "Deploying frontend..."
cd "$FRONTEND_DIR"

# Install dependencies
log_info "Installing frontend dependencies..."
npm ci

# Run tests (optional)
log_info "Running frontend tests..."
npm run test:run || {
    log_error "Frontend tests failed!"
    read -p "Continue deployment anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
}

# Build with environment
log_info "Building frontend for $ENV..."
if [ "$ENV" = "production" ]; then
    npm run build
else
    npm run build -- --mode $ENV
fi

log_success "Frontend built successfully"
echo ""

# =============================================================================
# SERVICE RESTART
# =============================================================================

log_info "Restarting services..."

# Check if PM2 is available
if command -v pm2 &> /dev/null; then
    log_info "Using PM2 to restart services..."

    # Restart backend
    if pm2 list | grep -q "$BACKEND_SERVICE_NAME"; then
        log_info "Restarting backend service: $BACKEND_SERVICE_NAME"
        pm2 restart "$BACKEND_SERVICE_NAME" --update-env
    else
        log_warning "Backend service '$BACKEND_SERVICE_NAME' not found in PM2"
        log_info "Starting new PM2 process..."
        cd "$BACKEND_DIR"
        pm2 start dist/server.js --name "$BACKEND_SERVICE_NAME" --env $ENV
    fi

    # Save PM2 configuration
    pm2 save

    log_success "Services restarted with PM2"

elif command -v systemctl &> /dev/null; then
    log_info "Using systemctl to restart services..."

    # Restart backend service
    if systemctl list-units --full -all | grep -q "$BACKEND_SERVICE_NAME.service"; then
        log_info "Restarting backend service: $BACKEND_SERVICE_NAME"
        sudo systemctl restart "$BACKEND_SERVICE_NAME"
    else
        log_warning "Backend service '$BACKEND_SERVICE_NAME' not found in systemd"
        log_info "Please start it manually or configure systemd service"
    fi

    log_success "Services restarted with systemctl"

else
    log_warning "Neither PM2 nor systemctl found"
    log_info "Please restart services manually:"
    log_info "  cd $BACKEND_DIR && node dist/server.js"
fi

echo ""

# =============================================================================
# HEALTH CHECKS
# =============================================================================

log_info "Running health checks..."

# Wait a bit for services to start
sleep 3

# Check backend health
log_info "Checking backend health..."
BACKEND_URL="http://localhost:3000/health"

for i in {1..10}; do
    if curl -f -s "$BACKEND_URL" > /dev/null; then
        log_success "Backend is healthy ✓"
        break
    else
        if [ $i -eq 10 ]; then
            log_error "Backend health check failed after 10 attempts"
            log_info "Check logs: pm2 logs $BACKEND_SERVICE_NAME"
            exit 1
        fi
        log_info "Waiting for backend to start... (attempt $i/10)"
        sleep 2
    fi
done

# Check database connection
log_info "Checking database connection..."
cd "$BACKEND_DIR"
if npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
    log_success "Database connection OK ✓"
else
    log_error "Cannot connect to database"
    exit 1
fi

echo ""

# =============================================================================
# DEPLOYMENT SUMMARY
# =============================================================================

log_success "=========================================="
log_success "  DEPLOYMENT COMPLETED SUCCESSFULLY!"
log_success "=========================================="
echo ""
log_info "Environment: $ENV"
log_info "Commit: $COMMIT_HASH"
log_info "Backup location: $BACKUP_DIR"
echo ""
log_info "Next steps:"
log_info "  1. Check backend logs: pm2 logs $BACKEND_SERVICE_NAME"
log_info "  2. Monitor errors: pm2 monit"
log_info "  3. Check frontend: curl -I https://your-domain.com"
log_info "  4. Verify security headers: curl -I https://your-domain.com/api/health"
echo ""
log_success "Happy launching! 🚀"
echo ""

# =============================================================================
# POST-DEPLOYMENT NOTES
# =============================================================================

if [ "$ENV" = "production" ]; then
    echo ""
    log_warning "PRODUCTION DEPLOYMENT - IMPORTANT REMINDERS:"
    echo ""
    echo "  ✓ Verify CORS is working from your domain"
    echo "  ✓ Test Discord OAuth flow"
    echo "  ✓ Check that rate limiting is active (max 5 login attempts)"
    echo "  ✓ Verify HSTS header is present"
    echo "  ✓ Monitor error logs for the next hour"
    echo "  ✓ Test critical user flows"
    echo ""
fi

exit 0
