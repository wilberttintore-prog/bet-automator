# Complete Setup Guide

## One-Command Setup

Run everything with a single command:

```bash
npm run setup
```

This script will:
1. ✅ Check prerequisites (Node.js, Python)
2. ✅ Install all npm dependencies
3. ✅ Create data directories
4. ✅ Export Markov configuration from Excel
5. ✅ Run Markov engine tests
6. ✅ Build Next.js application
7. ✅ Show setup summary

**Expected output:**
```
========================================
  ✅ SETUP COMPLETE
========================================

File Structure:
  data/markov-config/
    markov_order_2.csv
    markov_order_3.csv
    vista_m2.csv
    vista_m2_config.json
    vista_m3.csv
    vista_m3_config.json

Next Steps:
  1. Run web dashboard:  npm run dev
  2. Run bot standalone: npm run bot

🎉 Ready for production!
```

## Available Commands

### Setup & Testing

```bash
# Complete setup (runs everything)
npm run setup

# Export Markov configuration from Excel
npm run export:markov

# Test basic Markov engine
npm run test:markov

# Test with real sequences
npm run test:markov-real
```

### Running the Application

```bash
# Run web dashboard (recommended)
npm run dev
# Then open http://localhost:3000

# Run bot only (no UI)
npm run bot

# Production build
npm run build
npm start
```

### Development

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium

# Run linter
npm run lint
```

## Step-by-Step Setup (Manual)

If you prefer to run each step manually:

### 1. Prerequisites

**Install Node.js 18+:**
```bash
# macOS (via Homebrew)
brew install node@20

# Or download from https://nodejs.org/
```

**Verify installation:**
```bash
node --version  # Should show v18.x.x or higher
npm --version   # Should show 9.x.x or higher
```

**Python 3.9+ (for Excel export):**
```bash
python3 --version  # Should show Python 3.9.x or higher
```

### 2. Install Dependencies

```bash
cd /Users/willy/Code/bet-automator
npm install
```

This installs:
- Next.js 16.1.1
- Playwright 1.49.1
- TypeScript 5.x
- React 19.x
- All other dependencies

### 3. Install Playwright Browsers

```bash
npx playwright install chromium
```

This downloads:
- Chromium browser (~160 MB)
- Chromium Headless Shell (~90 MB)

### 4. Create Data Directory

```bash
mkdir -p data/markov-config
```

### 5. Export Markov Configuration

```bash
npm run export:markov
```

This exports from Excel:
- VISTA M2 configuration
- VISTA M3 configuration
- MARKOV ORDEN 2 transitions
- MARKOV ORDEN 3 transitions

**Output files:**
```
data/markov-config/
├── vista_m2_config.json        # M2 thresholds
├── vista_m3_config.json        # M3 thresholds
├── markov_order_2.csv          # M2 transitions (497 rows)
├── markov_order_3.csv          # M3 transitions (497 rows)
├── vista_m2.csv                # M2 filtered data (1,131 rows)
└── vista_m3.csv                # M3 filtered data (3,406 rows)
```

### 6. Verify Configuration

```bash
cat .env.local | grep CASINO_EMAIL
# Should show: CASINO_EMAIL=vaxxumwsst@gmail.com
```

### 7. Test Markov Engine

```bash
npm run test:markov
```

**Expected output:**
```
📊 Configuration loaded:
  M2 sequences: 381
  M3 sequences: 496
  M2 thresholds: freq=3, p=0.05
  M3 thresholds: freq=1, p=0.1

✅ Test completed successfully!
```

### 8. Build Application

```bash
npm run build
```

**Expected output:**
```
✓ Compiled successfully
✓ Running TypeScript
✓ Generating static pages (6/6)

Route (app)
○  /
ƒ  /api/data
ƒ  /api/status
```

## Running the Bot

### Option 1: Web Dashboard (Recommended)

**Start the development server:**
```bash
npm run dev
```

**Open in browser:**
```
http://localhost:3000
```

**You'll see:**
- Real-time game results
- Current balance
- M2/M3 predictions with confidence scores
- Statistics dashboard
- Auto-refresh every 3 seconds

**Dashboard features:**
- Balance card
- Total results counter
- Withdraw amount
- Recent results table with predictions
- Timestamps for each result

### Option 2: Bot Only (No UI)

**Run the bot directly:**
```bash
npm run bot
```

**Console output:**
```
🤖 Initializing Bet Bot...
📖 Loading Markov configuration...
✅ Loaded 381 M2 sequences, 496 M3 sequences

📊 Advanced Markov Stats:
  - M2 sequences: 381
  - M3 sequences: 496
  - M2 thresholds: freq=3, p=0.05
  - M3 thresholds: freq=1, p=0.1

✅ Bot initialized successfully
🚀 Starting Bet Bot...
🚀 Launching Chrome browser...
✅ Browser launched successfully
🔐 Logging in...
✅ Login successful
🎲 Navigating to Andar Bahar table...
✅ Game loaded
📖 Reading results...

🎲 New result: 42
🔮 Advanced Markov predictions - M2: 37 (conf: 45.2%), M3: 39 (conf: 67.8%)
✅ Result saved to data store

🎰 Keep-alive bet placed (chip: 20, zone: 16-25)
```

**Stop the bot:**
- Press `Ctrl+C` for graceful shutdown
- Bot will save data and close browser

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 npm run dev
```

### Chrome Won't Launch

```bash
# Remove old Chrome profile
rm -rf ./chrome_caliente_session

# Re-run bot
npm run bot
```

### Excel Export Fails

```bash
# Check if Excel file exists
ls -lh "legacy-code/ANDAR Vida 108 Final CAPTURA .xlsm"

# Install Python dependencies
pip3 install openpyxl
```

### Tests Fail

```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install

# Clear build cache
rm -rf .next

# Rebuild
npm run build
```

### Dependencies Not Installing

```bash
# Update npm
npm install -g npm@latest

# Clear npm cache
npm cache clean --force

# Reinstall
npm install
```

## Configuration

### Environment Variables

Edit `.env.local` to configure:

**Casino Credentials:**
```bash
CASINO_EMAIL=your-email@example.com
CASINO_PASSWORD=your-password
LOGIN_URL=https://www.caliente.mx/casino-envivo
```

**Keep-Alive Betting:**
```bash
KEEPALIVE_ENABLED=true
KEEPALIVE_MINUTES=4          # Bet every 4 minutes
KEEPALIVE_CHIP=20
KEEPALIVE_ZONE=16-25
```

**Prediction Betting:**
```bash
PRED_ENABLED=true
PRED_CHIP_DEFAULT=100
PRED_ZONE_36_40_CLICKS=1     # 1 click on 36-40 range
PRED_ZONE_41_49_CLICKS=2     # 2 clicks on 41-49 range
```

**Withdrawal:**
```bash
WITHDRAW_ENABLED=on
WITHDRAW_SALDO_MINIMO=15000  # Minimum balance to keep
WITHDRAW_SALDO_MAXIMO=20000  # Withdraw if above this
WITHDRAW_MIN_PESOS=100       # Minimum withdrawal amount
```

**Markov Predictions:**
```bash
MARKOV_ENABLED=on            # Enable advanced predictions
MARKOV_HISTORY_MAX=20        # Keep last 20 results
MARKOV_J_COL=J              # Column for J-value
```

**Telegram Notifications:**
```bash
TELEGRAM_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id
```

### Data Storage

**Game data:** `data/game-data.json`
```json
{
  "results": [
    {
      "id": "result_...",
      "number": 42,
      "m2Prediction": 37,
      "m3Prediction": 39,
      "timestamp": "2025-12-26T...",
      "signal": "",
      "jValue": 0
    }
  ],
  "balance": 16500.75,
  "withdrawAmount": 0,
  "lastUpdate": "2025-12-26T..."
}
```

**Markov config:** `data/markov-config/`
- Loaded once at startup
- Re-export from Excel if models change

## Verification Checklist

Before running in production:

- [ ] Node.js 18+ installed
- [ ] Python 3.9+ installed
- [ ] npm dependencies installed
- [ ] Playwright browsers installed
- [ ] Data directories created
- [ ] Markov config exported
- [ ] Tests passing
- [ ] Build successful
- [ ] .env.local configured
- [ ] Credentials verified
- [ ] Chrome launches successfully
- [ ] Dashboard loads at http://localhost:3000

Run the checklist:
```bash
npm run setup
```

If all steps pass, you're ready! 🎉

## Production Deployment

### 1. Final Configuration

```bash
# Set production credentials
vi .env.local

# Test login
npm run bot
# Verify login works, then stop with Ctrl+C
```

### 2. Start Dashboard

```bash
# Terminal 1: Dashboard
npm run dev

# Terminal 2: Watch logs
tail -f data/game-data.json
```

### 3. Monitor

- Dashboard: http://localhost:3000
- Console logs
- Telegram notifications
- Data file updates

### 4. Maintenance

```bash
# Update Markov config (if Excel changes)
npm run export:markov

# Restart bot to load new config
npm run bot

# Check data integrity
cat data/game-data.json | jq
```

## Getting Help

### Documentation

- **Setup:** This file (SETUP-GUIDE.md)
- **Quick start:** [QUICKSTART.md](QUICKSTART.md)
- **Migration:** [MIGRATION-SUMMARY.md](MIGRATION-SUMMARY.md)
- **Markov:** [MARKOV-IMPLEMENTATION.md](MARKOV-IMPLEMENTATION.md)
- **Excel analysis:** [EXCEL-ANALYSIS.md](EXCEL-ANALYSIS.md)
- **Complete:** [IMPLEMENTATION-COMPLETE.md](IMPLEMENTATION-COMPLETE.md)

### Logs

Check console output for:
- ✅ Success messages
- ⚠️  Warnings
- ❌ Errors

### Common Issues

1. **Chrome won't launch** → Remove `chrome_caliente_session/`
2. **Port in use** → Kill process or use different port
3. **Login fails** → Verify credentials in `.env.local`
4. **No predictions** → Check Markov config exported
5. **Build fails** → Clear cache and reinstall

## Summary

**Complete setup in one command:**
```bash
npm run setup
```

**Then run:**
```bash
npm run dev  # Dashboard
# or
npm run bot  # Bot only
```

**That's it! 🚀**
