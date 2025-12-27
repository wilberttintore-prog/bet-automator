import { NextRequest, NextResponse } from 'next/server';
import * as fs from 'fs/promises';
import * as path from 'path';

export async function GET(request: NextRequest) {
  try {
    const dataPath = path.join(process.cwd(), 'data', 'game-data.json');

    // Check if file exists
    try {
      await fs.access(dataPath);
    } catch {
      // File doesn't exist, return empty data
      return NextResponse.json({
        results: [],
        balance: 0,
        withdrawAmount: 0,
        lastUpdate: new Date().toISOString(),
        metadata: {
          totalGames: 0,
          startedAt: new Date().toISOString(),
        },
      });
    }

    // Read and parse the file
    const content = await fs.readFile(dataPath, 'utf-8');
    const data = JSON.parse(content);

    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to read game data:', error);
    return NextResponse.json(
      { error: 'Failed to read game data' },
      { status: 500 }
    );
  }
}
