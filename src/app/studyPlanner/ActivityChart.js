import React from 'react';

export default function ActivityChart({ data = [] }) {
    // Normalize data to ensure 7 days if empty
    const chartData = data.length > 0 ? data : [
        { day: 'Mon', val: 0 }, { day: 'Tue', val: 0 }, { day: 'Wed', val: 0 },
        { day: 'Thu', val: 0 }, { day: 'Fri', val: 0 }, { day: 'Sat', val: 0 }, { day: 'Sun', val: 0 }
    ];

    // Find max value for scaling
    const maxVal = Math.max(...chartData.map(d => d.val), 5); // Minimum scale of 5

    return (
        <div className="bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-gray-900 dark:text-white shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-8">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">Last Week</h3>
                <div className="flex gap-4 text-sm font-medium">
                    <span className="text-cyan-600 dark:text-cyan-400 cursor-pointer border-b border-cyan-600 dark:border-cyan-400 pb-0.5">Questions</span>
                    <span className="text-gray-400 dark:text-gray-500 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors">Flashcards</span>
                </div>
            </div>

            <div className="relative h-48 w-full mt-4">
                {/* Grid Lines */}
                <div className="absolute inset-0 flex flex-col justify-between text-xs text-gray-400 dark:text-gray-500 pointer-events-none">
                    <div className="border-b border-dashed border-gray-200 dark:border-gray-700 w-full h-0"></div>
                    <div className="border-b border-dashed border-gray-200 dark:border-gray-700 w-full h-0"></div>
                    <div className="border-b border-dashed border-gray-200 dark:border-gray-700 w-full h-0"></div>
                    <div className="border-b border-dashed border-gray-200 dark:border-gray-700 w-full h-0"></div>
                    <div className="border-t border-gray-300 dark:border-gray-600 w-full h-0"></div>
                </div>

                {/* Data Points */}
                <div className="absolute bottom-0 left-0 right-0 h-full flex items-end justify-between px-4 pb-[1px]">
                    {chartData.map((d, i) => {
                        const heightPct = (d.val / maxVal) * 80; // keep some headroom
                        return (
                            <div key={i} className="flex flex-col items-center gap-2 group w-full h-full justify-end relative z-10">
                                <div className="relative w-full flex items-end justify-center h-full">
                                    {/* Tooltip */}
                                    <div className="opacity-0 group-hover:opacity-100 absolute -top-10 transition-opacity bg-gray-800 dark:bg-black text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-20">
                                        {d.val} questions
                                    </div>

                                    {/* Bar/Point Line */}
                                    <div
                                        className="w-1 bg-gradient-to-t from-cyan-100 to-cyan-500 dark:from-cyan-900/50 dark:to-cyan-400 h-full rounded-t-sm transition-all duration-500 relative"
                                        style={{ height: `${heightPct}%` }}
                                    >
                                        <div className="absolute -top-1 -left-1 w-3 h-3 rounded-full bg-cyan-500 dark:bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)] border-2 border-white dark:border-gray-800"></div>
                                    </div>
                                </div>
                                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">{d.day}</span>
                            </div>
                        )
                    })}
                </div>

                {/* Connection Line SVG for visual flair (Bezier curve) */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-0" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.5" />
                        </linearGradient>
                    </defs>
                    <path
                        d={`M ${chartData.map((d, i) => {
                            // Similar approximation for path
                            return `${i === 0 ? 'M' : 'L'} ${50 + i * ((1000 - 100) / 6)} ${190 - (d.val / maxVal) * 150}`;
                        }).join(' ')}`}
                        stroke="url(#lineGrad)"
                        strokeWidth="2"
                        fill="none"
                        opacity="0.5"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            </div>

            <div className="h-4"></div>
        </div>
    );
}
