"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/auth";
import {
    Box,
    Typography,
    Paper,
    Avatar,
    IconButton,
} from "@mui/material";
import {
    TrendingUp,
    Quiz,
    Add,
    Analytics,
    PlayArrow,
    Refresh,
    School,
    ArrowForward,
    Description,
    CalendarToday
} from "@mui/icons-material";
import { useTheme } from '@mui/material/styles';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Sidebar from "../components/sidebar";
import UserAnalyticsDashboard from "../components/user-analytics-dashboard";

export default function Dashboard() {
    const { isLoaded, userId } = useAuth();
    const [testResults, setTestResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const theme = useTheme();

    useEffect(() => {
        if (!isLoaded) return;
        if (!userId) {
            router.push('/login');
            return;
        }
    }, [isLoaded, userId, router]);

    const fetchTestResults = useCallback(async () => {
        try {
            setLoading(true);
            const resultsResponse = await fetch(`http://localhost:8000/api/user-test-results/${userId}`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
            });

            if (resultsResponse.ok) {
                const resultsData = await resultsResponse.json();
                setTestResults(resultsData.results || []);
            }

        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        if (isLoaded && userId) fetchTestResults();
    }, [fetchTestResults, isLoaded, userId]);

    const getChartData = () => {
        const recentTests = testResults.slice(0, 10).reverse();
        return recentTests.map((test, index) => ({
            test: `T${index + 1}`,
            score: test.totalQuestions > 0 ? ((test.correctAnswers || test.results?.correct_answers || 0) / test.totalQuestions * 100).toFixed(0) : 0,
            fullDate: new Date(test.createdAt).toLocaleDateString()
        }));
    };

    if (!isLoaded || loading) {
        return (
            <div className="flex min-h-screen bg-[#F8F9FA]">
                <Sidebar />
                <main className="flex-1 ml-16 lg:ml-64 p-8 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
                    </div>
                </main>
            </div>
        );
    }

    const chartData = getChartData();

    // Custom Card Component for "Continue Learning"
    const ActionCard = ({ title, subtitle, icon, color, onClick, buttonText }) => (
        <Paper
            elevation={0}
            onClick={onClick}
            sx={{
                p: 3,
                borderRadius: 4,
                bgcolor: 'white',
                border: '1px solid',
                borderColor: 'grey.100',
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 24px -10px rgba(0, 0, 0, 0.08)'
                },
                position: 'relative',
                overflow: 'hidden',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
            }}
        >
            {/* Decorative blob with shadow */}
            <Box sx={{ position: 'absolute', top: -30, right: -30, width: 120, height: 120, borderRadius: '50%', bgcolor: `${color}20`, filter: 'blur(20px)' }} />
            <Box sx={{ position: 'absolute', top: -15, right: -15, width: 80, height: 80, borderRadius: '50%', bgcolor: `${color}25` }} />

            <Box>
                <Box sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: `${color}15`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                    {icon}
                </Box>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.5, color: '#111827' }}>{title}</Typography>
                <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
            </Box>

            <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', color: color, fontWeight: 600, fontSize: '0.875rem' }}>
                {buttonText} <ArrowForward sx={{ fontSize: 16, ml: 1 }} />
            </Box>
        </Paper>
    );

    return (
        <div className="flex min-h-screen bg-[#F9FAFB]">
            <Sidebar />

            <main className="flex-1 ml-16 lg:ml-64 p-6 lg:p-12 transition-all duration-300 max-w-[1600px] mx-auto">
                {/* Header Greeting */}
                <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-[#111827] tracking-tight mb-2">
                            Hello, Student!
                        </h1>
                        <p className="text-gray-500 font-medium">
                            Nice to have you back. Let's continue learning!
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-gray-200 shadow-sm text-sm font-semibold text-gray-600">
                            <CalendarToday fontSize="small" className="text-gray-400" />
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                        </div>
                        <Avatar sx={{ bgcolor: '#22c55e', width: 48, height: 48, fontSize: 20, fontWeight: 'bold', boxShadow: '0 4px 12px rgba(34, 197, 94, 0.2)' }}>
                            S
                        </Avatar>
                    </div>
                </header>

                {/* Continue Learning Section */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-[#111827]">Continue Learning</h2>
                        <div className="flex gap-2">
                            {/* Navigation arrows placeholder */}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <ActionCard
                            title="Mock Assessment"
                            subtitle="Test your knowledge with AI-generated questions."
                            icon={<Quiz />}
                            color="#f97316" // Orange (Matches icon)
                            buttonText="Take Test"
                            onClick={() => router.push('/mockTests')}
                        />
                        <ActionCard
                            title="JEE Analytics"
                            subtitle="Deep dive into your 2026 exam preparation stats."
                            icon={<TrendingUp />}
                            color="#f43f5e" // Rose/Red (Reference Style)
                            buttonText="View Analytics"
                            onClick={() => router.push('/jeeAnalytics')}
                        />
                        <ActionCard
                            title="Detailed Reports"
                            subtitle="Review your past performance and growth."
                            icon={<Analytics />}
                            color="#22c55e" // Green
                            buttonText="Check Reports"
                            onClick={() => { }}
                        />
                    </div>
                </div>

                {/* Main Content Grid - Bento Style */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-10" style={{ gridAutoRows: '1fr' }}>

                    {/* My Progress Chart - Takes 2 columns */}
                    <div className="xl:col-span-2 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-[#111827]">My Progress</h3>
                            <select className="bg-gray-50 border border-gray-200 text-gray-600 text-sm rounded-lg focus:ring-green-500 focus:border-green-500 block p-2">
                                <option>Weekly</option>
                                <option>Monthly</option>
                            </select>
                        </div>

                        {chartData.length > 0 ? (
                            <div className="flex-1 min-h-[280px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                                                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                        <XAxis
                                            dataKey="test"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                            domain={[0, 100]}
                                            dx={-10}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#fff',
                                                border: 'none',
                                                borderRadius: '12px',
                                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="score"
                                            stroke="#22c55e"
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill="url(#colorScore)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="flex-1 min-h-[280px] flex flex-col items-center justify-center text-gray-400">
                                <Analytics sx={{ fontSize: 48, mb: 2, opacity: 0.2 }} />
                                <p>No enough data for chart yet</p>
                            </div>
                        )}
                    </div>

                    {/* Recent Activity - Takes 1 column, matches height */}
                    <div className="xl:col-span-1 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-[#111827]">Recent Activity</h3>
                            <button className="text-sm font-semibold text-green-600 hover:text-green-700">See All</button>
                        </div>

                        <div className="space-y-4">
                            {testResults.slice(0, 5).map((test, index) => {
                                const score = test.totalQuestions > 0 ? ((test.correctAnswers || 0) / test.totalQuestions * 100).toFixed(0) : 0;
                                return (
                                    <div
                                        key={index}
                                        className="flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100 group cursor-pointer"
                                        onClick={() => {
                                            // Store the test results for viewing
                                            const testId = test.testId || test.id;
                                            // Try to load saved questions for this test
                                            const savedQuestions = localStorage.getItem(`testQuestions_${testId}`);
                                            const questions = savedQuestions ? JSON.parse(savedQuestions) : (test.questions || []);

                                            const testViewData = {
                                                testId: testId,
                                                results: {
                                                    score: test.score || (test.correctAnswers * 4 - (test.totalQuestions - test.correctAnswers - (test.unattempted || 0))),
                                                    total_questions: test.totalQuestions,
                                                    correct_answers: test.correctAnswers || test.results?.correct_answers || 0,
                                                    incorrect_answers: test.incorrectAnswers || test.results?.incorrect_answers || 0,
                                                    unattempted_answers: test.unattempted || test.results?.unattempted_answers || 0,
                                                    accuracy: parseFloat(score),
                                                    user_answers: test.userAnswers || test.results?.user_answers || {}
                                                },
                                                questions: questions,
                                                timeTaken: test.timeTaken || 0,
                                                viewMode: 'results'
                                            };
                                            localStorage.setItem('viewTestResults', JSON.stringify(testViewData));
                                            router.push('/takeTest?view=results');
                                        }}
                                    >
                                        <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <Description fontSize="small" />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-900 text-sm">Mock Test #{testResults.length - index}</h4>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {new Date(test.createdAt).toLocaleDateString()} • {Math.round((test.timeTaken || 0) / 60)} min
                                            </p>
                                        </div>
                                        <div className="font-bold text-gray-900">{score}%</div>
                                    </div>
                                );
                            })}
                            {testResults.length === 0 && (
                                <div className="text-center py-10 text-gray-400 text-sm">
                                    No recent activity
                                </div>
                            )}
                        </div>

                    </div>
                </div>

                {/* AI Insights Section - Full Width */}
                <UserAnalyticsDashboard userId={userId} />
            </main>

            {/* Floating Action Button */}
            <button
                onClick={() => router.push('/mockTests')}
                className="fixed bottom-8 right-8 w-14 h-14 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-lg shadow-green-500/40 flex items-center justify-center transition-transform hover:scale-110 active:scale-95 z-50"
            >
                <Add className="text-2xl" />
            </button>
        </div>
    );
}
