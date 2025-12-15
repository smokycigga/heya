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

// --- LEVEL 3: AGENTIC TASK CARD ---
function DailyTaskCard({ userId, router }) {
    const [dailyTask, setDailyTask] = useState(null);
    const [loadingTask, setLoadingTask] = useState(false);
    const theme = useTheme(); // Added useTheme hook

    useEffect(() => {
        if (!userId) return;
        fetchTasks();
    }, [userId]);

    const fetchTasks = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:8000/api/tasks?limit=5`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (res.ok) {
                const tasks = await res.json();
                // Find pending test task for TODAY
                const today = new Date().toISOString().split('T')[0];
                const task = tasks.find(t =>
                    t.status === 'todo' &&
                    t.task_type === 'Test' &&
                    t.scheduled_date &&
                    t.scheduled_date.startsWith(today)
                );

                // Or just the most recent Pending Test
                const recentPending = tasks.find(t => t.status === 'todo' && t.task_type === 'Test');
                setDailyTask(recentPending || null);
            }
        } catch (e) {
            console.error("Failed to fetch daily task", e);
        }
    };

    const startDailyTask = async () => {
        if (!dailyTask) return;
        setLoadingTask(true);
        try {
            // 1. Extract QIDs from description: "[QIDS:1,2,3]"
            const match = dailyTask.description.match(/\[QIDS:([\d,]+)\]/);
            if (!match) {
                alert("This task has no attached questions. It might be a manual study task.");
                setLoadingTask(false);
                return;
            }

            const qIds = match[1].split(',').map(Number);

            // 2. Batched Fetch of Question Content
            const qRes = await fetch('http://localhost:8000/api/questions/batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(qIds)
            });

            if (qRes.ok) {
                const questions = await qRes.json();

                // 3. Launch Test
                localStorage.setItem('currentTest', JSON.stringify({
                    questions: questions,
                    testId: 'daily-agent-task-' + Date.now(),
                    timeLimit: 30,
                    testType: 'Daily Drill',
                    isPersonalized: true
                }));
                router.push('/takeTest');
            } else {
                alert("Failed to load questions for this task.");
            }

        } catch (e) {
            console.error(e);
            alert("Error starting daily task.");
        } finally {
            setLoadingTask(false);
        }
    };

    if (!dailyTask) return null;

    const playVoiceBriefing = (e) => {
        e.stopPropagation(); // Don't trigger start task
        if (!dailyTask.voice_script) return;

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(dailyTask.voice_script);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        // Try to pick a natural voice if available
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.lang.includes('MV') || v.name.includes('Neural') || v.name.includes('Google US English'));
        if (preferredVoice) utterance.voice = preferredVoice;

        window.speechSynthesis.speak(utterance);
    };

    if (!dailyTask) return null;

    return (
        <Paper
            elevation={0}
            className="group relative overflow-hidden"
            sx={{
                p: 4,
                borderRadius: 4,
                background: theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg, #112520 0%, #0d1f1b 100%)'
                    : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', // Green 500 to Green 600
                border: theme.palette.mode === 'dark' ? '1px solid rgba(34, 197, 94, 0.3)' : 'none',
                color: 'white',
                boxShadow: theme.palette.mode === 'dark'
                    ? '0 20px 40px -10px rgba(0, 0, 0, 0.5)'
                    : '0 20px 40px -10px rgba(34, 197, 94, 0.4)', // Green shadow
                mb: 6,
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            onClick={startDailyTask}
        >
            <Box sx={{ position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1, opacity: 0.9 }}>
                        <Box sx={{ p: 0.5, bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 1 }}><Analytics fontSize="small" /></Box>
                        <Typography variant="subtitle2" fontWeight="700" sx={{ letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            AI GENERATED FOR YOU
                        </Typography>
                    </Box>
                    <Typography variant="h4" fontWeight="800" sx={{ mb: 1, textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        {dailyTask.title}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9, maxWidth: '600px', lineHeight: 1.6 }}>
                        {dailyTask.description.split('[')[0]} {/* Hide the [QIDS] part */}
                    </Typography>

                    {/* Level 6: Voice Interface Button */}
                    {dailyTask.voice_script && (
                        <Box
                            onClick={playVoiceBriefing}
                            sx={{
                                mt: 2,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 1,
                                bgcolor: 'rgba(255,255,255,0.15)',
                                px: 2,
                                py: 1,
                                borderRadius: 2,
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' },
                                cursor: 'pointer'
                            }}
                        >
                            <span role="img" aria-label="speaker">🔊</span>
                            <Typography variant="caption" fontWeight="bold">Listen to Coach Briefing</Typography>
                        </Box>
                    )}
                </Box>

                <Box sx={{
                    bgcolor: 'white',
                    color: '#059669',
                    px: 4,
                    py: 1.5,
                    borderRadius: '100px',
                    fontWeight: '800',
                    boxShadow: theme.palette.mode === 'dark'
                        ? '0 4px 12px rgba(0,0,0,0.3)'
                        : '0 4px 12px rgba(0,0,0,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    transition: 'transform 0.2s',
                    '.group:hover &': { transform: 'scale(1.05)' }
                }}>
                    {loadingTask ? 'Loading...' : 'Start Now'} <PlayArrow />
                </Box>
            </Box>

            {/* Decorative Background Elements */}
            <Box sx={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.1)', filter: 'blur(60px)', opacity: { xs: 0.6, md: 1 }, '.dark &': { opacity: 0.05 } }} />
            <Box sx={{ position: 'absolute', bottom: -50, left: 100, width: 200, height: 200, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.05)', filter: 'blur(40px)', '.dark &': { bgcolor: 'rgba(255,255,255,0.02)' } }} />
        </Paper>
    );
}

export default function Dashboard() {
    const { isLoaded, userId, user } = useAuth();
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
            className="bg-white dark:bg-[#1e293b] border border-gray-100 dark:border-gray-700/50 group hover:border-transparent dark:hover:border-transparent"
            sx={{
                p: 3,
                borderRadius: 4,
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
            {/* Decorative blob with shadow - Reduced opacity in dark mode */}
            <Box className="opacity-100 dark:opacity-20 transition-opacity">
                <Box sx={{ position: 'absolute', top: -30, right: -30, width: 120, height: 120, borderRadius: '50%', bgcolor: `${color}20`, filter: 'blur(20px)' }} />
                <Box sx={{ position: 'absolute', top: -15, right: -15, width: 80, height: 80, borderRadius: '50%', bgcolor: `${color}25` }} />
            </Box>

            <Box>
                <Box className="dark:bg-opacity-20" sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: `${color}15`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                    {icon}
                </Box>
                <Typography variant="h6" fontWeight="bold" className="text-gray-900 dark:text-white" sx={{ mb: 0.5 }}>{title}</Typography>
                <Typography variant="body2" className="text-gray-500 dark:text-gray-400">{subtitle}</Typography>
            </Box>

            <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', color: color, fontWeight: 600, fontSize: '0.875rem' }}>
                {buttonText} <ArrowForward sx={{ fontSize: 16, ml: 1, transition: 'transform 0.2s', '.group:hover &': { transform: 'translateX(4px)' } }} />
            </Box>
        </Paper>
    );

    return (
        <div className="flex min-h-screen bg-background">
            <Sidebar />

            <main className="flex-1 ml-16 lg:ml-64 p-6 lg:p-12 transition-all duration-300 max-w-[1600px] mx-auto">
                {/* Header Greeting */}
                <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">
                            Hello, {user?.full_name ? user.full_name.split(' ')[0] : 'Student'}!
                        </h1>
                        <p className="text-muted-foreground font-medium">
                            Nice to have you back. Let's continue learning!
                        </p>
                    </div>
                </header>

                {/* --- AGENTIC DAILY TASK (LEVEL 3) --- */}
                <DailyTaskCard userId={userId} router={router} />
                <div className="mb-8"></div>
                {/* ------------------------------------- */}

                {/* Continue Learning Section */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-foreground">Continue Learning</h2>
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
                    <div className="xl:col-span-2 bg-card p-6 rounded-[2rem] border border-border shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-foreground">My Progress</h3>
                            <select className="bg-muted border border-border text-muted-foreground text-sm rounded-lg focus:ring-green-500 focus:border-green-500 block p-2">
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
                    <div className="xl:col-span-1 bg-card p-6 rounded-[2rem] border border-border shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-foreground">Recent Activity</h3>
                            <button className="text-sm font-semibold text-green-600 hover:text-green-700">See All</button>
                        </div>

                        <div className="space-y-4">
                            {testResults.slice(0, 5).map((test, index) => {
                                const score = test.totalQuestions > 0 ? ((test.correctAnswers || 0) / test.totalQuestions * 100).toFixed(0) : 0;
                                return (
                                    <div
                                        key={index}
                                        className="flex items-center gap-4 p-4 rounded-2xl hover:bg-muted/50 transition-colors border border-transparent hover:border-border group cursor-pointer"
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
                                            <h4 className="font-bold text-foreground text-sm">Mock Test #{testResults.length - index}</h4>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {new Date(test.createdAt).toLocaleDateString()} • {Math.round((test.timeTaken || 0) / 60)} min
                                            </p>
                                        </div>
                                        <div className="font-bold text-foreground">{score}%</div>
                                    </div>
                                );
                            })}
                            {testResults.length === 0 && (
                                <div className="text-center py-10 text-muted-foreground text-sm">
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
