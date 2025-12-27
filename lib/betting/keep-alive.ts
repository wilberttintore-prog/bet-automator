import { Page, Frame } from 'playwright';
import { BotConfig } from '../types';

export class KeepAliveBetting {
  private config: BotConfig;
  private lastBetTime: number = 0;
  private lastAttemptTime: number = 0;
  private debounceMs: number = 3000;

  constructor(config: BotConfig) {
    this.config = config;
  }

  /**
   * Check if keep-alive bet is needed
   */
  shouldBet(lastResultTime: number | null, lastBetTime: number | null): boolean {
    if (!this.config.keepAlive.enabled) {
      return false;
    }

    // Need at least one result before keep-alive
    if (!lastResultTime) {
      return false;
    }

    const now = Date.now();
    const keepAlivePeriodMs = this.config.keepAlive.minutes * 60 * 1000;

    // Check debounce
    if (now - this.lastAttemptTime < this.debounceMs) {
      return false;
    }

    // Check if enough time has passed since last bet
    const timeSinceLastBet = lastBetTime ? now - lastBetTime : Infinity;

    return timeSinceLastBet >= keepAlivePeriodMs;
  }

  /**
   * Execute keep-alive bet (chip 20 → zone 16-25)
   */
  async executeBet(page: Page | Frame): Promise<boolean> {
    this.lastAttemptTime = Date.now();

    console.log('🎯 Executing keep-alive bet...');

    try {
      // Wait for timer to be visible (betting window open)
      if (await this.waitForTimer(page)) {
        // Add human-like delay
        await this.sleep(this.config.keepAlive.humanDelayMs);

        // Select chip 20
        await this.selectChip(page, 20);

        // Click on zone 16-25
        await this.clickZone(page);

        this.lastBetTime = Date.now();

        console.log('✅ Keep-alive bet placed');
        return true;
      }

      console.log('⚠️  Timer not visible, skipping keep-alive bet');
      return false;
    } catch (error) {
      console.error('❌ Keep-alive bet failed:', error);
      return false;
    }
  }

  /**
   * Wait for betting timer to be visible
   */
  private async waitForTimer(page: Page | Frame): Promise<boolean> {
    try {
      const timerSelector = process.env.TIMER_SELECTOR || '.round-timers';
      const timeoutMs = parseInt(process.env.TIMER_VISIBLE_TIMEOUT_MS || '15000', 10);

      const timer = page.locator(timerSelector).first();
      await timer.waitFor({ state: 'visible', timeout: timeoutMs });

      const delayMs = parseInt(process.env.TIMER_DELAY_AFTER_VISIBLE_MS || '1000', 10);
      await this.sleep(delayMs);

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Select chip (20)
   */
  private async selectChip(page: Page | Frame, chipValue: number): Promise<void> {
    try {
      // Try primary locator
      const chip = page.locator(`role=img[name="${chipValue}"]`).locator('use').first();

      if (await chip.isVisible({ timeout: 2000 })) {
        await chip.click();
        await this.sleep(100);
        return;
      }
    } catch {
      // Try alternative
      try {
        const chip = page.locator(`text=${chipValue}`).first();
        await chip.click();
        await this.sleep(100);
      } catch (error) {
        console.error(`❌ Failed to select chip ${chipValue}:`, error);
        throw error;
      }
    }
  }

  /**
   * Click on betting zone 16-25
   */
  private async clickZone(page: Page | Frame): Promise<void> {
    try {
      // Try primary selector
      const zone = page.locator(this.config.keepAlive.sectorPrimary).first();

      if (await zone.isVisible({ timeout: 2000 })) {
        await zone.click();
        await this.sleep(100);
        return;
      }
    } catch {
      // Try alternative: find by text "16-25"
      try {
        const zone = page.locator('text=16-25').nth(3);
        await zone.click();
        await this.sleep(100);
      } catch (error) {
        console.error('❌ Failed to click zone 16-25:', error);
        throw error;
      }
    }
  }

  /**
   * Sleep helper
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get last bet time
   */
  getLastBetTime(): number {
    return this.lastBetTime;
  }

  /**
   * Update last bet time (for external bets)
   */
  updateLastBetTime(time: number): void {
    this.lastBetTime = time;
  }
}
