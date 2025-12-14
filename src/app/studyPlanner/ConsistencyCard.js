import React from 'react';
import { FireIcon, CalendarDaysIcon, CheckCircleIcon } from '@heroicons/react/24/solid';

export default function ConsistencyCard({ streak = 0, activeDays = 0, dailyGoal = { current: 0, target: 1 } }) {
    return (
        <div className="bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-gray-900 dark:text-white shadow-sm hover:shadow-md transition-shadow h-full">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">Learning Consistency</h3>
                <button className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-1">
                    Set goals
                </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                    <div className="text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Current Streak</div>
                    <div className="flex items-center gap-2">
                        <FireIcon className="w-6 h-6 text-orange-500" />
                        <span className="text-3xl font-black text-gray-900 dark:text-white">{streak}</span>
                    </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                    <div className="text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Active Days</div>
                    <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="w-6 h-6 text-emerald-500" />
                        <span className="text-3xl font-black text-gray-900 dark:text-white">{activeDays}</span>
                    </div>
                </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center text-sm mb-3">
                    <span className="font-bold text-gray-900 dark:text-white">Activity Today</span>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        <span className={dailyGoal.current >= dailyGoal.target ? "text-emerald-600 dark:text-emerald-400 font-bold" : ""}>
                            {dailyGoal.current} / {dailyGoal.target} questions
                        </span>
                    </div>
                </div>

                {/* Simple Progress List */}
                <div className="space-y-2">
                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${dailyGoal.current >= 1 ? 'bg-emerald-500 border-none' : 'border-gray-300 dark:border-gray-600'}`}>
                            {dailyGoal.current >= 1 && <CheckCircleIcon className="w-3 h-3 text-white" />}
                        </div>
                        <span className={dailyGoal.current >= 1 ? "text-gray-900 dark:text-white font-medium" : ""}>Complete 1 question</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400 opacity-60">
                        <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center">
                        </div>
                        <span>0 flashcards</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
