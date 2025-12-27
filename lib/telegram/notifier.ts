import { TelegramAlert } from '../types';

export class TelegramNotifier {
  private token: string;
  private chatId: string;
  private enabled: boolean;
  private lastAlertTime: Map<string, number> = new Map();
  private rateLimitMs: number = 60000; // 1 minute between similar alerts

  constructor(token: string, chatId: string) {
    this.token = token;
    this.chatId = chatId;
    this.enabled = Boolean(token && chatId);

    if (!this.enabled) {
      console.log('⚠️  Telegram notifications disabled (missing token or chatId)');
    }
  }

  async sendAlert(alert: TelegramAlert): Promise<boolean> {
    if (!this.enabled) {
      console.log(`[Telegram disabled] ${alert.priority.toUpperCase()}: ${alert.message}`);
      return false;
    }

    // Rate limiting: prevent spamming same alerts
    const alertKey = `${alert.priority}_${alert.message.substring(0, 50)}`;
    const lastTime = this.lastAlertTime.get(alertKey);
    const now = Date.now();

    if (lastTime && now - lastTime < this.rateLimitMs) {
      console.log(`🔇 Rate limited: ${alertKey}`);
      return false;
    }

    try {
      const emoji = this.getEmojiForPriority(alert.priority);
      const formattedMessage = `${emoji} ${alert.message}\n\n⏰ ${new Date(alert.timestamp).toLocaleString()}`;

      const url = `https://api.telegram.org/bot${this.token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: this.chatId,
          text: formattedMessage,
          parse_mode: 'HTML',
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Telegram API error:', error);
        return false;
      }

      this.lastAlertTime.set(alertKey, now);
      console.log(`✅ Telegram alert sent: ${alert.priority}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send Telegram alert:', error);
      return false;
    }
  }

  async sendMessage(message: string, priority: TelegramAlert['priority'] = 'info'): Promise<boolean> {
    return this.sendAlert({
      message,
      priority,
      timestamp: new Date().toISOString(),
    });
  }

  async sendStartupMessage(): Promise<boolean> {
    return this.sendMessage('🔔 Bot Maestro iniciado correctamente', 'info');
  }

  async sendLowBalanceAlert(balance: number, critical: boolean = false): Promise<boolean> {
    const priority = critical ? 'critical' : 'warning';
    const emoji = critical ? '🚨' : '⚠️';
    const level = critical ? 'CRÍTICO' : 'BAJO';

    const message = `${emoji} Saldo ${level} ${critical ? '🙀' : '🟡'}
• Origen: Bot Maestro
• Saldo actual: $${balance.toFixed(2)}`;

    return this.sendMessage(message, priority);
  }

  async sendWithdrawalAlert(amount: number, newBalance: number): Promise<boolean> {
    const message = `💸 Retiro ejecutado
• Origen: Bot Maestro
• Monto retirado: $${amount.toFixed(2)}
• Nuevo saldo: $${newBalance.toFixed(2)}`;

    return this.sendMessage(message, 'info');
  }

  async sendErrorAlert(error: string, fatal: boolean = false): Promise<boolean> {
    const priority = fatal ? 'critical' : 'warning';
    const message = `${fatal ? '🚨' : '⚠️'} Error ${fatal ? 'FATAL' : ''}
• Origen: Bot Maestro
• Detalle: ${error}`;

    return this.sendMessage(message, priority);
  }

  async sendWatchdogAlert(secondsWithoutResult: number): Promise<boolean> {
    const message = `⏱️ Watchdog: Sin resultados
• Origen: Bot Maestro
• Tiempo sin resultados: ${secondsWithoutResult}s
• Reiniciando...`;

    return this.sendMessage(message, 'warning');
  }

  async sendPredictionBetAlert(zone: string, chipAmount: number): Promise<boolean> {
    const message = `🎲 Apuesta por predicción
• Origen: Bot Maestro
• Zona: ${zone}
• Monto: $${chipAmount}`;

    return this.sendMessage(message, 'info');
  }

  private getEmojiForPriority(priority: TelegramAlert['priority']): string {
    switch (priority) {
      case 'critical':
        return '🚨';
      case 'warning':
        return '⚠️';
      case 'info':
      default:
        return 'ℹ️';
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  // For testing
  async testConnection(): Promise<boolean> {
    return this.sendMessage('🔔 Test de conexión Telegram desde Bot Maestro', 'info');
  }
}

// Singleton instance
let telegramNotifierInstance: TelegramNotifier | null = null;

export function getTelegramNotifier(token?: string, chatId?: string): TelegramNotifier {
  if (!telegramNotifierInstance) {
    if (!token || !chatId) {
      throw new Error('Token and chatId required for first initialization');
    }
    telegramNotifierInstance = new TelegramNotifier(token, chatId);
  }
  return telegramNotifierInstance;
}
