# Quick Reference Card

## One-Line Commands

```bash
# SETUP (run once)
npm run setup              # Complete setup - runs everything!

# RUN
npm run dev                # Web dashboard (http://localhost:3000)
npm run bot                # Bot only (no UI)

# TEST
npm run test:markov        # Test Markov engine
npm run test:markov-real   # Test with real sequences

# EXPORT
npm run export:markov      # Export config from Excel

# BUILD
npm run build              # Production build
npm start                  # Production server
```

## File Locations

```
Configuration:     .env.local
Game data:         data/game-data.json
Markov config:     data/markov-config/
Chrome profile:    chrome_caliente_session/
```

## Documentation

```
Quick start:       SETUP-GUIDE.md
Markov details:    MARKOV-IMPLEMENTATION.md
Excel analysis:    EXCEL-ANALYSIS.md
Complete summary:  FINAL-SUMMARY.md
```

## Markov Statistics

```
M2 sequences:      381
M3 sequences:      496
M2 threshold:      freq ≥3, prob ≥0.05
M3 threshold:      freq ≥1, prob ≥0.1
Excluded ranges:   1-20, 50-69
```

## Environment Variables (Key Ones)

```bash
# Enable/Disable
MARKOV_ENABLED=on
KEEPALIVE_ENABLED=true
PRED_ENABLED=true
WITHDRAW_ENABLED=on

# Casino
CASINO_EMAIL=vaxxumwsst@gmail.com
CASINO_PASSWORD=***

# Thresholds
KEEPALIVE_MINUTES=4
WITHDRAW_SALDO_MINIMO=15000
WITHDRAW_SALDO_MAXIMO=20000
```

## Troubleshooting

```bash
# Chrome won't launch
rm -rf ./chrome_caliente_session
npm run bot

# Port in use
lsof -ti:3000 | xargs kill -9
npm run dev

# Re-export Markov config
npm run export:markov

# Rebuild
rm -rf .next node_modules
npm install
npm run build
```

## URLs

```
Dashboard:         http://localhost:3000
API - Data:        http://localhost:3000/api/data
API - Status:      http://localhost:3000/api/status
```

## Keyboard Shortcuts

```
Ctrl+C             Stop bot gracefully
Ctrl+\             Force quit (if needed)
```

## Status Indicators

```
🤖  Bot initializing
🚀  Starting up
✅  Success
⚠️   Warning
❌  Error
🎲  New result
🔮  Markov prediction
🎰  Keep-alive bet
💰  Withdrawal
📱  Telegram notification
```

## Quick Checks

```bash
# Verify Node.js
node --version         # Should be v18+ or v20+

# Verify dependencies installed
ls node_modules | wc -l  # Should show ~400+

# Verify Markov config
ls data/markov-config/   # Should show 6 files

# Check build
npm run build           # Should complete with no errors

# Test Markov
npm run test:markov     # Should show ✅ Test completed
```

## What Each Command Does

### `npm run setup`
1. Checks prerequisites
2. Installs dependencies
3. Exports Markov config
4. Runs tests
5. Builds application
6. Shows summary

### `npm run dev`
1. Starts Next.js dev server
2. Watches for file changes
3. Enables hot reload
4. Serves dashboard on port 3000

### `npm run bot`
1. Launches Chrome browser
2. Logs in to Caliente.mx
3. Navigates to game
4. Captures results
5. Generates predictions
6. Places bets
7. Manages withdrawals

### `npm run export:markov`
1. Reads Excel file
2. Exports VISTA M2/M3 configs
3. Exports MARKOV ORDEN 2/3 data
4. Saves to data/markov-config/

### `npm run test:markov`
1. Loads Markov config
2. Tests with sample data
3. Verifies predictions
4. Shows statistics

## Data Flow

```
Excel File (20 MB)
    ↓ (npm run export:markov)
data/markov-config/*.csv + *.json
    ↓ (bot startup)
Advanced Markov Engine (loads config)
    ↓ (new game result)
Generate M2/M3 predictions
    ↓ (with confidence scores)
Save to data/game-data.json
    ↓ (API reads)
Dashboard displays results
```

## First Time Setup

```bash
# 1. Clone/navigate to project
cd /Users/willy/Code/bet-automator

# 2. Run complete setup
npm run setup

# 3. Verify success
# Should see "🎉 Ready for production!"

# 4. Run dashboard
npm run dev

# 5. Open browser
# http://localhost:3000
```

## Production Deployment

```bash
# 1. Build for production
npm run build

# 2. Start production server
npm start

# 3. Or run bot standalone
npm run bot
```

## Monitoring

```bash
# Watch data file
watch -n 1 cat data/game-data.json

# Follow bot logs
npm run bot | tee bot.log

# Check Markov predictions
npm run test:markov
```

## Common Workflows

### Update Markov Config
```bash
# 1. Update Excel file
# 2. Re-export
npm run export:markov

# 3. Restart bot
npm run bot
```

### Debug Predictions
```bash
# 1. Test Markov
npm run test:markov-real

# 2. Check config
cat data/markov-config/vista_m2_config.json

# 3. Verify sequences
head data/markov-config/markov_order_2.csv
```

### Clean Restart
```bash
# 1. Remove data
rm -rf data/game-data.json

# 2. Re-export config
npm run export:markov

# 3. Rebuild
npm run build

# 4. Start fresh
npm run bot
```

---

**Need help?** See [SETUP-GUIDE.md](SETUP-GUIDE.md) for detailed instructions.
