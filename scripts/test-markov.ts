#!/usr/bin/env tsx
/**
 * Test script to verify Advanced Markov Engine works correctly
 */
import { AdvancedMarkovEngine } from '../lib/markov/advanced-engine';

async function main() {
  console.log('🧪 Testing Advanced Markov Engine\n');

  const engine = new AdvancedMarkovEngine(20);

  // Load configuration
  console.log('📖 Loading configuration from Excel exports...');
  await engine.loadConfig();

  const stats = engine.getStats();
  console.log('\n📊 Configuration loaded:');
  console.log(`  M2 sequences: ${stats.m2Sequences}`);
  console.log(`  M3 sequences: ${stats.m3Sequences}`);
  console.log(`\n  M2 Config:`);
  console.log(`    - Frequency threshold: ${stats.m2Config.freqThreshold}`);
  console.log(`    - N_seq threshold: ${stats.m2Config.nSeqThreshold}`);
  console.log(`    - Probability threshold: ${stats.m2Config.pCondThreshold}`);
  console.log(`    - Range 1: ${stats.m2Config.range1Min}-${stats.m2Config.range1Max} (excluded)`);
  console.log(`    - Range 2: ${stats.m2Config.range2Min}-${stats.m2Config.range2Max} (excluded)`);
  console.log(`\n  M3 Config:`);
  console.log(`    - Frequency threshold: ${stats.m3Config.freqThreshold}`);
  console.log(`    - N_seq threshold: ${stats.m3Config.nSeqThreshold}`);
  console.log(`    - Probability threshold: ${stats.m3Config.pCondThreshold}`);
  console.log(`    - Range 1: ${stats.m3Config.range1Min}-${stats.m3Config.range1Max} (excluded)`);
  console.log(`    - Range 2: ${stats.m3Config.range2Min}-${stats.m3Config.range2Max} (excluded)`);

  // Test with sample history matching Excel data
  console.log('\n\n🎲 Testing predictions with sample history...\n');

  // From EXCEL-ANALYSIS.md - MACHOTE JUEGO, Column G results
  const sampleHistory = [4, 12, 13, 12, 2, 11, 31, 11, 14, 1, 6, 8, 11, 2, 21, 4, 6, 41, 16, 20];

  console.log(`Loading ${sampleHistory.length} historical results:`);
  console.log(sampleHistory.join(', '));

  engine.loadHistory(sampleHistory);

  // Get predictions
  const prediction = engine.predict();

  console.log('\n🔮 Predictions:');
  console.log(`  M2 (last 2: ${sampleHistory.slice(-2).join('-')}): ${prediction.m2 || 'No prediction'} (confidence: ${((prediction.m2Confidence ?? 0) * 100).toFixed(1)}%)`);
  console.log(`  M3 (last 3: ${sampleHistory.slice(-3).join('-')}): ${prediction.m3 || 'No prediction'} (confidence: ${((prediction.m3Confidence ?? 0) * 100).toFixed(1)}%)`);

  // Test with more sequences
  console.log('\n\n🔄 Testing with additional results...\n');

  const newResults = [15, 23, 7, 42, 31];
  for (const result of newResults) {
    engine.addResult(result);
    const pred = engine.predict();
    const history = engine.getHistory();
    const lastN = history.slice(-3);

    console.log(`After ${result}: Last 3 = [${lastN.join(', ')}]`);
    console.log(`  → M2: ${pred.m2 || 'None'} (${((pred.m2Confidence ?? 0) * 100).toFixed(1)}%), M3: ${pred.m3 || 'None'} (${((pred.m3Confidence ?? 0) * 100).toFixed(1)}%)`);
  }

  console.log('\n✅ Test completed successfully!');
}

main().catch(console.error);
