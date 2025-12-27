import * as fs from 'fs/promises';
import * as path from 'path';
import { GameData, GameResult, MarkovPrediction } from '../types';

export class DataStore {
  private dataPath: string;
  private data: GameData | null = null;
  private lastSaveTime: number = 0;
  private saveDebounceMs: number = 500;

  constructor(dataPath: string) {
    this.dataPath = dataPath;
  }

  async initialize(): Promise<void> {
    try {
      // Ensure data directory exists
      const dir = path.dirname(this.dataPath);
      await fs.mkdir(dir, { recursive: true });

      // Try to load existing data
      try {
        const content = await fs.readFile(this.dataPath, 'utf-8');
        this.data = JSON.parse(content);
        console.log(`✅ Loaded existing data: ${this.data!.results.length} results`);
      } catch (error) {
        // File doesn't exist, create new data structure
        this.data = {
          results: [],
          balance: 0,
          withdrawAmount: 0,
          lastUpdate: new Date().toISOString(),
          metadata: {
            totalGames: 0,
            startedAt: new Date().toISOString(),
          },
        };
        await this.save();
        console.log('✅ Created new data file');
      }
    } catch (error) {
      console.error('❌ Failed to initialize data store:', error);
      throw error;
    }
  }

  async addResult(number: number, markov?: MarkovPrediction): Promise<GameResult> {
    if (!this.data) {
      throw new Error('Data store not initialized');
    }

    const result: GameResult = {
      id: `result_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      number,
      timestamp: new Date().toISOString(),
      m2Prediction: markov?.m2 ?? undefined,
      m3Prediction: markov?.m3 ?? undefined,
    };

    this.data.results.push(result);
    this.data.metadata.totalGames = this.data.results.length;
    this.data.metadata.lastResultAt = result.timestamp;
    this.data.lastUpdate = new Date().toISOString();

    await this.saveDebounced();

    return result;
  }

  async updateBalance(balance: number, withdrawAmount: number = 0): Promise<void> {
    if (!this.data) {
      throw new Error('Data store not initialized');
    }

    this.data.balance = balance;
    this.data.withdrawAmount = withdrawAmount;
    this.data.lastUpdate = new Date().toISOString();

    await this.saveDebounced();
  }

  async updateResult(resultId: string, updates: Partial<GameResult>): Promise<void> {
    if (!this.data) {
      throw new Error('Data store not initialized');
    }

    const result = this.data.results.find((r) => r.id === resultId);
    if (result) {
      Object.assign(result, updates);
      this.data.lastUpdate = new Date().toISOString();
      await this.saveDebounced();
    }
  }

  getResults(limit?: number): GameResult[] {
    if (!this.data) {
      return [];
    }

    if (limit) {
      return this.data.results.slice(-limit);
    }

    return [...this.data.results];
  }

  getLastResult(): GameResult | null {
    if (!this.data || this.data.results.length === 0) {
      return null;
    }

    return this.data.results[this.data.results.length - 1];
  }

  getData(): GameData | null {
    return this.data ? { ...this.data } : null;
  }

  getBalance(): number {
    return this.data?.balance ?? 0;
  }

  getWithdrawAmount(): number {
    return this.data?.withdrawAmount ?? 0;
  }

  async clear(): Promise<void> {
    if (!this.data) {
      return;
    }

    this.data.results = [];
    this.data.metadata.totalGames = 0;
    this.data.lastUpdate = new Date().toISOString();

    await this.save();
  }

  async createSnapshot(): Promise<string> {
    if (!this.data) {
      throw new Error('Data store not initialized');
    }

    const timestamp = new Date().toISOString().replace(/:/g, '-').replace(/\./g, '-');
    const snapshotPath = this.dataPath.replace('.json', `_snapshot_${timestamp}.json`);

    await fs.writeFile(snapshotPath, JSON.stringify(this.data, null, 2), 'utf-8');

    console.log(`📸 Snapshot created: ${snapshotPath}`);

    return snapshotPath;
  }

  private async saveDebounced(): Promise<void> {
    const now = Date.now();
    if (now - this.lastSaveTime < this.saveDebounceMs) {
      // Debounce: wait before saving
      return;
    }

    await this.save();
  }

  private async save(): Promise<void> {
    if (!this.data) {
      return;
    }

    try {
      await fs.writeFile(this.dataPath, JSON.stringify(this.data, null, 2), 'utf-8');
      this.lastSaveTime = Date.now();
    } catch (error) {
      console.error('❌ Failed to save data:', error);
    }
  }
}

// Singleton instance
let dataStoreInstance: DataStore | null = null;

export function getDataStore(dataPath?: string): DataStore {
  if (!dataStoreInstance) {
    if (!dataPath) {
      throw new Error('Data path required for first initialization');
    }
    dataStoreInstance = new DataStore(dataPath);
  }
  return dataStoreInstance;
}
