import { BotConfig } from '../types';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

function getEnv(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

function getEnvInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
}

function getEnvBool(key: string, defaultValue: boolean = false): boolean {
  const value = (process.env[key] || '').toLowerCase();
  return value === 'true' || value === 'on' || value === '1';
}

export function loadConfig(): BotConfig {
  return {
    // Login
    email: getEnv('CASINO_EMAIL'),
    password: getEnv('CASINO_PASSWORD'),
    loginUrl: getEnv('LOGIN_URL', 'https://www.caliente.mx/casino-envivo'),

    // Browser
    slowMoMs: getEnvInt('SLOW_MO_MS', 10),
    chromeUserDataDir: getEnv('CHROME_USER_DATA_DIR', './chrome_caliente_session'),

    // Timeouts
    clickTimeoutMs: getEnvInt('CLICK_TIMEOUT_MS', 12000),
    pageReadyWaitMs: getEnvInt('PAGE_READY_WAIT_MS', 600),

    // Selectors
    selectors: {
      loginUserLabel: getEnv('SEL_LOGIN_USER_LABEL', 'Usuario'),
      loginPassLabel: getEnv('SEL_LOGIN_PASS_LABEL', 'Contraseña'),
      loginSubmit: getEnv('SEL_LOGIN_SUBMIT', 'Acceder'),
      loginDoneRegex: getEnv('SEL_LOGIN_DONE_REGEX', 'Mi\\s*Cuenta|Saldo|Cajero|Bienvenido'),
      lobbyButton: getEnv('LOBBY_BUTTON_SELECTOR', '.sidebar__bottom-buttons > .sidebar-buttons > .sidebar-buttons__item > .sidebar-icon-svg > use'),
      lobbyBaccarat: getEnv('LOBBY_BACCARAT_SELECTOR', 'div:nth-child(4) > .game-category--uR_Ot > .game-category__icon--dt35L'),
      lobbyTable: getEnv('LOBBY_TABLE_SELECTOR', 'div:nth-child(23) > .table--VDlGr > .table__aspect-ratio-placeholder--wAYhB > .table__body--UIG5w > .table__body-clipped--y2kcT > .table__main-content--NSkLf > .table-logo--ZiS2f'),
      resultLow: getEnv('RESULT_LOW_SELECTOR', '.andarbahar-history-item__cards-label--qxqyg'),
      resultsToggle: getEnv('SELECTOR_RESULTS_TOGGLE', 'li:nth-child(4) .sidebar-icon-svg'),
      resultList: getEnv('SELECTOR_RESULT_LIST', '.andarbahar-history-item__cards-label--qxqyg'),
      iframeSelector: getEnv('IFRAME_SELECTOR', '#game-frame iframe'),
    },

    // Data storage
    jsonDataPath: getEnv('JSON_DATA_PATH', './data/game-data.json'),
    jsonStartRow: getEnvInt('JSON_START_ROW', 3),

    // Keep-alive
    keepAlive: {
      enabled: getEnvBool('KEEPALIVE_ENABLED', true),
      minutes: parseFloat(getEnv('KEEPALIVE_MINUTES', '4')),
      humanDelayMs: getEnvInt('KEEPALIVE_HUMAN_DELAY_MS', 200),
      maxRetries: getEnvInt('KEEPALIVE_MAX_RETRIES', 3),
      sectorPrimary: getEnv('KA_SECTOR_PRIMARY', '.andarbahar-bet-place--EaTbX.andarbahar-bet-place_card-bet-16-to-25--aoWQB > .andarbahar-bet-place__chip--f2EEx'),
    },

    // Prediction
    prediction: {
      enabled: getEnvBool('PRED_ENABLED', true),
      signalCol: getEnv('PRED_SIGNAL_COL', 'I'),
      lookAheadRows: getEnvInt('PRED_LOOKAHEAD_ROWS', 1),
      debounceMs: getEnvInt('PRED_DEBOUNCE_MS', 400),
      chipDefault: getEnvInt('PRED_CHIP_DEFAULT', 100),
      zone36_40Clicks: getEnvInt('PRED_ZONE_36_40_CLICKS', 1),
      zone41_49Clicks: getEnvInt('PRED_ZONE_41_49_CLICKS', 2),
    },

    // Withdrawal
    withdrawal: {
      enabled: getEnvBool('WITHDRAW_ENABLED', true),
      saldoMinimo: getEnvInt('WITHDRAW_SALDO_MINIMO', 15000),
      saldoMaximo: getEnvInt('WITHDRAW_SALDO_MAXIMO', 20000),
      minPesos: getEnvInt('WITHDRAW_MIN_PESOS', 100),
      saldoMinAlerta: getEnvInt('WITHDRAW_SALDO_MIN_ALERTA', 2000),
      saldoMinCritico: getEnvInt('WITHDRAW_SALDO_MIN_CRITICO', 1500),
      clickEnabled: getEnvBool('WITHDRAW_CLICK_ENABLED', true),
    },

    // Markov
    markov: {
      enabled: getEnvBool('MARKOV_ENABLED', false),
      historyMax: getEnvInt('MARKOV_HISTORY_MAX', 20),
      lookback: getEnvInt('MARKOV_LOOKBACK', 5),
    },

    // Auto-run
    autoRun: {
      enabled: getEnvBool('AUTO_RUN', true),
      timezone: getEnv('RUN_TIMEZONE', 'America/Merida'),
      jUmbral: getEnvInt('AUTORUN_J_UMBRAL_Disparador', 40),
      windows: [
        getEnv('RUN_WINDOW_1'),
        getEnv('RUN_WINDOW_2'),
        getEnv('RUN_WINDOW_3'),
        getEnv('RUN_WINDOW_4'),
      ].filter(Boolean),
    },

    // Telegram
    telegram: {
      token: getEnv('TELEGRAM_TOKEN'),
      chatId: getEnv('TELEGRAM_CHAT_ID'),
    },

    // Watchdog
    watchdog: {
      enabled: getEnvBool('WATCHDOG_ENABLED', true),
      noResultSeconds: getEnvInt('WATCHDOG_NO_RESULT_SECONDS', 300),
    },
  };
}

export const config = loadConfig();
