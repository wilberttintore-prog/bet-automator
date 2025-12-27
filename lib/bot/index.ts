import { config } from '../config';
import { BrowserAutomation } from '../browser/automation';
import { DataStore, getDataStore } from '../storage/data-store';
import { MarkovEngine, getMarkovEngine } from '../markov/engine';
import { AdvancedMarkovEngine, getAdvancedMarkovEngine } from '../markov/advanced-engine';
import { TelegramNotifier, getTelegramNotifier } from '../telegram/notifier';
import { KeepAliveBetting } from '../betting/keep-alive';
import { PredictionBetting } from '../betting/prediction';
import { WithdrawalAutomation } from '../betting/withdrawal';
import { BotStatus, BotEvent } from '../types';
import { Page, Frame } from 'playwright';

export class BetBot {
  private config = config;
  private browser: BrowserAutomation;
  private dataStore: DataStore;
  private markov: MarkovEngine;
  private advancedMarkov: AdvancedMarkovEngine;
  private telegram: TelegramNotifier;
  private keepAlive: KeepAliveBetting;
  private prediction: PredictionBetting;
  private withdrawal: WithdrawalAutomation;

  private running: boolean = false;
  private lastResultTime: number | null = null;
  private lastBetTime: number | null = null;
  private lastPair: [number, number | null] | null = null;
  private watchdogStartTime: number = Date.now();

  private status: BotStatus = {
    running: false,
    connected: false,
    balance: 0,
    errors: [],
    stats: {
      totalResults: 0,
      keepAliveCount: 0,
      predictionBets: 0,
      withdrawals: 0,
      uptime: 0,
    },
  };

  constructor() {
    this.browser = new BrowserAutomation(this.config);
    this.dataStore = getDataStore(this.config.jsonDataPath);
    this.markov = getMarkovEngine(this.config.markov.historyMax);
    this.advancedMarkov = getAdvancedMarkovEngine(this.config.markov.historyMax);
    this.telegram = getTelegramNotifier(this.config.telegram.token, this.config.telegram.chatId);
    this.keepAlive = new KeepAliveBetting(this.config);
    this.prediction = new PredictionBetting(this.config);
    this.withdrawal = new WithdrawalAutomation(this.config);
  }

  /**
   * Initialize the bot
   */
  async initialize(): Promise<void> {
    console.log('🤖 Initializing Bet Bot...');

    try {
      // Initialize data store
      await this.dataStore.initialize();

      // Load Markov configuration from exported Excel data
      console.log('📖 Loading Markov configuration...');
      await this.advancedMarkov.loadConfig();

      // Load existing results into Markov engines
      const existingResults = this.dataStore.getResults();
      if (existingResults.length > 0) {
        const numbers = existingResults.map((r) => r.number);
        this.markov.loadHistory(numbers);
        this.advancedMarkov.loadHistory(numbers);
        console.log(`✅ Loaded ${numbers.length} historical results into Markov engines`);
      }

      // Show Markov stats
      const stats = this.advancedMarkov.getStats();
      console.log(`📊 Advanced Markov Stats:
  - M2 sequences: ${stats.m2Sequences}
  - M3 sequences: ${stats.m3Sequences}
  - M2 thresholds: freq=${stats.m2Config.freqThreshold}, p=${stats.m2Config.pCondThreshold}
  - M3 thresholds: freq=${stats.m3Config.freqThreshold}, p=${stats.m3Config.pCondThreshold}`);

      // Send startup notification
      if (this.telegram.isEnabled()) {
        await this.telegram.sendStartupMessage();
      }

      console.log('✅ Bot initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize bot:', error);
      throw error;
    }
  }

  /**
   * Start the bot
   */
  async start(): Promise<void> {
    if (this.running) {
      console.log('⚠️  Bot is already running');
      return;
    }

    this.running = true;
    this.status.running = true;

    console.log('🚀 Starting Bet Bot...');

    try {
      // Launch browser
      const { context, gamePage } = await this.browser.launch();

      // Perform login
      await this.browser.login(gamePage);

      // Navigate to game
      const gameWindow = await this.browser.navigateToGame(gamePage);

      // Get game frame
      const gameFrame = await this.browser.getGameFrame(gameWindow);

      // Open results panel
      await this.browser.openResultsPanel(gameFrame);

      this.status.connected = true;

      console.log('✅ Bot started, entering main loop...');

      // Enter main capture loop
      await this.mainLoop(gameWindow, gameFrame);
    } catch (error) {
      console.error('❌ Bot crashed:', error);
      this.addError('fatal', String(error));

      if (this.telegram.isEnabled()) {
        await this.telegram.sendErrorAlert(String(error), true);
      }

      throw error;
    } finally {
      await this.stop();
    }
  }

  /**
   * Main capture and betting loop
   */
  private async mainLoop(gamePage: Page, gameFrame: Frame | Page): Promise<void> {
    const DEBOUNCE_MS = 400;
    let lastChangeMs = 0;

    while (this.running) {
      try {
        // Close any session modals
        await this.browser.closeSessionModals(gamePage);

        // Read current balance
        const balance = await this.browser.readBalance(gamePage);
        if (balance > 0) {
          this.status.balance = balance;

          // Check withdrawal needs
          await this.handleWithdrawal(gamePage, balance);

          // Check low balance alerts
          await this.handleBalanceAlerts(balance);
        }

        // Read top results
        const topResults = await this.browser.readTopResults(gameFrame, 2);

        if (topResults.length === 0) {
          // Check watchdog
          await this.checkWatchdog();
          await this.sleep(700);
          continue;
        }

        const currentPair: [number, number | null] = [topResults[0], topResults[1] || null];

        // Check if new result
        if (!this.lastPair || currentPair[0] !== this.lastPair[0]) {
          const now = Date.now();

          // Debounce: avoid duplicate captures
          if (now - lastChangeMs < DEBOUNCE_MS) {
            await this.sleep(100);
            continue;
          }

          lastChangeMs = now;

          // Process new result
          await this.processNewResult(currentPair[0], gamePage, gameFrame);

          this.lastPair = currentPair;
          this.lastResultTime = now;
          this.watchdogStartTime = now; // Reset watchdog
        }

        // Check keep-alive
        await this.handleKeepAlive(gameFrame);

        // Sleep before next iteration
        await this.sleep(this.getReadPeriod());
      } catch (error) {
        console.error('❌ Error in main loop:', error);
        this.addError('non-fatal', String(error));
        await this.sleep(2000);
      }
    }
  }

  /**
   * Process a new game result
   */
  private async processNewResult(number: number, gamePage: Page, gameFrame: Frame | Page): Promise<void> {
    console.log(`🎲 New result: ${number}`);

    try {
      // Add to Markov engine
      if (this.config.markov.enabled) {
        this.markov.addResult(number);
        this.advancedMarkov.addResult(number);

        // Get prediction from advanced engine (uses Excel configuration)
        const jValue = undefined; // TODO: Get from data if needed
        const prediction = this.advancedMarkov.predict(jValue);

        const m2Conf = (prediction.m2Confidence ?? 0) * 100;
        const m3Conf = (prediction.m3Confidence ?? 0) * 100;
        console.log(`🔮 Advanced Markov predictions - M2: ${prediction.m2 ?? 'None'} (conf: ${m2Conf.toFixed(1)}%), M3: ${prediction.m3 ?? 'None'} (conf: ${m3Conf.toFixed(1)}%)`);

        // Save to data store with predictions
        const result = await this.dataStore.addResult(number, prediction);

        // Handle prediction betting
        if (this.config.prediction.enabled) {
          await this.handlePredictionBet(result, gameFrame);
        }
      } else {
        // Save without predictions
        await this.dataStore.addResult(number);
      }

      this.status.stats.totalResults++;
    } catch (error) {
      console.error('❌ Failed to process new result:', error);
      this.addError('non-fatal', String(error));
    }
  }

  /**
   * Handle prediction betting
   */
  private async handlePredictionBet(result: any, gameFrame: Frame | Page): Promise<void> {
    try {
      // In the Excel version, it reads signal from column I (row+1)
      // For now, we'll use a placeholder signal logic
      // You can extend this to read from a calculated field in the JSON

      const signal = result.signal; // This would come from your calculation logic

      if (this.prediction.shouldBet(result, signal)) {
        const success = await this.prediction.executeBet(gameFrame, signal);

        if (success) {
          this.status.stats.predictionBets++;
          this.lastBetTime = Date.now();

          if (this.telegram.isEnabled()) {
            await this.telegram.sendPredictionBetAlert(
              '36-40, 41-49',
              this.config.prediction.chipDefault
            );
          }
        }
      }
    } catch (error) {
      console.error('❌ Prediction bet error:', error);
    }
  }

  /**
   * Handle keep-alive betting
   */
  private async handleKeepAlive(gameFrame: Frame | Page): Promise<void> {
    try {
      if (this.keepAlive.shouldBet(this.lastResultTime, this.lastBetTime)) {
        const success = await this.keepAlive.executeBet(gameFrame);

        if (success) {
          this.status.stats.keepAliveCount++;
          this.lastBetTime = Date.now();
        }
      }
    } catch (error) {
      console.error('❌ Keep-alive error:', error);
    }
  }

  /**
   * Handle withdrawal automation
   */
  private async handleWithdrawal(gamePage: Page, balance: number): Promise<void> {
    try {
      if (this.withdrawal.shouldWithdraw(balance)) {
        const calc = this.withdrawal.calculateWithdrawal(balance);

        const baseSitePage = this.browser.getBaseSitePage();
        if (!baseSitePage) {
          return;
        }

        const success = await this.withdrawal.executeWithdrawal(gamePage, baseSitePage, calc.monto);

        if (success) {
          this.status.stats.withdrawals++;
          await this.dataStore.updateBalance(balance - calc.monto, calc.monto);

          if (this.telegram.isEnabled()) {
            await this.telegram.sendWithdrawalAlert(calc.monto, balance - calc.monto);
          }
        }
      }
    } catch (error) {
      console.error('❌ Withdrawal error:', error);
    }
  }

  /**
   * Handle balance alerts
   */
  private async handleBalanceAlerts(balance: number): Promise<void> {
    try {
      if (this.withdrawal.isCriticalBalance(balance)) {
        if (this.telegram.isEnabled()) {
          await this.telegram.sendLowBalanceAlert(balance, true);
        }
      } else if (this.withdrawal.isLowBalance(balance)) {
        if (this.telegram.isEnabled()) {
          await this.telegram.sendLowBalanceAlert(balance, false);
        }
      }
    } catch (error) {
      // Ignore alert errors
    }
  }

  /**
   * Check watchdog (restart if no results for too long)
   */
  private async checkWatchdog(): Promise<void> {
    if (!this.config.watchdog.enabled) {
      return;
    }

    const now = Date.now();
    const secondsSinceLastResult = (now - this.watchdogStartTime) / 1000;

    if (secondsSinceLastResult > this.config.watchdog.noResultSeconds) {
      console.log(`⏱️  Watchdog: ${secondsSinceLastResult}s without results, restarting...`);

      if (this.telegram.isEnabled()) {
        await this.telegram.sendWatchdogAlert(secondsSinceLastResult);
      }

      // Trigger restart
      this.running = false;
    }
  }

  /**
   * Stop the bot
   */
  async stop(): Promise<void> {
    console.log('🛑 Stopping bot...');

    this.running = false;
    this.status.running = false;
    this.status.connected = false;

    await this.browser.close();

    console.log('✅ Bot stopped');
  }

  /**
   * Get current status
   */
  getStatus(): BotStatus {
    return { ...this.status };
  }

  /**
   * Get data store
   */
  getDataStore(): DataStore {
    return this.dataStore;
  }

  /**
   * Add error to status
   */
  private addError(type: 'fatal' | 'non-fatal', message: string): void {
    this.status.errors.push({
      timestamp: new Date().toISOString(),
      type,
      message,
      fatal: type === 'fatal',
    });

    // Keep only last 50 errors
    if (this.status.errors.length > 50) {
      this.status.errors = this.status.errors.slice(-50);
    }
  }

  /**
   * Get read period with jitter
   */
  private getReadPeriod(): number {
    const base = parseFloat(process.env.READ_PERIOD || '0.7') * 1000;
    const jitter = parseFloat(process.env.READ_PERIOD_JITTER || '0.15') * 1000;
    return Math.max(250, base + (Math.random() * 2 - 1) * jitter);
  }

  /**
   * Sleep helper
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Main entry point for standalone execution
if (require.main === module) {
  const bot = new BetBot();

  bot
    .initialize()
    .then(() => bot.start())
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, shutting down...');
    await bot.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\n🛑 Received SIGTERM, shutting down...');
    await bot.stop();
    process.exit(0);
  });
}
