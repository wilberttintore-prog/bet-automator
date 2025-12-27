// Main data types for the bet automation system

export interface GameResult {
  id: string;
  number: number;
  timestamp: string;
  m2Prediction?: number;
  m3Prediction?: number;
  signal?: string | number;
  jValue?: number;
}

export interface GameData {
  results: GameResult[];
  balance: number;
  withdrawAmount: number;
  lastUpdate: string;
  metadata: {
    totalGames: number;
    startedAt: string;
    lastResultAt?: string;
  };
}

export interface BotStatus {
  running: boolean;
  connected: boolean;
  lastResult?: number;
  lastResultTime?: string;
  balance: number;
  errors: BotError[];
  stats: BotStats;
}

export interface BotStats {
  totalResults: number;
  keepAliveCount: number;
  predictionBets: number;
  withdrawals: number;
  uptime: number;
}

export interface BotError {
  timestamp: string;
  type: string;
  message: string;
  fatal: boolean;
}

export interface BotConfig {
  // Login
  email: string;
  password: string;
  loginUrl: string;

  // Browser
  slowMoMs: number;
  chromeUserDataDir: string;

  // Timeouts
  clickTimeoutMs: number;
  pageReadyWaitMs: number;

  // Selectors
  selectors: {
    loginUserLabel: string;
    loginPassLabel: string;
    loginSubmit: string;
    loginDoneRegex: string;
    lobbyButton: string;
    lobbyBaccarat: string;
    lobbyTable: string;
    resultLow: string;
    resultsToggle: string;
    resultList: string;
    iframeSelector: string;
  };

  // Data storage
  jsonDataPath: string;
  jsonStartRow: number;

  // Keep-alive
  keepAlive: {
    enabled: boolean;
    minutes: number;
    humanDelayMs: number;
    maxRetries: number;
    sectorPrimary: string;
  };

  // Prediction
  prediction: {
    enabled: boolean;
    signalCol: string;
    lookAheadRows: number;
    debounceMs: number;
    chipDefault: number;
    zone36_40Clicks: number;
    zone41_49Clicks: number;
  };

  // Withdrawal
  withdrawal: {
    enabled: boolean;
    saldoMinimo: number;
    saldoMaximo: number;
    minPesos: number;
    saldoMinAlerta: number;
    saldoMinCritico: number;
    clickEnabled: boolean;
  };

  // Markov
  markov: {
    enabled: boolean;
    historyMax: number;
    lookback: number;
  };

  // Auto-run
  autoRun: {
    enabled: boolean;
    timezone: string;
    jUmbral: number;
    windows: string[];
  };

  // Telegram
  telegram: {
    token: string;
    chatId: string;
  };

  // Watchdog
  watchdog: {
    enabled: boolean;
    noResultSeconds: number;
  };
}

export interface MarkovModel {
  order: number; // 2 for M2, 3 for M3
  transitions: Map<string, Map<number, number>>;
}

export interface MarkovPrediction {
  m2: number | null;
  m3: number | null;
  m2Confidence?: number;
  m3Confidence?: number;
}

export interface WithdrawalCalculation {
  saldo: number;
  monto: number;
  shouldWithdraw: boolean;
  reason?: string;
}

export interface TelegramAlert {
  message: string;
  priority: 'info' | 'warning' | 'critical';
  timestamp: string;
}

export type BotCommand =
  | 'start'
  | 'stop'
  | 'pause'
  | 'resume'
  | 'reset';

export interface BotEvent {
  type: 'result' | 'bet' | 'withdrawal' | 'error' | 'status';
  data: any;
  timestamp: string;
}
