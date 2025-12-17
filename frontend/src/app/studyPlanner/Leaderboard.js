import React, { useState, useEffect } from 'react';
import { TrophyIcon, ChartBarIcon } from '@heroicons/react/24/solid';
import { getApiUrl } from '../../lib/config';

export default function Leaderboard() {
    const [leaderboardData, setLeaderboardData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) return;

                const response = await fetch(`${getApiUrl()}/api/leaderboard`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setLeaderboardData(data);
                }
            } catch (error) {
                console.error("Failed to fetch leaderboard", error);
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboard();
    }, []);

    if (loading) {
        return (
            <div className="bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-gray-900 dark:text-white shadow-sm h-full flex items-center justify-center min-h-[300px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-gray-900 dark:text-white shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">Leaderboard</h3>
                <div className="flex gap-4 text-sm font-medium">
                    <span className="text-green-600 dark:text-green-400 cursor-pointer border-b-2 border-green-600 dark:border-green-400 pb-1">Score</span>
                    <span className="text-gray-400 dark:text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors">Time</span>
                </div>
            </div>

            <div className="space-y-3">
                {leaderboardData.map((user, idx) => (
                    <div key={user.id} className={`flex items-center justify-between p-3 rounded-xl ${user.name === 'You' ? 'bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800' : 'hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border border-transparent'}`}>
                        <div className="flex items-center gap-4">
                            <div className="w-8 flex justify-center font-black text-yellow-500 text-lg">
                                {user.rank === 1 ? <TrophyIcon className="w-6 h-6 text-yellow-500" /> :
                                    user.rank === 2 ? <span className="text-gray-400 dark:text-gray-500">#2</span> :
                                        user.rank === 3 ? <span className="text-orange-400">#3</span> :
                                            <span className="text-gray-400 dark:text-gray-500 text-sm">#{user.rank}</span>}
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-2xl border border-gray-200 dark:border-gray-600 shadow-sm">
                                    {user.avatar}
                                </div>
                                <span className={`font-bold ${user.name === 'You' ? 'text-green-700 dark:text-green-300' : 'text-gray-700 dark:text-gray-200'}`}>
                                    {user.name}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 font-mono text-sm">
                            <ChartBarIcon className="w-4 h-4 text-green-500" />
                            <span className="font-bold text-gray-900 dark:text-white">{user.score}</span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">pts</span>
                        </div>
                    </div>
                ))}

                {leaderboardData.length === 0 && (
                    <div className="text-center text-gray-400 dark:text-gray-500 py-8 text-sm">
                        No active users yet. Start a test to top the leaderboard!
                    </div>
                )}
            </div>
        </div>
    );
}
