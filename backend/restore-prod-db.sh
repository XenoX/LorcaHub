#!/bin/bash

# Restore production database backup to local development environment
# Only runs in NODE_ENV=development

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check NODE_ENV
if [ "$NODE_ENV" != "development" ]; then
    echo -e "${RED}❌ This script can only run in development environment${NC}"
    echo -e "   Set NODE_ENV=development before running"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running${NC}"
    echo -e "   Please start Docker first"
    exit 1
fi

# Check if PostgreSQL container is running
if ! docker ps --format '{{.Names}}' | grep -q '^lorcahub-postgres$'; then
    echo -e "${RED}❌ PostgreSQL container 'lorcahub-postgres' is not running${NC}"
    echo -e "   Please start it with: ${GREEN}docker compose up -d postgres${NC}"
    exit 1
fi

# Run TypeScript script
echo -e "${GREEN}Starting production database restore...${NC}\n"
NODE_ENV=development npx tsx src/scripts/restoreFromProduction.ts

exit_code=$?

if [ $exit_code -eq 0 ]; then
    echo -e "\n${GREEN}✅ Restore completed successfully${NC}"
else
    echo -e "\n${RED}❌ Restore failed with exit code $exit_code${NC}"
    exit $exit_code
fi
