'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '../components/sidebar';
import { useAuth } from '../../lib/auth';
import {
    School,
    Speed,
    CheckCircle,
    Warning,
    AutoAwesome,
    Print
} from '@mui/icons-material';

export default function ReportsPage() {
    const { isLoaded, userId } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [report, setReport] = useState(null);

    useEffect(() => {
        if (!isLoaded) return;
        if (!userId) {
            router.push('/login');
            return;
        }
        checkExistingReport();
    }, [isLoaded, userId, router]);

    const checkExistingReport = async () => {
        try {
            // Check local storage first for cache
            const cached = localStorage.getItem(`weekly_report_${userId}`);
            if (cached) {
                const data = JSON.parse(cached);
                // Simple expiry check (e.g., 24 hours) - logic can be improved
                if (Date.now() - data.timestamp < 24 * 60 * 60 * 1000) {
                    setReport(data.report);
                    setLoading(false);
                    return;
                }
            }
            setLoading(false);
        } catch (e) {
            console.error(e);
            setLoading(false);
        }
    };

    const generateReport = async () => {
        setGenerating(true);
        try {
            const res = await fetch('http://localhost:8000/api/reports/generate-weekly', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (res.ok) {
                const data = await res.json();
                setReport(data);
                localStorage.setItem(`weekly_report_${userId}`, JSON.stringify({
                    report: data,
                    timestamp: Date.now()
                }));
            } else {
                alert("Failed to generate report. Try again later.");
            }
        } catch (error) {
            console.error("Report generation failed", error);
        } finally {
            setGenerating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen bg-[#FDFDFD] dark:bg-[#0A0A0A]">
                <Sidebar />
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-12 h-12 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-[#FDFDFD] dark:bg-[#0A0A0A]">
            <Sidebar />

            <main className="flex-1 ml-16 lg:ml-64 p-6 lg:p-10 transition-all duration-300 font-sans">
                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                            <School className="text-green-600" fontSize="large" />
                            Weekly Report Card
                        </h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">
                            Your conceptual mastery and performance summary
                        </p>
                    </div>

                    <div className="flex gap-3">
                        {!report && (
                            <button
                                onClick={generateReport}
                                disabled={generating}
                                className="flex items-center gap-2 px-6 py-3 bg-[#22c55e] hover:bg-[#16a34a] text-white rounded-xl font-bold shadow-lg shadow-green-500/30 transition-all disabled:opacity-70 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                            >
                                {generating ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <AutoAwesome />
                                        Generate AI Report
                                    </>
                                )}
                            </button>
                        )}
                        {report && (
                            <button
                                onClick={() => window.print()}
                                className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-zinc-700 transition-all"
                            >
                                <Print />
                                Print
                            </button>
                        )}
                    </div>
                </header>

                {!report ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-gray-50 dark:bg-zinc-900/50 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
                        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-6">
                            <AutoAwesome className="text-[#22c55e] w-10 h-10" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Report Generated Yet</h2>
                        <p className="text-gray-500 dark:text-gray-400 max-w-md text-center mb-8">
                            Click the button above to have our AI analyze your entire week's performance, detect patterns, and assign a grade.
                        </p>
                        <button
                            onClick={generateReport}
                            disabled={generating}
                            className="px-8 py-3 bg-[#22c55e] hover:bg-[#16a34a] text-white rounded-xl font-bold shadow-lg shadow-green-500/20 transition-all transform hover:scale-105"
                        >
                            Generate Now
                        </button>
                    </div>
                ) : (
                    <div className="space-y-8 animate-fade-in">
                        {/* Grade Card - The Hero */}
                        <div className="bg-gradient-to-br from-[#22c55e] to-[#15803d] rounded-[2rem] p-8 md:p-10 text-white shadow-2xl shadow-green-900/20 relative overflow-hidden">
                            {/* Background Pattern */}
                            <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

                            <div className="flex flex-col md:flex-row items-center gap-8 md:gap-16 relative z-10">
                                {/* The Grade */}
                                <div className="flex flex-col items-center">
                                    <div className="w-40 h-40 md:w-48 md:h-48 bg-white/20 backdrop-blur-xl rounded-full border-4 border-white/30 flex items-center justify-center shadow-inner">
                                        <span className="text-7xl md:text-8xl font-black tracking-tighter drop-shadow-lg">
                                            {report.grade || 'B+'}
                                        </span>
                                    </div>
                                    <span className="mt-4 font-bold tracking-widest text-[#dcfce7] uppercase text-sm">Overall Weekly Grade</span>
                                </div>

                                {/* The Remarks */}
                                <div className="flex-1 text-center md:text-left">
                                    <h2 className="text-2xl md:text-3xl font-bold mb-4 leading-tight">
                                        "{report.title || "Solid progress, but room to grow."}"
                                    </h2>
                                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                                        <p className="text-lg leading-relaxed text-[#f0fdf4] font-medium italic">
                                            {report.remarks}
                                        </p>
                                    </div>
                                    <div className="mt-6 flex flex-wrap gap-4 justify-center md:justify-start">
                                        <div className="px-4 py-2 bg-black/20 rounded-lg flex items-center gap-2">
                                            <b className="text-2xl">{report.stats.hours}h</b> <span className="text-[#dcfce7] text-sm">Study Time</span>
                                        </div>
                                        <div className="px-4 py-2 bg-black/20 rounded-lg flex items-center gap-2">
                                            <b className="text-2xl">{report.stats.questions}</b> <span className="text-[#dcfce7] text-sm">Qs Solved</span>
                                        </div>
                                        <div className="px-4 py-2 bg-black/20 rounded-lg flex items-center gap-2">
                                            <b className="text-2xl">{report.stats.accuracy}%</b> <span className="text-[#dcfce7] text-sm">Accuracy</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Analysis Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                            {/* Strength & Weakness */}
                            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-gray-100 dark:border-zinc-800 shadow-sm">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                    <AutoAwesome className="text-purple-500" /> Pattern Recognition
                                </h3>

                                <div className="space-y-6">
                                    <div>
                                        <div className="text-sm font-bold text-green-600 uppercase tracking-wider mb-3">Your Superpowers</div>
                                        <div className="flex flex-wrap gap-2">
                                            {report.strengths.map((s, i) => (
                                                <span key={i} className="px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-xl font-semibold text-sm border border-green-100 dark:border-green-900/30">
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="h-px bg-gray-100 dark:bg-zinc-800"></div>

                                    <div>
                                        <div className="text-sm font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                            <Warning fontSize="small" /> Kryptonite (Focus Areas)
                                        </div>
                                        <div className="space-y-3">
                                            {report.weaknesses.map((w, i) => (
                                                <div key={i} className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/20">
                                                    <div className="mt-1 w-2 h-2 rounded-full bg-red-500 flex-shrink-0"></div>
                                                    <div>
                                                        <div className="font-bold text-gray-800 dark:text-gray-200">{w.topic}</div>
                                                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{w.advice}</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Plan for Next Week */}
                            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-gray-100 dark:border-zinc-800 shadow-sm">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                    <School className="text-blue-500" /> Coach's Game Plan
                                </h3>

                                <div className="space-y-4">
                                    {report.plan.map((step, i) => (
                                        <div key={i} className="flex gap-4">
                                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center border border-blue-100 dark:border-blue-900/30">
                                                {i + 1}
                                            </div>
                                            <div className="pt-1">
                                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
                                                    {step}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-8 p-5 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/10 dark:to-amber-900/10 rounded-2xl border border-orange-100 dark:border-orange-900/20 flex gap-4 items-start">
                                    <div className="text-2xl">💡</div>
                                    <div>
                                        <div className="font-bold text-orange-800 dark:text-orange-200 text-sm uppercase tracking-wide mb-1">Weekly Tip</div>
                                        <p className="text-orange-900 dark:text-orange-100 text-sm font-medium">
                                            {report.tip}
                                        </p>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
