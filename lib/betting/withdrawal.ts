import { Page } from 'playwright';
import { BotConfig, WithdrawalCalculation } from '../types';
import { WithdrawalCalculator } from '../utils/withdrawal';

export class WithdrawalAutomation {
  private config: BotConfig;
  private calculator: WithdrawalCalculator;
  private lastWithdrawalTime: number = 0;
  private cooldownMs: number = 30000;

  constructor(config: BotConfig) {
    this.config = config;
    this.calculator = new WithdrawalCalculator(
      config.withdrawal.saldoMinimo,
      config.withdrawal.saldoMaximo,
      config.withdrawal.minPesos
    );
    this.cooldownMs = parseInt(process.env.WITHDRAW_COOLDOWN_MS || '30000', 10);
  }

  /**
   * Calculate if withdrawal is needed
   */
  calculateWithdrawal(balance: number): WithdrawalCalculation {
    return this.calculator.calculate(balance);
  }

  /**
   * Check if withdrawal automation should run
   */
  shouldWithdraw(balance: number): boolean {
    if (!this.config.withdrawal.enabled || !this.config.withdrawal.clickEnabled) {
      return false;
    }

    // Check cooldown
    const now = Date.now();
    if (now - this.lastWithdrawalTime < this.cooldownMs) {
      return false;
    }

    const calc = this.calculator.calculate(balance);
    return calc.shouldWithdraw;
  }

  /**
   * Execute withdrawal automation
   */
  async executeWithdrawal(
    gamePage: Page,
    baseSitePage: Page,
    amount: number
  ): Promise<boolean> {
    console.log(`💸 Executing withdrawal: $${amount}...`);

    try {
      // Navigate to site page (non-game)
      await baseSitePage.bringToFront();
      await this.sleep(500);

      // Click "Mi Cuenta"
      await this.clickMiCuenta(baseSitePage);
      await this.sleep(800);

      // Click "Retirar"
      await this.clickRetirar(baseSitePage);
      await this.sleep(800);

      // Fill amount
      await this.fillAmount(baseSitePage, amount);
      await this.sleep(500);

      // Click "Retirar" button
      await this.clickRetirarButton(baseSitePage);
      await this.sleep(1000);

      // Handle confirmation popup
      await this.handleConfirmationPopup(baseSitePage);
      await this.sleep(500);

      // Close any remaining modals
      await this.closeModals(baseSitePage);

      // Return focus to game
      if (this.config.withdrawal.saldoMinimo) {
        await gamePage.bringToFront();
        await this.sleep(300);
      }

      this.lastWithdrawalTime = Date.now();

      console.log('✅ Withdrawal executed successfully');
      return true;
    } catch (error) {
      console.error('❌ Withdrawal failed:', error);
      return false;
    }
  }

  /**
   * Click "Mi Cuenta" link
   */
  private async clickMiCuenta(page: Page): Promise<void> {
    try {
      const link = page.locator('role=link[name="Mi Cuenta" i]').first();
      await link.waitFor({ state: 'visible', timeout: 5000 });
      await link.click();
    } catch (error) {
      // Try alternative
      const link = page.locator('text=Mi Cuenta').first();
      await link.click();
    }
  }

  /**
   * Click "Retirar" link
   */
  private async clickRetirar(page: Page): Promise<void> {
    try {
      const link = page.locator('role=link[name="Retirar" i]').first();
      await link.waitFor({ state: 'visible', timeout: 5000 });
      await link.click();
    } catch (error) {
      // Try alternative
      const link = page.locator('text=Retirar').first();
      await link.click();
    }
  }

  /**
   * Fill withdrawal amount
   */
  private async fillAmount(page: Page, amount: number): Promise<void> {
    try {
      const input = page.locator('role=textbox[name="Cantidad" i]').first();
      await input.waitFor({ state: 'visible', timeout: 5000 });
      await input.clear();
      await input.fill(String(amount));
    } catch (error) {
      // Try alternative
      const input = page.locator('input[name*="cantidad" i]').first();
      await input.clear();
      await input.fill(String(amount));
    }
  }

  /**
   * Click "Retirar" button
   */
  private async clickRetirarButton(page: Page): Promise<void> {
    try {
      const button = page.locator('role=button[name="Retirar" i]').first();
      await button.waitFor({ state: 'visible', timeout: 5000 });
      await button.click();
    } catch (error) {
      // Try alternative
      const button = page.locator('button:has-text("Retirar")').first();
      await button.click();
    }
  }

  /**
   * Handle confirmation popup
   */
  private async handleConfirmationPopup(page: Page): Promise<void> {
    try {
      // Try to click "Aceptar" in popup
      const acceptButton = page.locator('text=Aceptar').first();
      if (await acceptButton.isVisible({ timeout: 2000 })) {
        await acceptButton.click();
        await this.sleep(500);
      }
    } catch {
      // Ignore if popup not found
    }
  }

  /**
   * Close any remaining modals
   */
  private async closeModals(page: Page): Promise<void> {
    try {
      const closeButton = page.locator('.micon-close-btn').first();
      if (await closeButton.isVisible({ timeout: 1000 })) {
        await closeButton.click();
      }
    } catch {
      // Ignore if no modals
    }
  }

  /**
   * Sleep helper
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get balance status
   */
  getBalanceStatus(balance: number): {
    status: 'critical' | 'low' | 'normal' | 'high' | 'excess';
    message: string;
  } {
    return this.calculator.getBalanceStatus(
      balance,
      this.config.withdrawal.saldoMinAlerta,
      this.config.withdrawal.saldoMinCritico
    );
  }

  /**
   * Check if balance is in alert range
   */
  isLowBalance(balance: number): boolean {
    return this.calculator.isInAlertRange(balance, this.config.withdrawal.saldoMinAlerta);
  }

  /**
   * Check if balance is critically low
   */
  isCriticalBalance(balance: number): boolean {
    return this.calculator.isCriticallyLow(balance, this.config.withdrawal.saldoMinCritico);
  }
}
