'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '../components/sidebar';
import { useAuth } from '../../lib/auth';

// Custom SVG Icons for a clean, professional look
const ChartIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="M18 17V9" />
        <path d="M13 17V5" />
        <path d="M8 17v-3" />
    </svg>
);

const TargetIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
    </svg>
);

const CalendarIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const LightbulbIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0018 8 6 6 0 006 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 018.91 14" />
    </svg>
);

const DocumentIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
);

const StrategyIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);

const SchoolIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
);

const FlameIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z" />
    </svg>
);

const TrophyIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9H4.5a2.5 2.5 0 010-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 000-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0012 0V2z" />
    </svg>
);

const ArrowRightIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14" />
        <path d="M12 5l7 7-7 7" />
    </svg>
);

const ChevronDownIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
    </svg>
);

const ChevronUpIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 15l-6-6-6 6" />
    </svg>
);

const CheckIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const AlertIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

const CriticalIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function JEEAnalyticsPage() {
    const router = useRouter();
    const { isLoaded, userId } = useAuth();
    const [loading, setLoading] = useState(true);
    const [insights, setInsights] = useState(null);
    const [gapAnalysis, setGapAnalysis] = useState(null);
    const [studyPlan, setStudyPlan] = useState(null);
    const [scoreInput, setScoreInput] = useState(200);
    const [prediction, setPrediction] = useState(null);
    const [expandedDay, setExpandedDay] = useState(null);
    const [activeTab, setActiveTab] = useState('predictor');

    useEffect(() => {
        if (!isLoaded) return;
        if (!userId) {
            router.push('/login');
            return;
        }
    }, [isLoaded, userId, router]);

    useEffect(() => {
        fetchInsights();
        fetchGapAnalysis();
        fetchStudyPlan();
    }, []);

    const fetchInsights = async () => {
        try {
            const res = await fetch(`${API_BASE}/jee/insights`);
            if (res.ok) {
                const data = await res.json();
                setInsights(data);
            }
        } catch (error) {
            console.error('Error fetching insights:', error);
        }
    };

    const fetchGapAnalysis = async () => {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const res = await fetch(`${API_BASE}/jee/99-plus-gap`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setGapAnalysis(data);
            }
        } catch (error) {
            console.error('Error fetching gap analysis:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchStudyPlan = async () => {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const res = await fetch(`${API_BASE}/jee/study-plan?days_until_exam=30`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setStudyPlan(data);
            }
        } catch (error) {
            console.error('Error fetching study plan:', error);
        }
    };

    const predictPercentile = async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            // Use static prediction for non-logged in users
            const staticPredictions = {
                280: { percentile: 99.9, rank: 1200 },
                260: { percentile: 99.5, rank: 6000 },
                240: { percentile: 99.0, rank: 12000 },
                220: { percentile: 97.5, rank: 36000 },
                200: { percentile: 94.0, rank: 120000 },
                180: { percentile: 88.3, rank: 180000 },
            };

            const closest = Object.keys(staticPredictions)
                .map(Number)
                .reduce((prev, curr) => Math.abs(curr - scoreInput) < Math.abs(prev - scoreInput) ? curr : prev);

            setPrediction({
                score: scoreInput,
                predicted_percentile: staticPredictions[closest].percentile,
                approximate_rank: staticPredictions[closest].rank,
                analysis: {
                    nit_chances: scoreInput >= 240 ? "High" : scoreInput >= 200 ? "Medium" : "Low"
                }
            });
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/jee/predict-percentile?score=${scoreInput}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setPrediction(data);
            }
        } catch (error) {
            console.error('Error predicting:', error);
        }
    };

    // Score to percentile table data (Easy Shift - SAFE estimates)
    const scoreTable = [
        { score: 290, percentile: 99.998, rank: 120, college: "IIT via Advanced" },
        { score: 280, percentile: 99.99, rank: 120, college: "Top 100 AIR" },
        { score: 260, percentile: 99.88, rank: 2400, college: "Top NITs CSE" },
        { score: 240, percentile: 99.3, rank: 12000, college: "NITs Good Branches" },
        { score: 220, percentile: 97.5, rank: 36000, college: "NITs Lower Branches" },
        { score: 200, percentile: 94.0, rank: 120000, college: "State Colleges" },
        { score: 180, percentile: 88.3, rank: 180000, college: "Private Colleges" },
        { score: 150, percentile: 74.8, rank: 360000, college: "Other Options" },
    ];

    const safeTargets = [
        { percentile: "99.99+", target: 280, safe: 290, description: "Top 100 AIR" },
        { percentile: "99.9+", target: 260, safe: 275, description: "Top 1200 AIR" },
        { percentile: "99.5+", target: 245, safe: 255, description: "Top NITs CSE" },
        { percentile: "99+", target: 220, safe: 240, description: "Good NITs" },
        { percentile: "98+", target: 200, safe: 215, description: "NITs Lower" },
        { percentile: "95+", target: 170, safe: 185, description: "State Colleges" },
    ];

    const tabs = [
        { id: 'predictor', label: 'Predictor', icon: ChartIcon },
        { id: 'targets', label: 'Targets', icon: TargetIcon },
        { id: 'plan', label: '30-Day Plan', icon: CalendarIcon },
        { id: 'insights', label: 'Insights', icon: LightbulbIcon }
    ];

    if (!isLoaded) {
        return (
            <div className="flex min-h-screen bg-[#FDFDFD] dark:bg-[#0A0A0A]">
                <Sidebar />
                <main className="flex-1 ml-16 lg:ml-64 p-8 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                        <p className="text-gray-500 dark:text-neutral-400 font-medium">Loading Analytics...</p>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-[#FDFDFD] dark:bg-[#0A0A0A]">
            <Sidebar />

            <main className="flex-1 ml-16 lg:ml-64 p-6 lg:p-10 transition-all duration-300">
                {/* Header */}
                <header className="mb-10">
                    <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">
                        JEE Main 2026 Analytics
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 text-lg">
                        Data-driven insights for 99+ percentile
                    </p>
                </header>

                {/* Tab Navigation */}
                <div className="flex flex-wrap gap-2 mb-8 p-1.5 bg-gray-100 dark:bg-neutral-900 rounded-2xl w-fit">
                    {tabs.map((tab) => {
                        const IconComponent = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${activeTab === tab.id
                                    ? 'bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-neutral-400 hover:text-gray-700 dark:hover:text-neutral-200'
                                    }`}
                            >
                                <IconComponent className="w-4 h-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Predictor Tab */}
                {activeTab === 'predictor' && (
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Score Input */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center">
                                    <ChartIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                Percentile Predictor
                            </h2>

                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-500 dark:text-neutral-400 mb-3">Enter Your Expected Score</label>
                                <div className="flex gap-4 items-center">
                                    <input
                                        type="number"
                                        value={scoreInput}
                                        onChange={(e) => setScoreInput(Math.min(300, Math.max(0, parseInt(e.target.value) || 0)))}
                                        className="flex-1 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl px-4 py-4 text-2xl font-bold text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-900 dark:text-white transition-all"
                                        min="0"
                                        max="300"
                                    />
                                    <span className="text-gray-400 dark:text-neutral-500 text-xl font-medium">/300</span>
                                </div>
                                <input
                                    type="range"
                                    value={scoreInput}
                                    onChange={(e) => setScoreInput(parseInt(e.target.value))}
                                    min="0"
                                    max="300"
                                    className="w-full mt-4 accent-blue-500 h-2 rounded-full"
                                />
                            </div>

                            <button
                                onClick={predictPercentile}
                                className="w-full bg-blue-500 hover:bg-blue-600 text-white py-4 rounded-xl font-bold text-lg transition-all duration-200 shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5 active:translate-y-0"
                            >
                                Predict My Percentile
                            </button>

                            {prediction && (
                                <div className="mt-6 bg-gray-50 dark:bg-neutral-800 rounded-2xl p-6 border border-gray-100 dark:border-neutral-700">
                                    <div className="text-center">
                                        <div className="text-5xl font-bold text-green-500 mb-2">
                                            {prediction.predicted_percentile}%ile
                                        </div>
                                        <div className="text-gray-500 dark:text-neutral-400">
                                            Approximate Rank: <span className="text-gray-900 dark:text-white font-bold">~{prediction.approximate_rank?.toLocaleString()}</span>
                                        </div>
                                        <div className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${prediction.analysis?.nit_chances === "High" ? "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400" :
                                            prediction.analysis?.nit_chances === "Medium" ? "bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400" :
                                                "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400"
                                            }`}>
                                            {prediction.analysis?.nit_chances === "High" && <CheckIcon className="w-4 h-4" />}
                                            {prediction.analysis?.nit_chances === "Medium" && <AlertIcon className="w-4 h-4" />}
                                            {prediction.analysis?.nit_chances === "Low" && <CriticalIcon className="w-4 h-4" />}
                                            NIT Chances: {prediction.analysis?.nit_chances}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Quick Reference Table */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-500/20 flex items-center justify-center">
                                    <SchoolIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                                </div>
                                Score to College (Safe Estimates)
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-neutral-400 mb-6">Based on EASY shift (worst case - rank inflation)</p>

                            <div className="space-y-2">
                                {scoreTable.map((row, i) => (
                                    <div key={i} className={`flex items-center justify-between p-3 rounded-xl transition-all ${scoreInput >= row.score && (i === 0 || scoreInput < scoreTable[i - 1]?.score)
                                        ? 'bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30'
                                        : 'bg-gray-50 dark:bg-neutral-800/50 border border-transparent'
                                        }`}>
                                        <div className="font-bold text-gray-900 dark:text-white">{row.score}+</div>
                                        <div className="text-gray-500 dark:text-neutral-400 text-sm">{row.percentile}%ile</div>
                                        <div className="text-gray-500 dark:text-neutral-400 text-sm">~{row.rank.toLocaleString()}</div>
                                        <div className="text-sm text-right text-gray-600 dark:text-neutral-300 font-medium">{row.college}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Targets Tab */}
                {activeTab === 'targets' && (
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Safe Targets */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-500/20 flex items-center justify-center">
                                    <TargetIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                                </div>
                                SAFE Targets (Easy Shift)
                            </h2>
                            <div className="flex items-start gap-3 p-4 mb-6 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl">
                                <AlertIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                                <p className="text-amber-700 dark:text-amber-400 text-sm">
                                    In Jan 2024, some shifts needed 236+ for 99%. Always prepare for worst case!
                                </p>
                            </div>

                            <div className="space-y-3">
                                {safeTargets.map((t, i) => (
                                    <div key={i} className="bg-gray-50 dark:bg-neutral-800 p-4 rounded-xl border border-gray-100 dark:border-neutral-700">
                                        <div className="flex justify-between items-center">
                                            <span className="text-lg font-bold text-blue-600 dark:text-blue-400">{t.percentile}</span>
                                            <span className="text-gray-500 dark:text-neutral-400 text-sm">{t.description}</span>
                                        </div>
                                        <div className="flex justify-between mt-2 text-sm">
                                            <span className="text-gray-500 dark:text-neutral-400">Target: <span className="text-gray-900 dark:text-white font-medium">{t.target}</span></span>
                                            <span className="text-green-600 dark:text-green-400">SAFE: <span className="font-bold">{t.safe}</span></span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Gap Analysis */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center">
                                    <FlameIcon className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                                </div>
                                Your 99+ Gap Analysis
                            </h2>

                            {loading ? (
                                <div className="text-center py-10">
                                    <div className="w-8 h-8 border-3 border-gray-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-3"></div>
                                    <p className="text-gray-500 dark:text-neutral-400">Loading...</p>
                                </div>
                            ) : gapAnalysis ? (
                                <div>
                                    <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-500/10 dark:to-purple-500/10 p-6 rounded-2xl mb-6 border border-blue-100 dark:border-blue-500/20">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <div className="text-3xl font-bold text-gray-900 dark:text-white">{gapAnalysis.gap_analysis?.projected_percentile || '--'}%ile</div>
                                                <div className="text-gray-500 dark:text-neutral-400 text-sm">Projected</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{gapAnalysis.gap_analysis?.gap || '--'}</div>
                                                <div className="text-gray-500 dark:text-neutral-400 text-sm">Marks Gap to 99+</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {gapAnalysis.gap_analysis?.subjects && Object.entries(gapAnalysis.gap_analysis.subjects).map(([subject, data]) => (
                                            <div key={subject} className="bg-gray-50 dark:bg-neutral-800 p-4 rounded-xl border border-gray-100 dark:border-neutral-700">
                                                <div className="flex justify-between items-center">
                                                    <span className="font-semibold text-gray-900 dark:text-white">{subject}</span>
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${data.status === 'on_track' ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400' :
                                                        data.status === 'needs_work' ? 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400' :
                                                            'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'
                                                        }`}>
                                                        {data.status === 'on_track' && <CheckIcon className="w-3 h-3" />}
                                                        {data.status === 'needs_work' && <AlertIcon className="w-3 h-3" />}
                                                        {data.status === 'critical' && <CriticalIcon className="w-3 h-3" />}
                                                        {data.status === 'on_track' ? 'On Track' :
                                                            data.status === 'needs_work' ? 'Needs Work' : 'Critical'}
                                                    </span>
                                                </div>
                                                <div className="mt-2 flex justify-between text-sm text-gray-500 dark:text-neutral-400">
                                                    <span>Current: {data.current}/100</span>
                                                    <span>Target: {data.target}</span>
                                                    <span>Gap: {data.gap}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-10">
                                    <p className="text-gray-500 dark:text-neutral-400 mb-4">Login to see your personalized gap analysis</p>
                                    <button
                                        onClick={() => router.push('/login')}
                                        className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold transition-all"
                                    >
                                        Login
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 30-Day Plan Tab */}
                {activeTab === 'plan' && (
                    <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                            <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-500/20 flex items-center justify-center">
                                <CalendarIcon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                            </div>
                            Your Personalized 30-Day Plan
                        </h2>

                        {studyPlan ? (
                            <div>
                                <div className="grid grid-cols-3 gap-4 mb-8">
                                    <div className="bg-blue-50 dark:bg-blue-500/10 p-5 rounded-2xl text-center border border-blue-100 dark:border-blue-500/20">
                                        <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{studyPlan.phases?.core_topics || 15}</div>
                                        <div className="text-gray-500 dark:text-neutral-400 text-sm font-medium mt-1">Core Topics</div>
                                    </div>
                                    <div className="bg-purple-50 dark:bg-purple-500/10 p-5 rounded-2xl text-center border border-purple-100 dark:border-purple-500/20">
                                        <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">{studyPlan.phases?.practice || 10}</div>
                                        <div className="text-gray-500 dark:text-neutral-400 text-sm font-medium mt-1">Practice Days</div>
                                    </div>
                                    <div className="bg-green-50 dark:bg-green-500/10 p-5 rounded-2xl text-center border border-green-100 dark:border-green-500/20">
                                        <div className="text-3xl font-bold text-green-600 dark:text-green-400">{studyPlan.phases?.revision || 5}</div>
                                        <div className="text-gray-500 dark:text-neutral-400 text-sm font-medium mt-1">Revision Days</div>
                                    </div>
                                </div>

                                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                                    {studyPlan.plan?.map((day, i) => (
                                        <div
                                            key={i}
                                            className={`bg-gray-50 dark:bg-neutral-800 rounded-xl overflow-hidden cursor-pointer border-l-4 transition-all hover:shadow-md ${day.priority === 'critical' ? 'border-l-red-500' :
                                                day.priority === 'high' ? 'border-l-yellow-500' :
                                                    'border-l-gray-300 dark:border-l-neutral-600'
                                                }`}
                                            onClick={() => setExpandedDay(expandedDay === i ? null : i)}
                                        >
                                            <div className="p-4 flex justify-between items-center">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-white dark:bg-neutral-700 rounded-xl flex items-center justify-center font-bold text-gray-900 dark:text-white shadow-sm">
                                                        {day.day}
                                                    </div>
                                                    <div>
                                                        <div className="font-semibold text-gray-900 dark:text-white">{day.topic}</div>
                                                        <div className="text-sm text-gray-500 dark:text-neutral-400">{day.subject} • {day.phase}</div>
                                                    </div>
                                                </div>
                                                {expandedDay === i ? <ChevronUpIcon className="w-5 h-5 text-gray-400" /> : <ChevronDownIcon className="w-5 h-5 text-gray-400" />}
                                            </div>

                                            {expandedDay === i && (
                                                <div className="px-4 pb-4 border-t border-gray-100 dark:border-neutral-700 pt-3">
                                                    <div className="text-sm text-gray-500 dark:text-neutral-400 mb-2 font-medium">Tasks:</div>
                                                    <ul className="space-y-1">
                                                        {day.tasks?.map((task, j) => (
                                                            <li key={j} className="flex items-center gap-2 text-sm text-gray-700 dark:text-neutral-300">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> {task}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                    <div className="mt-3 text-sm text-gray-500 dark:text-neutral-400">
                                                        Expected: {day.expected_hours} hours
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-10">
                                <p className="text-gray-500 dark:text-neutral-400 mb-4">Login to get your personalized 30-day study plan</p>
                                <button
                                    onClick={() => router.push('/login')}
                                    className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold transition-all"
                                >
                                    Login
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Insights Tab */}
                {activeTab === 'insights' && insights && (
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Exam Info */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
                                    <DocumentIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                                </div>
                                JEE Main 2026 Info
                            </h2>
                            <div className="space-y-3">
                                <div className="flex justify-between p-4 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700">
                                    <span className="text-gray-500 dark:text-neutral-400">Total Marks</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{insights.exam_info?.total_marks}</span>
                                </div>
                                <div className="flex justify-between p-4 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700">
                                    <span className="text-gray-500 dark:text-neutral-400">Questions</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{insights.exam_info?.total_questions}</span>
                                </div>
                                <div className="flex justify-between p-4 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700">
                                    <span className="text-gray-500 dark:text-neutral-400">Duration</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{insights.exam_info?.duration_minutes} min</span>
                                </div>
                                <div className="flex justify-between p-4 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700">
                                    <span className="text-gray-500 dark:text-neutral-400">Marking</span>
                                    <span className="font-bold text-gray-900 dark:text-white text-sm">{insights.exam_info?.marking_scheme}</span>
                                </div>
                            </div>
                        </div>

                        {/* Strategy */}
                        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center">
                                    <StrategyIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                </div>
                                Strategy for 99+
                            </h2>
                            <div className="space-y-3">
                                {insights.strategy_99_plus?.map((s, i) => (
                                    <div key={i} className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700">
                                        <ArrowRightIcon className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                        <span className="text-gray-700 dark:text-neutral-200">{s}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl flex items-start gap-3">
                                <AlertIcon className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                                <p className="text-red-700 dark:text-red-400 text-sm font-medium">{insights.critical_warning}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* CTA */}
                <div className="mt-10 text-center">
                    <button
                        onClick={() => router.push('/mockTests')}
                        className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all duration-200 shadow-lg shadow-green-500/25 hover:shadow-green-500/40 hover:-translate-y-0.5 active:translate-y-0 inline-flex items-center gap-3"
                    >
                        <TrophyIcon className="w-6 h-6" />
                        Start Practicing Now
                    </button>
                </div>
            </main>
        </div>
    );
}
