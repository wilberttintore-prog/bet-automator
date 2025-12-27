import { WithdrawalCalculation } from '../types';

export class WithdrawalCalculator {
  private saldoMinimo: number;
  private saldoMaximo: number;
  private minPesos: number;

  constructor(saldoMinimo: number, saldoMaximo: number, minPesos: number) {
    this.saldoMinimo = Math.max(0, saldoMinimo);
    this.saldoMaximo = Math.max(this.saldoMinimo, saldoMaximo);
    this.minPesos = Math.max(0, minPesos);
  }

  /**
   * Calculate withdrawal amount based on current balance
   *
   * Rules:
   * - If balance <= saldoMinimo → no withdrawal (0)
   * - If saldoMinimo < balance <= saldoMaximo → no withdrawal (0)
   * - If balance > saldoMaximo → withdraw (balance - saldoMinimo)
   * - If calculated withdrawal < minPesos → no withdrawal (0)
   */
  calculate(saldo: number): WithdrawalCalculation {
    const balance = Math.max(0, saldo);

    // Case 1: Balance too low
    if (balance <= this.saldoMinimo) {
      return {
        saldo: balance,
        monto: 0,
        shouldWithdraw: false,
        reason: 'Balance at or below minimum threshold',
      };
    }

    // Case 2: Balance in safe zone
    if (balance <= this.saldoMaximo) {
      return {
        saldo: balance,
        monto: 0,
        shouldWithdraw: false,
        reason: 'Balance in safe zone',
      };
    }

    // Case 3: Balance exceeds maximum
    const withdrawAmount = balance - this.saldoMinimo;

    // Check minimum withdrawal amount
    if (withdrawAmount < this.minPesos) {
      return {
        saldo: balance,
        monto: 0,
        shouldWithdraw: false,
        reason: `Withdrawal amount ($${withdrawAmount}) below minimum ($${this.minPesos})`,
      };
    }

    return {
      saldo: balance,
      monto: Math.floor(withdrawAmount),
      shouldWithdraw: true,
      reason: 'Balance exceeds maximum threshold',
    };
  }

  /**
   * Check if balance is in alert range
   */
  isInAlertRange(saldo: number, alertThreshold: number): boolean {
    return saldo > 0 && saldo <= alertThreshold;
  }

  /**
   * Check if balance is critically low
   */
  isCriticallyLow(saldo: number, criticalThreshold: number): boolean {
    return saldo > 0 && saldo <= criticalThreshold;
  }

  /**
   * Get balance status
   */
  getBalanceStatus(saldo: number, alertThreshold: number, criticalThreshold: number): {
    status: 'critical' | 'low' | 'normal' | 'high' | 'excess';
    message: string;
  } {
    if (saldo <= criticalThreshold) {
      return {
        status: 'critical',
        message: `Balance critically low: $${saldo.toFixed(2)}`,
      };
    }

    if (saldo <= alertThreshold) {
      return {
        status: 'low',
        message: `Balance low: $${saldo.toFixed(2)}`,
      };
    }

    if (saldo <= this.saldoMinimo) {
      return {
        status: 'low',
        message: `Balance near minimum: $${saldo.toFixed(2)}`,
      };
    }

    if (saldo <= this.saldoMaximo) {
      return {
        status: 'normal',
        message: `Balance in safe zone: $${saldo.toFixed(2)}`,
      };
    }

    const excess = saldo - this.saldoMaximo;
    return {
      status: 'excess',
      message: `Balance exceeds maximum by $${excess.toFixed(2)}`,
    };
  }

  /**
   * Format withdrawal calculation for display
   */
  formatCalculation(calc: WithdrawalCalculation): string {
    const lines = [
      `💸 Withdrawal Calculation:`,
      `  Current Balance: $${calc.saldo.toFixed(2)}`,
      `  Withdrawal Amount: $${calc.monto}`,
      `  Should Withdraw: ${calc.shouldWithdraw ? 'YES' : 'NO'}`,
    ];

    if (calc.reason) {
      lines.push(`  Reason: ${calc.reason}`);
    }

    if (calc.shouldWithdraw) {
      const newBalance = calc.saldo - calc.monto;
      lines.push(`  New Balance: $${newBalance.toFixed(2)}`);
    }

    return lines.join('\n');
  }
}

// Helper function to parse balance from text
export function parseBalance(text: string): number {
  try {
    // Look for patterns like "$ 7,401.45"
    const matches = text.match(/\$\s*([\d.,]+)/);
    if (!matches) {
      return 0;
    }

    const raw = matches[1];
    const cleaned = raw.replace(/,/g, '');
    return parseFloat(cleaned);
  } catch (error) {
    console.error('Failed to parse balance:', error);
    return 0;
  }
}
