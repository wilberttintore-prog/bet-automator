import { NextRequest, NextResponse } from 'next/server';

// This will be connected to the bot instance in a production setup
// For now, returning mock status
export async function GET(request: NextRequest) {
  try {
    const status = {
      running: false,
      connected: false,
      balance: 0,
      errors: [],
      stats: {
        totalResults: 0,
        keepAliveCount: 0,
        predictionBets: 0,
        withdrawals: 0,
        uptime: 0,
      },
    };

    return NextResponse.json(status);
  } catch (error) {
    console.error('Failed to get bot status:', error);
    return NextResponse.json(
      { error: 'Failed to get bot status' },
      { status: 500 }
    );
  }
}
