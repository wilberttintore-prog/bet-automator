# Bet Automator - Next.js Migration

Complete migration of the Python-based bet automation tool to Next.js with TypeScript, Playwright, and a modern web dashboard.

## Overview

This application automates betting on the Andar Bahar game at Caliente.mx with:
- **Browser Automation**: Playwright for Chrome
- **Data Storage**: JSON files (replacing Excel)
- **Predictions**: Markov chain models (M2/M3)
- **UI**: Modern dashboard with Next.js + Tailwind CSS
- **Notifications**: Telegram alerts
- **Auto-betting**: Keep-alive and prediction betting
- **Withdrawal**: Automatic withdrawal management

## Quick Start

### One-Command Setup

Run everything with a single command:

```bash
npm run setup
```

This will:
1. ✅ Check prerequisites (Node.js, Python)
2. ✅ Install all dependencies
3. ✅ Export Markov configuration from Excel
4. ✅ Run tests
5. ✅ Build the application
6. ✅ Show setup summary

**See [SETUP-GUIDE.md](SETUP-GUIDE.md) for detailed instructions.**

### Prerequisites

- Node.js 18+ (install from https://nodejs.org/)
- Python 3.9+ (for Excel export)
- Chrome browser

## Usage

### Web Dashboard

Start the Next.js development server:

```bash
npm run dev
```

Then open http://localhost:3000 to view the dashboard.

### Bot Standalone

Run the bot directly:

```bash
npm run bot
```

Press `Ctrl+C` to stop gracefully.

## Available Commands

```bash
# Setup & Testing
npm run setup              # Complete setup (runs everything)
npm run export:markov      # Export Markov config from Excel
npm run test:markov        # Test basic Markov engine
npm run test:markov-real   # Test with real sequences

# Running
npm run dev                # Web dashboard (http://localhost:3000)
npm run bot                # Bot only (no UI)
npm run build              # Production build
npm start                  # Production server

# Development
npm install                # Install dependencies
npm run lint               # Run linter
```

## Project Structure

```
bet-automator/
├── app/                    # Next.js pages & API
├── lib/                    # Core library
│   ├── bot/               # Main orchestrator
│   ├── browser/           # Playwright automation
│   ├── storage/           # JSON data storage
│   ├── markov/            # Prediction engines (basic + advanced)
│   ├── betting/           # Betting logic
│   ├── telegram/          # Notifications
│   ├── config/            # Configuration
│   └── types/             # TypeScript types
├── scripts/               # Setup and test scripts
│   ├── run-all.sh         # Complete setup script
│   ├── export-markov-config.py  # Excel export
│   ├── test-markov.ts     # Markov tests
│   └── test-markov-real.ts
├── data/                  # JSON data files
│   ├── game-data.json     # Game results & predictions
│   └── markov-config/     # Exported Markov configuration
├── legacy-code/           # Original Python code
└── .env.local             # Environment config
```

## Features Migrated from Python

✅ Browser automation with Playwright
✅ Keep-alive betting (chip 20 → zone 16-25)
✅ Prediction betting (zones 36-40, 41-49)
✅ Withdrawal automation
✅ **Advanced Markov predictions (M2/M3)** with Excel configuration
✅ Telegram notifications
✅ Watchdog monitoring
✅ JSON storage (replaces Excel)

## Advanced Markov Predictions

The bot uses an advanced Markov prediction system that matches the legacy Python implementation:

**Features:**
- 🔮 M2 (2nd order) and M3 (3rd order) predictions
- 📊 Configuration loaded from Excel VISTA M2/M3 sheets
- 🎯 Frequency threshold filtering (M2: ≥3, M3: ≥1)
- 📈 Probability threshold filtering (M2: ≥0.05, M3: ≥0.1)
- 🚫 Range exclusion (excludes 1-20 and 50-69)
- 💯 Confidence scores based on transition probabilities

**How it works:**
1. Export configuration from Excel → `npm run export:markov`
2. Bot loads 381 M2 sequences and 496 M3 sequences
3. For each new result, generates predictions using:
   - Last 2 numbers for M2 (e.g., `15-42` → predicts `37`)
   - Last 3 numbers for M3 (e.g., `23-15-42` → predicts `39`)
4. Applies filters to ensure high-quality predictions
5. Returns predictions with confidence scores

**See [MARKOV-IMPLEMENTATION.md](MARKOV-IMPLEMENTATION.md) for details.**

## Configuration

Key settings in `.env.local`:

- **CASINO_EMAIL / CASINO_PASSWORD**: Login credentials
- **KEEPALIVE_ENABLED / KEEPALIVE_MINUTES**: Keep-alive settings
- **PRED_ENABLED / PRED_CHIP_DEFAULT**: Prediction betting
- **WITHDRAW_ENABLED / WITHDRAW_SALDO_MINIMO / WITHDRAW_SALDO_MAXIMO**: Withdrawals
- **MARKOV_ENABLED / MARKOV_HISTORY_MAX**: Predictions
- **TELEGRAM_TOKEN / TELEGRAM_CHAT_ID**: Notifications

## Data Format

JSON replaces Excel:

```json
{
  "results": [
    {
      "number": 15,          // Column G
      "m2Prediction": 23,    // Column E
      "m3Prediction": 42,    // Column F
      "signal": "",          // Column I
      "jValue": 0            // Column J
    }
  ],
  "balance": 15000,         // Cell A1
  "withdrawAmount": 0       // Cell B1
}
```

## Dashboard

The web UI shows:
- Real-time game results
- Balance & withdrawal amounts
- Markov predictions (M2/M3)
- Auto-refresh every 3 seconds

## Troubleshooting

**Chrome won't launch:**
- Ensure Chrome is installed
- Check `CHROME_USER_DATA_DIR` path

**Can't login:**
- Verify credentials in `.env.local`
- Check if site structure changed

**No results:**
- Verify game page loaded
- Check iframe selectors

**Data not saving:**
- Ensure `data/` directory exists
- Check file permissions

## Security

⚠️ Never commit `.env.local` to version control - it contains sensitive credentials.

## License

Private automation tool. Use responsibly per Caliente.mx terms of service.
