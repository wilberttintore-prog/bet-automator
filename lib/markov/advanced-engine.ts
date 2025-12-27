import * as fs from 'fs';
import * as path from 'path';
import { MarkovPrediction } from '../types';

/**
 * Configuration for Markov predictions (from VISTA sheets)
 */
export interface MarkovConfig {
  totalSequences: number;
  filteredCount: number;
  freqThreshold: number;
  nSeqThreshold: number;
  pCondThreshold: number;
  range1Min: number;
  range1Max: number;
  range2Min: number;
  range2Max: number;
  useModFilter: boolean;
}

/**
 * Transition data from MARKOV ORDEN sheets
 */
export interface TransitionData {
  sequence: string;  // e.g., "10-8" or "10-8-3"
  resultado: number;
  frecuencia: number;
  probabilidad: number;
}

/**
 * Vista filtered data
 */
export interface VistaData {
  secuencia: string;
  resultado: string;  // e.g., "≥ 36", "≥ 41"
  frecuenciaAcumulada: number;
  nSeq: number;
  pCond: number;
  grupo: string;  // e.g., "36-40", "41+"
}

/**
 * Advanced Markov Engine that matches Python markov_engine.py behavior
 * Uses configuration from VISTA M2/M3 and model data from MARKOV ORDEN 2/3
 */
export class AdvancedMarkovEngine {
  private m2Config: MarkovConfig;
  private m3Config: MarkovConfig;
  private m2Transitions: Map<string, TransitionData[]> = new Map();
  private m3Transitions: Map<string, TransitionData[]> = new Map();
  private m2Vista: VistaData[] = [];
  private m3Vista: VistaData[] = [];
  private history: number[] = [];
  private maxHistory: number;

  constructor(maxHistory: number = 20) {
    this.maxHistory = maxHistory;

    // Default configs (will be overridden by loadConfig)
    this.m2Config = this.getDefaultConfig(3, 2, 0.05);
    this.m3Config = this.getDefaultConfig(1, 2, 0.1);
  }

  private getDefaultConfig(
    freqThreshold: number,
    nSeqThreshold: number,
    pCondThreshold: number
  ): MarkovConfig {
    return {
      totalSequences: 0,
      filteredCount: 0,
      freqThreshold,
      nSeqThreshold,
      pCondThreshold,
      range1Min: 1,
      range1Max: 20,
      range2Min: 50,
      range2Max: 69,
      useModFilter: false,
    };
  }

  /**
   * Load configuration from exported JSON files
   */
  async loadConfig(configDir: string = 'data/markov-config'): Promise<void> {
    const baseDir = path.join(process.cwd(), configDir);

    try {
      // Load M2 config
      const m2ConfigPath = path.join(baseDir, 'vista_m2_config.json');
      if (fs.existsSync(m2ConfigPath)) {
        const m2ConfigData = JSON.parse(fs.readFileSync(m2ConfigPath, 'utf-8'));
        this.m2Config = {
          totalSequences: m2ConfigData.total_sequences,
          filteredCount: m2ConfigData.filtered_count,
          freqThreshold: m2ConfigData.freq_threshold,
          nSeqThreshold: m2ConfigData.n_seq_threshold,
          pCondThreshold: m2ConfigData.p_cond_threshold,
          range1Min: parseInt(m2ConfigData.range1_min),
          range1Max: parseInt(m2ConfigData.range1_max),
          range2Min: parseInt(m2ConfigData.range2_min),
          range2Max: parseInt(m2ConfigData.range2_max),
          useModFilter: m2ConfigData.use_mod_filter !== '0',
        };
        console.log('✅ Loaded M2 config:', this.m2Config);
      }

      // Load M3 config
      const m3ConfigPath = path.join(baseDir, 'vista_m3_config.json');
      if (fs.existsSync(m3ConfigPath)) {
        const m3ConfigData = JSON.parse(fs.readFileSync(m3ConfigPath, 'utf-8'));
        this.m3Config = {
          totalSequences: m3ConfigData.total_sequences,
          filteredCount: m3ConfigData.filtered_count,
          freqThreshold: m3ConfigData.freq_threshold,
          nSeqThreshold: m3ConfigData.n_seq_threshold,
          pCondThreshold: m3ConfigData.p_cond_threshold,
          range1Min: parseInt(m3ConfigData.range1_min),
          range1Max: parseInt(m3ConfigData.range1_max),
          range2Min: parseInt(m3ConfigData.range2_min),
          range2Max: parseInt(m3ConfigData.range2_max),
          useModFilter: m3ConfigData.use_mod_filter !== '0',
        };
        console.log('✅ Loaded M3 config:', this.m3Config);
      }

      // Load M2 transitions from CSV
      await this.loadTransitionsFromCSV(
        path.join(baseDir, 'markov_order_2.csv'),
        this.m2Transitions
      );

      // Load M3 transitions from CSV
      await this.loadTransitionsFromCSV(
        path.join(baseDir, 'markov_order_3.csv'),
        this.m3Transitions
      );

      // Load Vista data (optional, for advanced filtering)
      await this.loadVistaFromCSV(
        path.join(baseDir, 'vista_m2.csv'),
        this.m2Vista
      );

      await this.loadVistaFromCSV(
        path.join(baseDir, 'vista_m3.csv'),
        this.m3Vista
      );

      console.log(`✅ Loaded ${this.m2Transitions.size} M2 sequences, ${this.m3Transitions.size} M3 sequences`);
    } catch (error) {
      console.error('⚠️  Failed to load Markov config:', error);
    }
  }

  private async loadTransitionsFromCSV(
    filePath: string,
    targetMap: Map<string, TransitionData[]>
  ): Promise<void> {
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  File not found: ${filePath}`);
      return;
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').slice(1); // Skip header

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split(',');
      if (parts.length < 4) continue;

      const sequence = parts[0].trim();
      const resultado = parseInt(parts[1]);
      const frecuencia = parseInt(parts[2]);
      const probabilidad = parseFloat(parts[3]);

      if (isNaN(resultado) || isNaN(frecuencia) || isNaN(probabilidad)) continue;

      const data: TransitionData = {
        sequence,
        resultado,
        frecuencia,
        probabilidad,
      };

      if (!targetMap.has(sequence)) {
        targetMap.set(sequence, []);
      }
      targetMap.get(sequence)!.push(data);
    }
  }

  private async loadVistaFromCSV(
    filePath: string,
    targetArray: VistaData[]
  ): Promise<void> {
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  File not found: ${filePath}`);
      return;
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').slice(1); // Skip header

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split(',');
      if (parts.length < 6) continue;

      const secuencia = parts[0]?.trim() || '';
      const resultado = parts[1]?.trim() || '';
      const frecuenciaAcumulada = parseInt(parts[2] || '0');
      const nSeq = parseInt(parts[3] || '0');
      const pCond = parseFloat(parts[4] || '0');
      const grupo = parts[5]?.trim() || '';

      if (!secuencia || !resultado) continue;

      targetArray.push({
        secuencia,
        resultado,
        frecuenciaAcumulada,
        nSeq,
        pCond,
        grupo,
      });
    }
  }

  /**
   * Add a new result to the history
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
  }

  /**
   * Get prediction using both M2 and M3 models with advanced filtering
   */
  predict(jValue?: number): MarkovPrediction {
    const m2 = this.predictM2(jValue);
    const m3 = this.predictM3(jValue);

    return {
      m2: m2.prediction,
      m3: m3.prediction,
      m2Confidence: m2.confidence,
      m3Confidence: m3.confidence,
    };
  }

  /**
   * M2 (2nd order) prediction with filtering
   */
  private predictM2(jValue?: number): { prediction: number | null; confidence: number } {
    if (this.history.length < 2) {
      return { prediction: null, confidence: 0 };
    }

    const last2 = this.history.slice(-2);
    const sequenceKey = last2.join('-');

    const transitions = this.m2Transitions.get(sequenceKey);
    if (!transitions || transitions.length === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Apply filters
    const filtered = this.applyFilters(transitions, this.m2Config, jValue);

    if (filtered.length === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Get highest probability prediction
    const best = filtered.reduce((max, curr) =>
      curr.probabilidad > max.probabilidad ? curr : max
    );

    return {
      prediction: best.resultado,
      confidence: best.probabilidad,
    };
  }

  /**
   * M3 (3rd order) prediction with filtering
   */
  private predictM3(jValue?: number): { prediction: number | null; confidence: number } {
    if (this.history.length < 3) {
      return { prediction: null, confidence: 0 };
    }

    const last3 = this.history.slice(-3);
    const sequenceKey = last3.join('-');

    const transitions = this.m3Transitions.get(sequenceKey);
    if (!transitions || transitions.length === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Apply filters
    const filtered = this.applyFilters(transitions, this.m3Config, jValue);

    if (filtered.length === 0) {
      return { prediction: null, confidence: 0 };
    }

    // Get highest probability prediction
    const best = filtered.reduce((max, curr) =>
      curr.probabilidad > max.probabilidad ? curr : max
    );

    return {
      prediction: best.resultado,
      confidence: best.probabilidad,
    };
  }

  /**
   * Apply filters based on VISTA configuration
   */
  private applyFilters(
    transitions: TransitionData[],
    config: MarkovConfig,
    jValue?: number
  ): TransitionData[] {
    return transitions.filter(t => {
      // Frequency threshold
      if (t.frecuencia < config.freqThreshold) {
        return false;
      }

      // Probability threshold
      if (t.probabilidad < config.pCondThreshold) {
        return false;
      }

      // Range filters (exclude ranges 1-20 and 50-69)
      if (
        (t.resultado >= config.range1Min && t.resultado <= config.range1Max) ||
        (t.resultado >= config.range2Min && t.resultado <= config.range2Max)
      ) {
        return false;
      }

      // J-value filter (if provided and MOD filter enabled)
      if (config.useModFilter && jValue !== undefined) {
        // Apply J-value filtering logic here if needed
        // This would match the Python markov_engine.py logic
      }

      return true;
    });
  }

  /**
   * Load history from an array of results
   */
  loadHistory(results: number[]): void {
    this.history = results.slice(-this.maxHistory);
  }

  /**
   * Get current history
   */
  getHistory(): number[] {
    return [...this.history];
  }

  /**
   * Get statistics
   */
  getStats(): {
    m2Sequences: number;
    m3Sequences: number;
    historyLength: number;
    m2Config: MarkovConfig;
    m3Config: MarkovConfig;
  } {
    return {
      m2Sequences: this.m2Transitions.size,
      m3Sequences: this.m3Transitions.size,
      historyLength: this.history.length,
      m2Config: this.m2Config,
      m3Config: this.m3Config,
    };
  }

  /**
   * Reset the engine
   */
  reset(): void {
    this.history = [];
  }
}

// Singleton instance
let advancedMarkovEngineInstance: AdvancedMarkovEngine | null = null;

export function getAdvancedMarkovEngine(maxHistory?: number): AdvancedMarkovEngine {
  if (!advancedMarkovEngineInstance) {
    advancedMarkovEngineInstance = new AdvancedMarkovEngine(maxHistory || 20);
  }
  return advancedMarkovEngineInstance;
}
