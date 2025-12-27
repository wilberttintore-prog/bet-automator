import { Page, Frame } from 'playwright';
import { BotConfig, GameResult } from '../types';

export class PredictionBetting {
  private config: BotConfig;
  private lastPredictionBetTime: number = 0;
  private debounceMs: number = 400;

  constructor(config: BotConfig) {
    this.config = config;
    this.debounceMs = config.prediction.debounceMs;
  }

  /**
   * Check if prediction bet should be placed based on signal
   */
  shouldBet(currentResult: GameResult | null, signal: any): boolean {
    if (!this.config.prediction.enabled) {
      return false;
    }

    if (!currentResult || !signal) {
      return false;
    }

    // Debounce check
    const now = Date.now();
    if (now - this.lastPredictionBetTime < this.debounceMs) {
      return false;
    }

    // Check if signal is non-empty
    const signalValue = typeof signal === 'string' ? signal.trim() : String(signal);
    return signalValue.length > 0 && signalValue !== '0';
  }

  /**
   * Execute prediction bet based on signal
   * Zone 36-40: 1 click
   * Zone 41-49: 2 clicks
   */
  async executeBet(page: Page | Frame, signal: any): Promise<boolean> {
    this.lastPredictionBetTime = Date.now();

    console.log(`🎯 Executing prediction bet (signal: ${signal})...`);

    try {
      // Wait for timer (betting window)
      if (!(await this.waitForTimer(page))) {
        console.log('⚠️  Timer not visible, skipping prediction bet');
        return false;
      }

      // Add small delay after Excel recalculates
      await this.sleep(this.debounceMs);

      // Select chip (default: 100)
      await this.selectChip(page, this.config.prediction.chipDefault);

      // Place bets on zones
      await this.placeZoneBets(page);

      console.log('✅ Prediction bet placed');
      return true;
    } catch (error) {
      console.error('❌ Prediction bet failed:', error);
      return false;
    }
  }

  /**
   * Place bets on both zones
   */
  private async placeZoneBets(page: Page | Frame): Promise<void> {
    // Zone 36-40: click N times
    for (let i = 0; i < this.config.prediction.zone36_40Clicks; i++) {
      await this.clickZone3640(page);
      await this.sleep(100);
    }

    // Zone 41-49: click N times
    for (let i = 0; i < this.config.prediction.zone41_49Clicks; i++) {
      await this.clickZone4149(page);
      await this.sleep(100);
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

      const delayMs = parseInt(process.env.PRED_TIMER_DELAY_AFTER_VISIBLE_MS || '300', 10);
      await this.sleep(delayMs);

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Select chip for betting
   */
  private async selectChip(page: Page | Frame, chipValue: number): Promise<void> {
    try {
      // Build locators based on chip value
      let locator1: string;
      let locator2: string;

      switch (chipValue) {
        case 20:
          locator1 = process.env.PRED_CHIP20_LOCATOR1 || 'role:img|text:20|use';
          locator2 = process.env.PRED_CHIP20_LOCATOR2 || 'text:20';
          break;
        case 100:
          locator1 = process.env.PRED_CHIP100_LOCATOR1 || 'role:img|text:100|use';
          locator2 = process.env.PRED_CHIP100_LOCATOR2 || 'text:100';
          break;
        case 200:
          locator1 = process.env.PRED_CHIP200_LOCATOR1 || 'role:img|text:200|use';
          locator2 = process.env.PRED_CHIP200_LOCATOR2 || 'text:200';
          break;
        case 500:
          locator1 = process.env.PRED_CHIP500_LOCATOR1 || 'role:img|text:500|use';
          locator2 = process.env.PRED_CHIP500_LOCATOR2 || 'text:500';
          break;
        case 2000:
          locator1 = process.env.PRED_CHIP2000_LOCATOR1 || 'role:img|text:2,000|use';
          locator2 = process.env.PRED_CHIP2000_LOCATOR2 || 'text:2,000';
          break;
        default:
          throw new Error(`Unsupported chip value: ${chipValue}`);
      }

      // Try primary locator
      try {
        const chip = page.locator(`role=img[name="${chipValue}"]`).locator('use').first();
        if (await chip.isVisible({ timeout: 2000 })) {
          await chip.click();
          await this.sleep(75);
          return;
        }
      } catch {
        // Try alternative
        const chip = page.locator(locator2).first();
        await chip.click();
        await this.sleep(75);
      }
    } catch (error) {
      console.error(`❌ Failed to select chip ${chipValue}:`, error);
      throw error;
    }
  }

  /**
   * Click zone 36-40
   */
  private async clickZone3640(page: Page | Frame): Promise<void> {
    try {
      const primarySelector =
        process.env.PRED_ZONE_36_40_PRIMARY ||
        '.andarbahar-bet-place--EaTbX.andarbahar-bet-place_card-bet-36-to-40--m2TUA > .andarbahar-bet-place__chip--f2EEx';

      const zone = page.locator(primarySelector).first();

      if (await zone.isVisible({ timeout: 2000 })) {
        await zone.click();
        return;
      }
    } catch {
      // Try alternative: find by text
      try {
        const byText = process.env.PRED_ZONE_36_40_BY_TEXT || '36-40';
        const nth = parseInt(process.env.PRED_ZONE_36_40_TEXT_NTH || '3', 10);

        const zone = page.locator(`text=${byText}`).nth(nth);
        await zone.click();
      } catch (error) {
        console.error('❌ Failed to click zone 36-40:', error);
        throw error;
      }
    }
  }

  /**
   * Click zone 41-49
   */
  private async clickZone4149(page: Page | Frame): Promise<void> {
    try {
      const primarySelector =
        process.env.PRED_ZONE_41_49_PRIMARY ||
        '.andarbahar-bet-place--EaTbX.andarbahar-bet-place_card-bet-41-to-49--dokVv > .andarbahar-bet-place__chip--f2EEx';

      const zone = page.locator(primarySelector).first();

      if (await zone.isVisible({ timeout: 2000 })) {
        await zone.click();
        return;
      }
    } catch {
      // Try alternative: find by text
      try {
        const byText = process.env.PRED_ZONE_41_49_BY_TEXT || '41-49';
        const nth = parseInt(process.env.PRED_ZONE_41_49_TEXT_NTH || '3', 10);

        const zone = page.locator(`text=${byText}`).nth(nth);
        await zone.click();
      } catch (error) {
        console.error('❌ Failed to click zone 41-49:', error);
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
    return this.lastPredictionBetTime;
  }
}
