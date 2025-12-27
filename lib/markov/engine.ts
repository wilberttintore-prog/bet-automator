import { MarkovModel, MarkovPrediction } from '../types';

/**
 * Markov Chain Engine for predicting next game results
 * Implements M2 (2nd order) and M3 (3rd order) Markov models
 */
export class MarkovEngine {
  private m2Model: MarkovModel;
  private m3Model: MarkovModel;
  private history: number[] = [];
  private maxHistory: number;

  constructor(maxHistory: number = 20) {
    this.maxHistory = maxHistory;
    this.m2Model = { order: 2, transitions: new Map() };
    this.m3Model = { order: 3, transitions: new Map() };
  }

  /**
   * Add a new result to the history and update models
   */
  addResult(number: number): void {
    if (number < 1 || number > 50) {
      throw new Error(`Invalid number: ${number}. Must be between 1 and 50`);
    }

    this.history.push(number);

    // Keep only maxHistory recent results
    if (this.history.length > this.maxHistory) {
      this.history = this.history.slice(-this.maxHistory);
    }

    // Update transition models
    this.updateModels();
  }

  /**
   * Get prediction using both M2 and M3 models
   */
  predict(): MarkovPrediction {
    const m2 = this.predictM2();
    const m3 = this.predictM3();

    return {
      m2: m2.prediction,
      m3: m3.prediction,
      m2Confidence: m2.confidence,
      m3Confidence: m3.confidence,
    };
  }

  /**
   * M2 (2nd order) prediction: uses last 2 numbers
   */
  private predictM2(): { prediction: number | null; confidence: number } {
    if (this.history.length < 2) {
      return { prediction: null, confidence: 0 };
    }

    const last2 = this.history.slice(-2);
    const key = last2.join(',');
    const transitions = this.m2Model.transitions.get(key);

    if (!transitions || transitions.size === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Find the most frequent next number
    let maxCount = 0;
    let prediction: number | null = null;
    let totalCount = 0;

    transitions.forEach((count, number) => {
      totalCount += count;
      if (count > maxCount) {
        maxCount = count;
        prediction = number;
      }
    });

    const confidence = totalCount > 0 ? maxCount / totalCount : 0;

    return { prediction, confidence };
  }

  /**
   * M3 (3rd order) prediction: uses last 3 numbers
   */
  private predictM3(): { prediction: number | null; confidence: number } {
    if (this.history.length < 3) {
      return { prediction: null, confidence: 0 };
    }

    const last3 = this.history.slice(-3);
    const key = last3.join(',');
    const transitions = this.m3Model.transitions.get(key);

    if (!transitions || transitions.size === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Find the most frequent next number
    let maxCount = 0;
    let prediction: number | null = null;
    let totalCount = 0;

    transitions.forEach((count, number) => {
      totalCount += count;
      if (count > maxCount) {
        maxCount = count;
        prediction = number;
      }
    });

    const confidence = totalCount > 0 ? maxCount / totalCount : 0;

    return { prediction, confidence };
  }

  /**
   * Update transition models with current history
   */
  private updateModels(): void {
    this.m2Model.transitions.clear();
    this.m3Model.transitions.clear();

    // Build M2 model (2nd order)
    for (let i = 0; i < this.history.length - 2; i++) {
      const state = [this.history[i], this.history[i + 1]];
      const next = this.history[i + 2];
      const key = state.join(',');

      if (!this.m2Model.transitions.has(key)) {
        this.m2Model.transitions.set(key, new Map());
      }

      const transitions = this.m2Model.transitions.get(key)!;
      transitions.set(next, (transitions.get(next) || 0) + 1);
    }

    // Build M3 model (3rd order)
    for (let i = 0; i < this.history.length - 3; i++) {
      const state = [this.history[i], this.history[i + 1], this.history[i + 2]];
      const next = this.history[i + 3];
      const key = state.join(',');

      if (!this.m3Model.transitions.has(key)) {
        this.m3Model.transitions.set(key, new Map());
      }

      const transitions = this.m3Model.transitions.get(key)!;
      transitions.set(next, (transitions.get(next) || 0) + 1);
    }
  }

  /**
   * Load history from an array of results
   */
  loadHistory(results: number[]): void {
    this.history = results.slice(-this.maxHistory);
    this.updateModels();
  }

  /**
   * Get current history
   */
  getHistory(): number[] {
    return [...this.history];
  }

  /**
   * Get transition statistics for debugging
   */
  getStats(): {
    m2States: number;
    m3States: number;
    historyLength: number;
  } {
    return {
      m2States: this.m2Model.transitions.size,
      m3States: this.m3Model.transitions.size,
      historyLength: this.history.length,
    };
  }

  /**
   * Export model data to JSON
   */
  exportToJSON(): string {
    const m2Data: Record<string, Record<number, number>> = {};
    this.m2Model.transitions.forEach((transitions, key) => {
      const transData: Record<number, number> = {};
      transitions.forEach((count, number) => {
        transData[number] = count;
      });
      m2Data[key] = transData;
    });

    const m3Data: Record<string, Record<number, number>> = {};
    this.m3Model.transitions.forEach((transitions, key) => {
      const transData: Record<number, number> = {};
      transitions.forEach((count, number) => {
        transData[number] = count;
      });
      m3Data[key] = transData;
    });

    return JSON.stringify({
      history: this.history,
      m2Model: m2Data,
      m3Model: m3Data,
      maxHistory: this.maxHistory,
    }, null, 2);
  }

  /**
   * Import model data from JSON
   */
  importFromJSON(jsonData: string): void {
    const data = JSON.parse(jsonData);

    this.history = data.history || [];
    this.maxHistory = data.maxHistory || 20;

    // Restore M2 model
    this.m2Model.transitions.clear();
    if (data.m2Model) {
      Object.entries(data.m2Model).forEach(([key, transitions]) => {
        const transMap = new Map<number, number>();
        Object.entries(transitions as Record<number, number>).forEach(([num, count]) => {
          transMap.set(Number(num), count);
        });
        this.m2Model.transitions.set(key, transMap);
      });
    }

    // Restore M3 model
    this.m3Model.transitions.clear();
    if (data.m3Model) {
      Object.entries(data.m3Model).forEach(([key, transitions]) => {
        const transMap = new Map<number, number>();
        Object.entries(transitions as Record<number, number>).forEach(([num, count]) => {
          transMap.set(Number(num), count);
        });
        this.m3Model.transitions.set(key, transMap);
      });
    }
  }

  /**
   * Reset the engine
   */
  reset(): void {
    this.history = [];
    this.m2Model.transitions.clear();
    this.m3Model.transitions.clear();
  }
}

// Singleton instance
let markovEngineInstance: MarkovEngine | null = null;

export function getMarkovEngine(maxHistory?: number): MarkovEngine {
  if (!markovEngineInstance) {
    markovEngineInstance = new MarkovEngine(maxHistory || 20);
  }
  return markovEngineInstance;
}
