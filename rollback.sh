#!/bin/bash

# =============================================================================
# LORCAHUB - ROLLBACK SCRIPT
# =============================================================================
#
# Rolls back to a previous deployment
#
# Usage:
#   ./rollback.sh [backup_directory]
#
# Examples:
#   ./rollback.sh                           # Shows available backups
#   ./rollback.sh backups/20250121_143000   # Rollback to specific backup
#
# =============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR_ROOT="$SCRIPT_DIR/backups"

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# =============================================================================
# LIST BACKUPS
# =============================================================================

if [ $# -eq 0 ] || [ ! -d "$BACKUP_DIR_ROOT/$1" ]; then
    log_info "Available backups:"
    echo ""

    if [ ! -d "$BACKUP_DIR_ROOT" ] || [ -z "$(ls -A $BACKUP_DIR_ROOT)" ]; then
        log_warning "No backups found in $BACKUP_DIR_ROOT"
        exit 1
    fi

    # List backups sorted by date (newest first)
    ls -t "$BACKUP_DIR_ROOT" | while read backup; do
        if [ -d "$BACKUP_DIR_ROOT/$backup" ]; then
            echo "  • $backup"
        fi
    done

    echo ""
    log_info "Usage: ./rollback.sh <backup_name>"
    exit 0
fi

# =============================================================================
# ROLLBACK
# =============================================================================

BACKUP_TO_RESTORE="$BACKUP_DIR_ROOT/$1"

if [ ! -d "$BACKUP_TO_RESTORE" ]; then
    log_error "Backup not found: $BACKUP_TO_RESTORE"
    exit 1
fi

log_warning "=========================================="
log_warning "  ROLLBACK WARNING"
log_warning "=========================================="
echo ""
log_warning "You are about to rollback to: $1"
echo ""
log_info "This will:"
echo "  • Restore backend build from backup"
echo "  • Restore frontend build from backup"
echo "  • Restart services"
echo ""
log_warning "This will NOT:"
echo "  • Rollback database migrations"
echo "  • Restore environment variables"
echo ""
read -p "Continue with rollback? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_info "Rollback cancelled"
    exit 0
fi

echo ""

# =============================================================================
# RESTORE BACKEND
# =============================================================================

if [ -d "$BACKUP_TO_RESTORE/backend_dist" ]; then
    log_info "Restoring backend..."

    # Backup current state before rollback (just in case)
    EMERGENCY_BACKUP="$BACKUP_DIR_ROOT/emergency_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$EMERGENCY_BACKUP"

    if [ -d "$SCRIPT_DIR/backend/dist" ]; then
        cp -r "$SCRIPT_DIR/backend/dist" "$EMERGENCY_BACKUP/backend_dist"
        log_info "Current backend backed up to: $EMERGENCY_BACKUP"
    fi

    # Restore from backup
    rm -rf "$SCRIPT_DIR/backend/dist"
    cp -r "$BACKUP_TO_RESTORE/backend_dist" "$SCRIPT_DIR/backend/dist"

    log_success "Backend restored"
else
    log_warning "No backend backup found in $BACKUP_TO_RESTORE"
fi

# =============================================================================
# RESTORE FRONTEND
# =============================================================================

if [ -d "$BACKUP_TO_RESTORE/frontend_dist" ]; then
    log_info "Restoring frontend..."

    # Emergency backup
    if [ -d "$SCRIPT_DIR/frontend/dist" ]; then
        cp -r "$SCRIPT_DIR/frontend/dist" "$EMERGENCY_BACKUP/frontend_dist"
        log_info "Current frontend backed up to: $EMERGENCY_BACKUP"
    fi

    # Restore from backup
    rm -rf "$SCRIPT_DIR/frontend/dist"
    cp -r "$BACKUP_TO_RESTORE/frontend_dist" "$SCRIPT_DIR/frontend/dist"

    log_success "Frontend restored"
else
    log_warning "No frontend backup found in $BACKUP_TO_RESTORE"
fi

echo ""

# =============================================================================
# RESTART SERVICES
# =============================================================================

log_info "Restarting services..."

if command -v pm2 &> /dev/null; then
    pm2 restart lorcahub-api || log_warning "Could not restart PM2 service"
    log_success "Services restarted with PM2"
elif command -v systemctl &> /dev/null; then
    sudo systemctl restart lorcahub || log_warning "Could not restart systemd service"
    log_success "Services restarted with systemctl"
else
    log_warning "No process manager found. Please restart services manually."
fi

echo ""

# =============================================================================
# COMPLETION
# =============================================================================

log_success "=========================================="
log_success "  ROLLBACK COMPLETED"
log_success "=========================================="
echo ""
log_info "Rolled back to: $1"
log_info "Emergency backup created at: $EMERGENCY_BACKUP"
echo ""
log_warning "Important:"
echo "  • Check that the application is working correctly"
echo "  • Monitor logs: pm2 logs lorcahub-api"
echo "  • Database migrations were NOT rolled back"
echo "  • If you need to rollback migrations, do it manually"
echo ""
log_info "To rollback migrations manually:"
echo "  cd backend"
echo "  npx prisma migrate resolve --rolled-back <migration_name>"
echo ""

exit 0
