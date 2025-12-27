#!/bin/bash
# Complete setup and test script for the bet automation bot
# This script runs everything: export, tests, and build

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Add Node.js to PATH
export PATH="/opt/homebrew/opt/node@20/bin:$PATH"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Bet Automator - Complete Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Step 1: Check prerequisites
echo -e "${YELLOW}[1/7] Checking prerequisites...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found${NC}"
    exit 1
fi
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python3 not found${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js version: $(node --version)${NC}"
echo -e "${GREEN}✅ npm version: $(npm --version)${NC}"
echo -e "${GREEN}✅ Python version: $(python3 --version)${NC}"
echo ""

# Step 2: Install dependencies
echo -e "${YELLOW}[2/7] Installing npm dependencies...${NC}"
npm install --silent
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""

# Step 3: Create data directory
echo -e "${YELLOW}[3/7] Creating data directories...${NC}"
mkdir -p data/markov-config
echo -e "${GREEN}✅ Directories created${NC}"
echo ""

# Step 4: Export Markov configuration from Excel
echo -e "${YELLOW}[4/7] Exporting Markov configuration from Excel...${NC}"
if [ -f "legacy-code/ANDAR Vida 108 Final CAPTURA .xlsm" ]; then
    python3 scripts/export-markov-config.py
    echo -e "${GREEN}✅ Markov configuration exported${NC}"
else
    echo -e "${YELLOW}⚠️  Excel file not found, skipping export${NC}"
fi
echo ""

# Step 5: Run Markov engine tests
echo -e "${YELLOW}[5/7] Running Markov engine tests...${NC}"
echo ""
echo -e "${BLUE}--- Test 1: Basic Markov Test ---${NC}"
npx tsx scripts/test-markov.ts
echo ""
echo -e "${BLUE}--- Test 2: Real Sequence Test ---${NC}"
npx tsx scripts/test-markov-real.ts
echo ""
echo -e "${GREEN}✅ All Markov tests passed${NC}"
echo ""

# Step 6: Build Next.js application
echo -e "${YELLOW}[6/7] Building Next.js application...${NC}"
npm run build
echo -e "${GREEN}✅ Build successful${NC}"
echo ""

# Step 7: Summary
echo -e "${YELLOW}[7/7] Generating summary...${NC}"
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ SETUP COMPLETE${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}File Structure:${NC}"
if [ -d "data/markov-config" ]; then
    echo -e "  data/markov-config/"
    ls -1 data/markov-config/ | sed 's/^/    /'
fi
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo -e "  1. Run web dashboard:  ${GREEN}npm run dev${NC}"
echo -e "  2. Run bot standalone: ${GREEN}npm run bot${NC}"
echo -e "  3. View logs in real-time"
echo ""
echo -e "${BLUE}Configuration:${NC}"
echo -e "  - Environment: .env.local"
echo -e "  - Markov config: data/markov-config/"
echo -e "  - Data storage: data/game-data.json"
echo ""
echo -e "${BLUE}Documentation:${NC}"
echo -e "  - Setup guide: ${GREEN}QUICKSTART.md${NC}"
echo -e "  - Migration: ${GREEN}MIGRATION-SUMMARY.md${NC}"
echo -e "  - Markov implementation: ${GREEN}MARKOV-IMPLEMENTATION.md${NC}"
echo -e "  - Implementation complete: ${GREEN}IMPLEMENTATION-COMPLETE.md${NC}"
echo ""
echo -e "${GREEN}🎉 Ready for production!${NC}"
