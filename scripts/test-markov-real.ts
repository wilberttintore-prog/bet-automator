#!/usr/bin/env tsx
/**
 * Test Advanced Markov Engine with real sequences from the CSV
 */
import { AdvancedMarkovEngine } from '../lib/markov/advanced-engine';

async function main() {
  console.log('🧪 Testing Advanced Markov Engine with REAL sequences\n');

  const engine = new AdvancedMarkovEngine(50);

  // Load configuration
  console.log('📖 Loading configuration from Excel exports...');
  await engine.loadConfig();

  const stats = engine.getStats();
  console.log(`✅ Loaded ${stats.m2Sequences} M2 sequences, ${stats.m3Sequences} M3 sequences\n`);

  // Test Case 1: Sequence from CSV - 10-8 → 3
  console.log('Test 1: Sequence 10-8 (from CSV)');
  console.log('  Expected M2 result: 3 (but might be filtered out)');
  engine.reset();
  engine.addResult(10);
  engine.addResult(8);

  let pred = engine.predict();
  console.log(`  Prediction: M2=${pred.m2 || 'None'} (conf: ${((pred.m2Confidence ?? 0) * 100).toFixed(1)}%)`);

  // Test Case 2: Sequence 10-8-3 → 2
  console.log('\nTest 2: Sequence 10-8-3 (from CSV)');
  console.log('  Expected M3 result: 2 (but might be filtered out)');
  engine.reset();
  engine.addResult(10);
  engine.addResult(8);
  engine.addResult(3);

  pred = engine.predict();
  console.log(`  Prediction: M3=${pred.m3 || 'None'} (conf: ${((pred.m3Confidence ?? 0) * 100).toFixed(1)}%)`);

  // Test Case 3: Try a sequence that might pass filters
  // Let's look for sequences with high frequency and probability
  console.log('\nTest 3: Testing with longer history to build context');
  engine.reset();

  // Build up history with sequences from CSV
  const history = [10, 8, 3, 2, 39, 11, 14, 19, 24, 8, 7, 7, 8, 26, 36, 7, 12, 3, 26, 8, 25];
  console.log(`Loading history: ${history.join(', ')}`);

  for (const num of history) {
    engine.addResult(num);
  }

  pred = engine.predict();
  const lastSeq = history.slice(-3);
  console.log(`\nLast sequence: ${lastSeq.join('-')}`);
  console.log(`  M2 prediction (${history.slice(-2).join('-')}): ${pred.m2 || 'None'} (conf: ${((pred.m2Confidence ?? 0) * 100).toFixed(1)}%)`);
  console.log(`  M3 prediction (${history.slice(-3).join('-')}): ${pred.m3 || 'None'} (conf: ${((pred.m3Confidence ?? 0) * 100).toFixed(1)}%)`);

  // Check why predictions might be filtered
  console.log('\n\n📊 Filter Analysis:');
  console.log('M2 filters:');
  console.log(`  - Minimum frequency: ${stats.m2Config.freqThreshold}`);
  console.log(`  - Minimum probability: ${stats.m2Config.pCondThreshold}`);
  console.log(`  - Excluded ranges: ${stats.m2Config.range1Min}-${stats.m2Config.range1Max}, ${stats.m2Config.range2Min}-${stats.m2Config.range2Max}`);
  console.log('M3 filters:');
  console.log(`  - Minimum frequency: ${stats.m3Config.freqThreshold}`);
  console.log(`  - Minimum probability: ${stats.m3Config.pCondThreshold}`);
  console.log(`  - Excluded ranges: ${stats.m3Config.range1Min}-${stats.m3Config.range1Max}, ${stats.m3Config.range2Min}-${stats.m3Config.range2Max}`);

  console.log('\n💡 Note: Many sequences in the CSV may have:');
  console.log('   - Frequency = 1 (less than M2 threshold of 3)');
  console.log('   - Results in excluded ranges (1-20, 50-69)');
  console.log('   This is why predictions may not be found.');

  console.log('\n✅ Test completed!');
}

main().catch(console.error);
