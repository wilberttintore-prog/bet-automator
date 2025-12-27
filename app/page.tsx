'use client';

import { useState, useEffect } from 'react';

interface GameResult {
  id: string;
  number: number;
  timestamp: string;
  m2Prediction?: number;
  m3Prediction?: number;
}

interface GameData {
  results: GameResult[];
  balance: number;
  withdrawAmount: number;
  lastUpdate: string;
}

export default function Dashboard() {
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [botRunning, setBotRunning] = useState(false);

  useEffect(() => {
    // Fetch data every 3 seconds
    const fetchData = async () => {
      try {
        const response = await fetch('/api/data');
        if (response.ok) {
          const data = await response.json();
          setGameData(data);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const recentResults = gameData?.results.slice(-20).reverse() || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Bet Automator Dashboard
            </h1>
            <p className="text-gray-400 mt-1">Andar Bahar - Caliente.mx</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-gray-400 text-sm mb-2">Balance</h3>
            <p className="text-2xl font-bold">${gameData?.balance.toFixed(2) || '0.00'}</p>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-gray-400 text-sm mb-2">Total Results</h3>
            <p className="text-2xl font-bold">{gameData?.results.length || 0}</p>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-gray-400 text-sm mb-2">Withdraw Amount</h3>
            <p className="text-2xl font-bold">${gameData?.withdrawAmount || 0}</p>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-xl font-semibold mb-4">Recent Results</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Time</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Number</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">M2 Prediction</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">M3 Prediction</th>
                </tr>
              </thead>
              <tbody>
                {recentResults.map((result) => (
                  <tr key={result.id} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                    <td className="py-3 px-4 text-gray-300">
                      {new Date(result.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 font-bold">
                        {result.number}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-300">{result.m2Prediction ?? '-'}</td>
                    <td className="py-3 px-4 text-gray-300">{result.m3Prediction ?? '-'}</td>
                  </tr>
                ))}
                {recentResults.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      No results yet. Start the bot to begin capturing data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
