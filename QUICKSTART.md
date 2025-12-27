# Quick Start Guide

## Setup (5 minutes)

### 1. Install Node.js
Download and install Node.js 18+ from https://nodejs.org/

Verify installation:
```bash
node --version
# Should show v18.x.x or higher
```

### 2. Install Dependencies
```bash
cd /Users/willy/Code/bet-automator
npm install
```

This will install all required packages including Playwright.

### 3. Install Playwright Browsers
```bash
npx playwright install chromium
```

### 4. Create Data Directory
```bash
mkdir -p data
```

### 5. Verify Configuration
Check `.env.local` file - credentials should already be set:
```bash
cat .env.local | grep CASINO_EMAIL
# Should show: CASINO_EMAIL=vaxxumwsst@gmail.com
```

## Running the Application

### Option 1: Web Dashboard (Recommended)

Start the Next.js server:
```bash
npm run dev
```

Then open your browser to:
```
http://localhost:3000
```

You'll see:
- Real-time game results
- Current balance
- Markov predictions (M2/M3)
- Statistics

The dashboard auto-refreshes every 3 seconds.

### Option 2: Bot Only (No UI)

Run the bot directly:
```bash
npm run bot
```

You'll see console output like:
```
🤖 Initializing Bet Bot...
✅ Loaded 0 historical results into Markov engine
✅ Bot initialized successfully
🚀 Starting Bet Bot...
🚀 Launching Chrome browser...
✅ Browser launched successfully
🔐 Logging in...
✅ Email filled
✅ Password filled
✅ Login button clicked
✅ Login successful
🎲 Navigating to Andar Bahar table...
...
```

Press `Ctrl+C` to stop.

## What Happens When Running

### Startup Sequence
1. ✅ Loads configuration from `.env.local`
2. ✅ Initializes data store (creates/reads `data/game-data.json`)
3. ✅ Loads Markov engine with historical data
4. ✅ Sends Telegram startup notification
5. ✅ Launches Chrome browser
6. ✅ Logs in to Caliente.mx
7. ✅ Navigates to Andar Bahar game
8. ✅ Opens results panel
9. ✅ Enters main capture loop

### Main Loop
Every ~0.7 seconds:
1. 📖 Reads top 2 results from game
2. 🆕 Detects new results (debounced)
3. 💾 Writes to JSON file
4. 🔮 Generates Markov predictions (M2/M3)
5. 💰 Reads balance from game
6. 🎯 Places keep-alive bet (every 4 minutes)
7. 🎲 Places prediction bets (if signal present)
8. 💸 Executes withdrawals (if balance > max)
9. 📱 Sends Telegram alerts (if needed)

## Verifying It Works

### 1. Check Console Output
You should see:
```
🎲 New result: 15
🔮 Markov predictions - M2: 23, M3: 42
✅ Result saved to data store
```

### 2. Check Data File
```bash
cat data/game-data.json | jq
```

Should show:
```json
{
  "results": [
    {
      "id": "result_...",
      "number": 15,
      "timestamp": "2025-12-26T...",
      "m2Prediction": 23,
      "m3Prediction": 42
    }
  ],
  "balance": 15000,
  "withdrawAmount": 0,
  ...
}
```

### 3. Check Telegram
If enabled, you should receive:
```
🔔 Bot Maestro iniciado correctamente
⏰ [timestamp]
```

### 4. Check Dashboard
If running web UI, refresh http://localhost:3000 and see:
- Results table populated
- Balance updated
- M2/M3 predictions shown

## Troubleshooting

### Chrome doesn't launch
**Problem:** Browser won't start

**Solution:**
```bash
# Delete Chrome profile and try again
rm -rf ./chrome_caliente_session
npm run bot
```

### Login fails
**Problem:** Can't log in to Caliente.mx

**Check:**
1. Credentials in `.env.local`:
   ```bash
   cat .env.local | grep CASINO_
   ```
2. Site structure hasn't changed (verify manually)

### No results captured
**Problem:** Bot runs but doesn't capture results

**Check:**
1. Game page loaded correctly
2. Results panel is visible
3. Console shows any errors

### Data not saving
**Problem:** `game-data.json` not created

**Solution:**
```bash
# Ensure data directory exists and is writable
mkdir -p data
chmod 755 data
```

### Port 3000 already in use
**Problem:** `npm run dev` fails

**Solution:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 npm run dev
```

## Stopping the Bot

### Graceful Shutdown
Press `Ctrl+C` in the terminal.

The bot will:
1. 🛑 Stop main loop
2. 💾 Save all data
3. 🌐 Close browser
4. ✅ Exit cleanly

### Force Stop (if needed)
If bot hangs, use `Ctrl+\` (SIGQUIT) or:
```bash
# Find process
ps aux | grep "npm run bot"

# Kill it
kill -9 <PID>
```

## Configuration Quick Reference

### Keep-Alive
```bash
KEEPALIVE_ENABLED=true
KEEPALIVE_MINUTES=4          # Bet every 4 minutes
```

### Prediction
```bash
PRED_ENABLED=true
PRED_CHIP_DEFAULT=100        # Use 100 chip
PRED_ZONE_36_40_CLICKS=1     # 1 click on 36-40
PRED_ZONE_41_49_CLICKS=2     # 2 clicks on 41-49
```

### Withdrawal
```bash
WITHDRAW_ENABLED=on
WITHDRAW_SALDO_MINIMO=15000  # Keep minimum $15,000
WITHDRAW_SALDO_MAXIMO=20000  # Withdraw if above $20,000
WITHDRAW_MIN_PESOS=100       # Minimum withdrawal amount
```

### Markov
```bash
MARKOV_ENABLED=off           # Enable predictions
MARKOV_HISTORY_MAX=20        # Use last 20 results
```

## Next Steps

Once everything is working:

1. **Monitor** - Let it run for 30 minutes, observe behavior
2. **Verify** - Check data accuracy vs original Excel
3. **Tune** - Adjust keep-alive interval, prediction settings
4. **Enhance** - Add custom features, analytics
5. **Deploy** - Run in production

## Getting Help

If you encounter issues:

1. Check console output for errors
2. Review logs in terminal
3. Verify configuration in `.env.local`
4. Check data file permissions
5. Review Chrome profile directory

## Important Notes

⚠️ **Security:**
- Never commit `.env.local` to git
- Keep Telegram tokens private
- Secure the data directory

⚠️ **Testing:**
- Test with small amounts first
- Verify all betting logic
- Monitor for several hours before full deployment

⚠️ **Maintenance:**
- Check for site updates regularly
- Update selectors if game UI changes
- Monitor error logs

## Success Checklist

- ✅ Node.js installed
- ✅ Dependencies installed (`npm install`)
- ✅ Playwright browsers installed
- ✅ Data directory created
- ✅ Configuration verified
- ✅ Chrome launches successfully
- ✅ Login works
- ✅ Game navigation works
- ✅ Results captured
- ✅ Data saved to JSON
- ✅ Dashboard displays data
- ✅ Telegram notifications work

Once all items are checked, you're ready for production! 🎉
