"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
    TbTargetArrow,
    TbClockHour4,
    TbFilePencil,
    TbCircleX,
    TbAward,
    TbAlertCircle,
    TbTrendingUp,
    TbCheck,
    TbChevronRight,
    TbRefresh,
    TbBook2,
    TbSparkles,
    TbBrain,
    TbBulb,
    TbRocket,
    TbVideo,
    TbPencil,
    TbHelp,
    TbMoodSmile,
    TbMoodEmpty
} from 'react-icons/tb';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function ReportCard({ testResults, testData, timeTaken, onReattempt, onViewSolution }) {
    const [coachingAdvice, setCoachingAdvice] = useState(null);
    const [loadingAdvice, setLoadingAdvice] = useState(true);

    // Fetch AI Coaching advice on mount (or load from cache)
    useEffect(() => {
        const fetchCoachingAdvice = async () => {
            const testId = testData?.testId;

            // First, check if we have cached analysis for this test
            if (testId) {
                const cachedAnalysis = localStorage.getItem(`aiAnalysis_${testId}`);
                if (cachedAnalysis) {
                    console.log('Loading cached AI analysis for test:', testId);
                    setCoachingAdvice(JSON.parse(cachedAnalysis));
                    setLoadingAdvice(false);
                    return;
                }
            }

            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    setLoadingAdvice(false);
                    return;
                }

                // Build actual test analysis data
                const questions = testData?.questions || [];
                const userAnswers = testResults?.user_answers || {};

                // If no questions, skip AI analysis (old test without saved questions)
                if (questions.length === 0) {
                    console.log('No question data available for AI analysis');
                    setLoadingAdvice(false);
                    return;
                }

                // Analyze each question
                const questionAnalysis = questions.map((q, idx) => {
                    const userAnswer = userAnswers[idx] || userAnswers[q.id] || null;
                    const isCorrect = userAnswer === q.correct_answer;
                    const isAttempted = userAnswer !== null && userAnswer !== undefined;

                    return {
                        question_id: q.id,
                        subject: q.subject || 'Unknown',
                        topic: q.topic || 'General',
                        difficulty: q.difficulty || 'medium',
                        is_correct: isCorrect,
                        is_attempted: isAttempted,
                        user_answer: userAnswer,
                        correct_answer: q.correct_answer
                    };
                });

                // Calculate topic-wise performance for THIS test
                const topicPerformance = {};
                questionAnalysis.forEach(qa => {
                    const key = `${qa.subject}|${qa.topic}`;
                    if (!topicPerformance[key]) {
                        topicPerformance[key] = { subject: qa.subject, topic: qa.topic, correct: 0, incorrect: 0, unattempted: 0 };
                    }
                    if (!qa.is_attempted) topicPerformance[key].unattempted++;
                    else if (qa.is_correct) topicPerformance[key].correct++;
                    else topicPerformance[key].incorrect++;
                });

                const response = await fetch(`http://localhost:8000/coaching/analyze-test`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        test_results: {
                            score: testResults?.score || 0,
                            correct: testResults?.correct_answers || 0,
                            incorrect: testResults?.incorrect_answers || 0,
                            unattempted: testResults?.unattempted_answers || 0,
                            total: testResults?.total_questions || questions.length,
                            accuracy: testResults?.accuracy || 0,
                            time_taken_seconds: timeTaken || 0
                        },
                        question_analysis: questionAnalysis,
                        topic_performance: Object.values(topicPerformance),
                        subjects: [...new Set(questions.map(q => q.subject))].filter(Boolean)
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.success && data.advice) {
                        setCoachingAdvice(data.advice);
                        // Cache the analysis for future use
                        if (testId) {
                            localStorage.setItem(`aiAnalysis_${testId}`, JSON.stringify(data.advice));
                            console.log('Cached AI analysis for test:', testId);
                        }
                    } else {
                        console.error('AI analysis failed:', data.error);
                        setCoachingAdvice(null);
                    }
                } else {
                    console.error('Coaching API error:', response.status);
                    setCoachingAdvice(null);
                }
            } catch (error) {
                console.error('Error fetching coaching advice:', error);
                setCoachingAdvice(null);
            } finally {
                setLoadingAdvice(false);
            }
        };

        fetchCoachingAdvice();
    }, [testData]);

    const testTitle = testData?.title || testData?.name || "Mock Test Result";

    const totalQuestions = testResults.total_questions || 0;
    const attempted = (testResults.correct_answers || 0) + (testResults.incorrect_answers || 0);
    const unattempted = totalQuestions - attempted;
    const accuracy = testResults.accuracy ? testResults.accuracy.toFixed(0) : 0;
    const score = testResults.score || 0;
    const maxScore = testResults.max_score || (totalQuestions * 4) || 1;

    const percentage = Math.round((score / maxScore) * 100);
    const validPercentage = isNaN(percentage) ? 0 : percentage;

    let gradeIcon = TbAlertCircle;
    let gradeText = 'Needs Improvement';

    if (validPercentage >= 80) {
        gradeIcon = TbAward;
        gradeText = 'Excellent';
    } else if (validPercentage >= 60) {
        gradeIcon = TbTrendingUp;
        gradeText = 'Good';
    } else if (validPercentage >= 40) {
        gradeIcon = TbCheck;
        gradeText = 'Average';
    }

    const donutSeries = [testResults.correct_answers || 0, testResults.incorrect_answers || 0, unattempted];
    const donutOptions = {
        chart: { type: 'donut', fontFamily: 'Inter, sans-serif', background: 'transparent' },
        colors: ['#00C853', '#FF5252', '#64748B'],
        labels: ['Correct', 'Incorrect', 'Unanswered'],
        plotOptions: {
            pie: {
                donut: {
                    size: '75%',
                    labels: {
                        show: true,
                        name: { show: true, offsetY: 20, color: '#94A3B8' },
                        value: {
                            show: true,
                            offsetY: -20,
                            fontSize: '24px',
                            fontWeight: 700,
                            color: '#94A3B8',
                            formatter: (val) => val
                        },
                        total: {
                            show: true,
                            label: 'Total Qs',
                            fontSize: '14px',
                            fontWeight: 600,
                            color: '#94A3B8',
                            formatter: () => totalQuestions
                        }
                    }
                }
            }
        },
        dataLabels: { enabled: false },
        legend: {
            position: 'bottom',
            markers: { radius: 12 },
            labels: { colors: '#94A3B8' }
        },
        stroke: { show: false },
        theme: { mode: 'light' }
    };

    const timePerQ = attempted > 0 ? timeTaken / attempted : 0;

    const distinctSubjects = [...new Set(testData.questions.map(q => q.subject))];
    const subjectScores = distinctSubjects.map(sub => {
        const subData = testResults.subject_scores?.[sub];
        if (subData) return subData.percentage || 0;
        return accuracy;
    });

    const subjectColors = ['#2962FF', '#00C853', '#FF6D00', '#AA00FF'];

    const subjectOptions = {
        chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif', background: 'transparent' },
        colors: subjectColors,
        plotOptions: {
            bar: { borderRadius: 6, columnWidth: '45%', distributed: true }
        },
        xaxis: {
            categories: distinctSubjects,
            labels: { style: { fontSize: '12px', fontWeight: 600, colors: '#94A3B8' } },
            axisBorder: { show: false },
            axisTicks: { show: false }
        },
        yaxis: { max: 100, show: false },
        grid: { show: true, strokeDashArray: 4, yaxis: { lines: { show: true } }, borderColor: '#334155' },
        dataLabels: {
            enabled: true,
            formatter: (val) => `${Math.round(val)}%`,
            style: { fontSize: '11px', fontWeight: 'bold' },
            offsetY: -20,
        },
        legend: { show: false },
        theme: { mode: 'dark' }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F1115] flex flex-col font-sans text-slate-800 dark:text-gray-200">
            {/* Top Navigation Bar */}
            <div className="bg-white dark:bg-[#181A1F] sticky top-0 z-30 border-b border-slate-200 dark:border-[#2A2D35] px-6 py-4 shadow-sm">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button onClick={onReattempt} className="p-2 hover:bg-slate-100 dark:hover:bg-[#2A2D35] rounded-full transition-colors text-slate-500 dark:text-gray-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                        </button>
                        <div>
                            <h1 className="text-xl font-bold text-slate-800 dark:text-white">{testTitle}</h1>
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400 font-medium">
                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-[#2A2D35] text-slate-600 dark:text-gray-300 rounded-full border border-slate-200 dark:border-[#353942]">Attempt 1</span>
                                <span>•</span>
                                <span>{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={onReattempt}
                            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-white dark:bg-[#23262E] border border-slate-200 dark:border-[#2A2D35] text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-[#2A2D35] hover:border-slate-300 transition-all shadow-sm active:scale-95"
                        >
                            <TbRefresh className="w-4 h-4" />
                            Reattempt
                        </button>
                        <button
                            onClick={onViewSolution}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-[#0F172A] dark:bg-[#00C853] text-white hover:bg-[#1E293B] dark:hover:bg-[#00A142] transition-all shadow-lg shadow-slate-900/20 dark:shadow-[#00C853]/20 active:scale-95"
                        >
                            <TbBook2 className="w-4 h-4" />
                            <span>View Solutions</span>
                        </button>
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8 space-y-6">

                {/* Hero Stats Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Score Card */}
                    <div className="lg:col-span-1 relative overflow-hidden rounded-3xl text-white shadow-xl shadow-emerald-500/20 bg-[#00C853]">
                        <div className="relative p-8 h-full flex flex-col justify-between">
                            <div>
                                <h2 className="text-white/80 font-semibold tracking-wider text-xs uppercase mb-2">Total Score</h2>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-7xl font-bold tracking-tighter">{score}</span>
                                    <span className="text-2xl text-white/70 font-medium">/{maxScore > 1 ? maxScore : 0}</span>
                                </div>
                            </div>

                            <div className="mt-8 space-y-5">
                                <div>
                                    <div className="flex justify-between text-sm font-medium text-white/90 mb-2">
                                        <span>Performance</span>
                                        <span>{validPercentage}%</span>
                                    </div>
                                    <div className="w-full bg-black/15 rounded-full h-2.5 overflow-hidden">
                                        <div
                                            className="bg-white h-full rounded-full transition-all duration-1000 ease-out"
                                            style={{ width: `${Math.max(validPercentage, 0)}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-xl text-sm font-semibold">
                                    {React.createElement(gradeIcon, { size: 18 })}
                                    <span>{gradeText}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <StatCard
                            Icon={TbTargetArrow}
                            label="Accuracy"
                            value={`${accuracy}%`}
                            sublabel="Efficiency"
                            iconColor="text-emerald-600 dark:text-emerald-400"
                            iconBg="bg-emerald-50 dark:bg-emerald-900/20"
                        />
                        <StatCard
                            Icon={TbClockHour4}
                            label="Time Taken"
                            value={`${(timeTaken / 60).toFixed(1)}m`}
                            sublabel={`Avg ${(timePerQ && timePerQ < 60) ? (timePerQ).toFixed(1) + 's' : (timePerQ / 60).toFixed(1) + 'm'} / Q`}
                            iconColor="text-blue-600 dark:text-blue-400"
                            iconBg="bg-blue-50 dark:bg-blue-900/20"
                        />
                        <StatCard
                            Icon={TbFilePencil}
                            label="Attempted"
                            value={attempted}
                            sublabel={`Out of ${totalQuestions}`}
                            iconColor="text-violet-600 dark:text-violet-400"
                            iconBg="bg-violet-50 dark:bg-violet-900/20"
                        />
                        <StatCard
                            Icon={TbCircleX}
                            label="Incorrect"
                            value={testResults.incorrect_answers || 0}
                            sublabel="Mistakes"
                            iconColor="text-rose-600 dark:text-rose-400"
                            iconBg="bg-rose-50 dark:bg-rose-900/20"
                        />

                        {/* Summary Widget */}
                        <div
                            className="col-span-2 sm:col-span-4 bg-white dark:bg-[#181A1F] rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-[#2A2D35] flex items-center justify-between group cursor-pointer hover:border-blue-200 dark:hover:border-blue-700 hover:shadow-md transition-all duration-300"
                            onClick={onViewSolution}
                        >
                            <div className="flex items-center gap-5">
                                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110 duration-300">
                                    <TbBook2 size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800 dark:text-white text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Review your Mistakes</h3>
                                    <p className="text-slate-500 dark:text-gray-400 text-sm mt-0.5">Analyze where you went wrong to improve.</p>
                                </div>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-slate-50 dark:bg-[#23262E] flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                <TbChevronRight className="text-slate-400 dark:text-gray-500 group-hover:text-blue-600 dark:group-hover:text-blue-400" size={20} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Analytical Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-[#181A1F] p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-[#2A2D35]">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h3 className="font-bold text-slate-800 dark:text-white text-lg">Question Distribution</h3>
                                <p className="text-slate-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wider mt-1">Overall Breakdown</p>
                            </div>
                        </div>
                        <div className="flex justify-center -ml-4 pb-4 [&_.apexcharts-text]:dark:fill-gray-300">
                            <Chart options={donutOptions} series={donutSeries} type="donut" width={340} height={300} />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#181A1F] p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-[#2A2D35] flex flex-col">
                        <div className="mb-8">
                            <h3 className="font-bold text-slate-800 dark:text-white text-lg">Subject Performance</h3>
                            <p className="text-slate-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wider mt-1">Accuracy Breakdown</p>
                        </div>
                        <div className="flex-1 min-h-[220px] [&_.apexcharts-text]:dark:fill-gray-300">
                            <Chart options={subjectOptions} series={[{ name: 'Accuracy', data: subjectScores }]} type="bar" height="100%" />
                        </div>
                        <div className="mt-6 pt-6 border-t border-slate-50 dark:border-[#2A2D35] flex flex-wrap gap-x-6 gap-y-3 justify-center">
                            {distinctSubjects.map((sub, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <div className={`w-2.5 h-2.5 rounded-full shadow-sm`} style={{ backgroundColor: subjectColors[i % subjectColors.length] }}></div>
                                    <span className="text-xs font-semibold text-slate-600 dark:text-gray-400">{sub}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* AI Coaching Section - Powered by Amazon Nova */}
                <div className="bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-900/10 dark:to-indigo-900/10 rounded-3xl border border-indigo-100 dark:border-indigo-500/30 overflow-hidden shadow-lg shadow-indigo-100/50 dark:shadow-none">
                    <div className="p-6 border-b border-indigo-100 dark:border-indigo-500/20 bg-white/50 dark:bg-[#1e293b]/50">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                <TbSparkles className="text-white" size={24} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 dark:text-white text-xl">
                                    AI Study Coach
                                </h3>
                                <p className="text-slate-500 dark:text-gray-400 text-sm mt-0.5">Personalized guidance based on your performance</p>
                            </div>
                        </div>
                    </div>

                    {loadingAdvice ? (
                        <div className="p-8 flex items-center justify-center">
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 border-4 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 rounded-full animate-spin"></div>
                                <span className="text-slate-600 dark:text-gray-300 font-medium">Analyzing your performance...</span>
                            </div>
                        </div>
                    ) : coachingAdvice ? (
                        <div className="p-6 space-y-6">
                            {/* Greeting */}
                            <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-slate-100 dark:border-[#2A2D35] shadow-sm">
                                <p className="text-lg text-slate-700 dark:text-gray-200 font-medium leading-relaxed">
                                    {coachingAdvice.greeting || "Great effort on completing the test!"}
                                </p>
                                {coachingAdvice.performance_analysis && (
                                    <p className="text-slate-500 dark:text-gray-400 mt-3 text-sm leading-relaxed">
                                        {coachingAdvice.performance_analysis}
                                    </p>
                                )}
                            </div>

                            {/* Premium Analytics Row 1: Error Patterns + Marks Lost */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Error Pattern Analysis */}
                                {coachingAdvice.error_patterns && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-rose-100 dark:border-rose-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                                                <TbAlertCircle size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">Your Mistake Patterns</h4>
                                        </div>
                                        <div className="space-y-3">
                                            {Object.entries(coachingAdvice.error_patterns).map(([key, value]) => {
                                                const percentageVal = parseInt(String(value).replace('%', '')) || 0;
                                                return (
                                                    <div key={key} className="flex items-center gap-3">
                                                        <div className="flex-1">
                                                            <div className="flex justify-between text-sm mb-1">
                                                                <span className="text-slate-600 dark:text-gray-300 capitalize">{key.replace(/_/g, ' ')}</span>
                                                                <span className="font-bold text-slate-800 dark:text-gray-200">{percentageVal}%</span>
                                                            </div>
                                                            <div className="h-2 bg-slate-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full ${percentageVal > 30 ? 'bg-rose-500' : percentageVal > 20 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                                    style={{ width: `${percentageVal}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Why You're Losing Marks - Redesigned to Match Theme */}
                                {coachingAdvice.marks_lost_analysis && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-pink-100 dark:border-pink-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 flex items-center justify-center">
                                                <TbAlertCircle size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">Marks Lost Analysis</h4>
                                        </div>

                                        <div className="mb-4">
                                            <p className="text-3xl font-bold text-pink-600 dark:text-pink-400 mb-1">~{coachingAdvice.marks_lost_analysis.total_lost} marks</p>
                                            <p className="text-slate-500 dark:text-gray-400 text-sm">{coachingAdvice.marks_lost_analysis.primary_reason}</p>
                                        </div>

                                        <div className="space-y-2">
                                            {/* Handle both by_topic (new) and by_subject (old) formats */}
                                            {(coachingAdvice.marks_lost_analysis.by_topic || coachingAdvice.marks_lost_analysis.by_subject)?.map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center text-sm bg-pink-50/50 dark:bg-pink-900/10 rounded-lg px-3 py-2 border border-pink-50 dark:border-pink-900/20">
                                                    <span className="font-medium text-slate-700 dark:text-gray-300">{item.topic || item.subject}</span>
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-pink-600 dark:text-pink-400 font-bold">-{item.marks_lost}</span>
                                                        {item.suggestion && (
                                                            <span className="text-xs text-slate-500 dark:text-gray-400 bg-white dark:bg-[#2A2D35] px-2 py-0.5 rounded border border-slate-100 dark:border-[#353942] max-w-[120px] truncate" title={item.suggestion}>{item.suggestion}</span>
                                                        )}
                                                        {item.fixable_in && (
                                                            <span className="text-xs text-slate-400 dark:text-gray-500 bg-white dark:bg-[#2A2D35] px-2 py-0.5 rounded border border-slate-100 dark:border-[#353942]">Fix in {item.fixable_in}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Premium Analytics Row 2: Progress Forecast + Daily Targets */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Progress Forecast */}
                                {coachingAdvice.progress_forecast && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-blue-100 dark:border-blue-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                                <TbTrendingUp size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">Projected Score</h4>
                                        </div>
                                        <div className="grid grid-cols-3 gap-3 mb-4">
                                            <div className="text-center p-3 bg-slate-50 dark:bg-[#23262E] rounded-xl">
                                                <p className="text-xs text-slate-500 dark:text-gray-400 mb-1">Now</p>
                                                <p className="text-2xl font-bold text-slate-800 dark:text-white">{parseInt(String(coachingAdvice.progress_forecast.current_accuracy).replace('%', ''))}%</p>
                                            </div>
                                            <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/10 rounded-xl">
                                                <p className="text-xs text-blue-600 dark:text-blue-400 mb-1">10 Days</p>
                                                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{parseInt(String(coachingAdvice.progress_forecast.projected_10_day).replace('%', ''))}%</p>
                                            </div>
                                            <div className="text-center p-3 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl">
                                                <p className="text-xs text-emerald-600 dark:text-emerald-400 mb-1">30 Days</p>
                                                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{parseInt(String(coachingAdvice.progress_forecast.projected_30_day).replace('%', ''))}%</p>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-gray-500 italic text-center">{coachingAdvice.progress_forecast.conditions}</p>
                                    </div>
                                )}

                                {/* Daily Targets - Redesigned */}
                                {coachingAdvice.daily_targets && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-emerald-100 dark:border-emerald-900/30 shadow-sm">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                                    <TbTargetArrow size={22} />
                                                </div>
                                                <h4 className="font-bold text-slate-800 dark:text-white">Today's Mission</h4>
                                            </div>
                                            <div className="px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-full border border-emerald-100 dark:border-emerald-900/30">
                                                {coachingAdvice.daily_targets.questions} Qs Goal
                                            </div>
                                        </div>

                                        <p className="text-slate-500 dark:text-gray-400 text-sm mb-4 italic">"{coachingAdvice.daily_targets.focus_message}"</p>

                                        <div className="space-y-2 mb-4">
                                            {coachingAdvice.daily_targets.breakdown?.map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center text-sm bg-slate-50 dark:bg-[#23262E] rounded-lg px-3 py-2 border border-slate-100 dark:border-[#2A2D35]">
                                                    <span className="text-slate-700 dark:text-gray-300 font-medium">{item.topic} <span className="text-slate-400 dark:text-gray-500 font-normal">({item.count} Qs)</span></span>
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">Target: {parseInt(String(item.target_accuracy).replace('%', ''))}%</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="pt-3 border-t border-slate-100 dark:border-[#353942] flex items-center gap-2 text-slate-500 dark:text-gray-500 text-xs font-medium">
                                            <TbClockHour4 size={14} className="text-slate-400 dark:text-gray-500" />
                                            Target Time: {coachingAdvice.daily_targets.time_minutes} mins
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Confidence Detector + Time Insight */}
                            {(coachingAdvice.confidence_detector || coachingAdvice.time_accuracy_insight) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {coachingAdvice.confidence_detector && (
                                        <div className={`rounded-2xl p-5 border shadow-sm ${coachingAdvice.confidence_detector.status === 'overconfident'
                                            ? 'bg-amber-50/50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/20'
                                            : coachingAdvice.confidence_detector.status === 'underconfident'
                                                ? 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/20'
                                                : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/20'
                                            }`}>
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${coachingAdvice.confidence_detector.status === 'overconfident'
                                                    ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                                                    : coachingAdvice.confidence_detector.status === 'underconfident'
                                                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                                                        : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                                    }`}>
                                                    {coachingAdvice.confidence_detector.status === 'overconfident' ? <TbAlertCircle size={22} /> :
                                                        coachingAdvice.confidence_detector.status === 'underconfident' ? <TbMoodEmpty size={22} /> : <TbMoodSmile size={22} />}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-slate-800 dark:text-white capitalize">{coachingAdvice.confidence_detector.status}</h4>
                                                </div>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-gray-300 mb-3 leading-relaxed">{coachingAdvice.confidence_detector.reason}</p>
                                            <div className="bg-white/60 dark:bg-white/10 rounded-lg p-3 text-sm font-medium text-slate-700 dark:text-gray-200 flex gap-2 items-start">
                                                <TbBulb className="shrink-0 mt-0.5 text-amber-500" size={16} />
                                                <span>{coachingAdvice.confidence_detector.recommendation}</span>
                                            </div>
                                        </div>
                                    )}
                                    {coachingAdvice.time_accuracy_insight && (
                                        <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-slate-100 dark:border-[#2A2D35] shadow-sm">
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                                                    <TbClockHour4 size={22} />
                                                </div>
                                                <h4 className="font-bold text-slate-800 dark:text-white">Speed vs Concept</h4>
                                            </div>
                                            <p className="text-slate-600 dark:text-gray-300 leading-relaxed">{coachingAdvice.time_accuracy_insight}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Recommended Resources - Redesigned */}
                            {coachingAdvice.recommended_resources?.length > 0 && (
                                <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-indigo-100 dark:border-indigo-900/30 shadow-sm">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                                            <TbBook2 size={22} />
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-white">Instant Fix Resources</h4>
                                    </div>
                                    <div className="space-y-3">
                                        {coachingAdvice.recommended_resources.map((res, idx) => (
                                            <div key={idx} className="bg-slate-50/80 dark:bg-[#23262E] rounded-xl p-4 border border-slate-100 dark:border-[#2A2D35]">
                                                <p className="font-bold text-slate-800 dark:text-white mb-3 text-sm flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                                    {res.topic}
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                    <a
                                                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(res.video)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 text-xs bg-white dark:bg-[#181A1F] p-2 rounded border border-slate-100 dark:border-[#353942] text-slate-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/40 transition-all cursor-pointer group"
                                                    >
                                                        <TbVideo className="text-red-500 shrink-0 group-hover:scale-110 transition-transform" size={14} />
                                                        <span className="truncate underline decoration-dotted underline-offset-2" title={`Watch: ${res.video}`}>{res.video}</span>
                                                    </a>
                                                    <div className="flex items-center gap-2 text-xs bg-white dark:bg-[#181A1F] p-2 rounded border border-slate-100 dark:border-[#353942] text-slate-600 dark:text-gray-400">
                                                        <TbBook2 className="text-blue-500 shrink-0" size={14} />
                                                        <span className="truncate" title={res.book}>{res.book}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs bg-white dark:bg-[#181A1F] p-2 rounded border border-slate-100 dark:border-[#353942] text-slate-600 dark:text-gray-400">
                                                        <TbPencil className="text-emerald-500 shrink-0" size={14} />
                                                        <span className="truncate" title={res.practice}>{res.practice}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Immediate Action - NEW for test-specific analysis */}
                                {coachingAdvice.immediate_action && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-orange-100 dark:border-orange-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                                                <TbRocket size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">Immediate Action Required</h4>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="bg-orange-50/50 dark:bg-orange-900/10 rounded-lg p-3 border border-orange-100 dark:border-orange-900/20">
                                                <p className="font-semibold text-slate-800 dark:text-white mb-1">{coachingAdvice.immediate_action.topic_to_revise}</p>
                                                <p className="text-sm text-slate-600 dark:text-gray-300">{coachingAdvice.immediate_action.why}</p>
                                            </div>
                                            {coachingAdvice.immediate_action.resource && (
                                                <p className="text-sm text-slate-500 dark:text-gray-400">
                                                    <span className="font-medium text-slate-700 dark:text-gray-200">Resource:</span> {coachingAdvice.immediate_action.resource}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Focus Areas / Weak Topics This Test */}
                                {(coachingAdvice.focus_topics?.length > 0 || coachingAdvice.weak_topics_this_test?.length > 0 || coachingAdvice.weak_topic_advice) && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-amber-100 dark:border-amber-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                                                <TbBulb size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">
                                                {coachingAdvice.weak_topics_this_test ? 'Weak Topics (This Test)' : 'Focus Areas'}
                                            </h4>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="flex flex-wrap gap-2">
                                                {/* Handle new weak_topics_this_test (array of strings) */}
                                                {coachingAdvice.weak_topics_this_test?.slice(0, 4).map((topic, idx) => (
                                                    <div key={idx} className="px-3 py-2 rounded-lg border bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-900/30 text-rose-700 dark:text-rose-300">
                                                        <span className="text-sm font-semibold">{topic}</span>
                                                    </div>
                                                ))}
                                                {/* Handle old focus_topics format */}
                                                {!coachingAdvice.weak_topics_this_test && coachingAdvice.focus_topics?.slice(0, 4).map((item, idx) => (
                                                    <div key={idx} className={`px-3 py-2 rounded-lg border ${item.priority === 'critical' ? 'bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-900/30 text-rose-700 dark:text-rose-300' :
                                                        item.priority === 'high' ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30 text-amber-700 dark:text-amber-300' :
                                                            'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-900/30 text-blue-700 dark:text-blue-300'
                                                        }`}>
                                                        <span className="text-sm font-semibold">{item.topic} <span className="opacity-60">({item.subject})</span></span>
                                                    </div>
                                                ))}
                                            </div>
                                            {coachingAdvice.weak_topic_advice && (
                                                <>
                                                    <p className="text-sm text-slate-600 dark:text-gray-300"><span className="font-medium text-slate-700 dark:text-gray-200">Why:</span> {coachingAdvice.weak_topic_advice.why_struggling}</p>
                                                    <p className="text-sm text-slate-600 dark:text-gray-300"><span className="font-medium text-slate-700 dark:text-gray-200">Tip:</span> {coachingAdvice.weak_topic_advice.study_tip}</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* 3-Day Study Plan */}
                                {coachingAdvice.study_plan?.length > 0 && (
                                    <div className="bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-emerald-100 dark:border-emerald-900/30 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                                <TbBrain size={22} />
                                            </div>
                                            <h4 className="font-bold text-slate-800 dark:text-white">3-Day Action Plan</h4>
                                        </div>
                                        <div className="space-y-3">
                                            {coachingAdvice.study_plan.map((step, idx) => (
                                                <div key={idx} className="flex items-start gap-3">
                                                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{idx + 1}</div>
                                                    <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">{step}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Motivation & Next Focus */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                {coachingAdvice.motivation && (
                                    <div className="flex-1 bg-gradient-to-r from-indigo-500 to-violet-600 rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/20">
                                        <div className="flex items-center gap-2 mb-2">
                                            <TbRocket size={20} />
                                            <span className="font-semibold text-sm uppercase tracking-wider text-white/80">Motivation</span>
                                        </div>
                                        <p className="text-lg font-medium leading-relaxed">
                                            {coachingAdvice.motivation}
                                        </p>
                                    </div>
                                )}
                                {coachingAdvice.next_focus && (
                                    <div className="flex-1 bg-white dark:bg-[#181A1F] rounded-2xl p-5 border border-slate-100 dark:border-[#2A2D35] shadow-sm">
                                        <div className="flex items-center gap-2 mb-2">
                                            <TbTargetArrow className="text-blue-600 dark:text-blue-400" size={20} />
                                            <span className="font-semibold text-sm uppercase tracking-wider text-slate-500 dark:text-gray-400">Next Session Focus</span>
                                        </div>
                                        <p className="text-slate-700 dark:text-gray-200 font-medium">
                                            {coachingAdvice.next_focus}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <p className="text-slate-500 dark:text-gray-400">AI coaching advice will appear here after analysis.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

function StatCard({ Icon, label, value, sublabel, iconColor, iconBg }) {
    return (
        <div className={`flex flex-col p-6 rounded-3xl border border-slate-100 dark:border-[#2A2D35] shadow-sm bg-white dark:bg-[#181A1F] hover:shadow-lg hover:-translate-y-1 transition-all duration-300`}>
            <div className={`w-12 h-12 rounded-2xl ${iconBg} ${iconColor} flex items-center justify-center text-xl mb-4`}>
                <Icon size={24} />
            </div>
            <div className="mb-1">
                <span className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">{value}</span>
            </div>
            <p className="text-sm font-semibold text-slate-600 dark:text-gray-400">{label}</p>
            <p className="text-xs text-slate-400 dark:text-gray-500 mt-1 font-medium">{sublabel}</p>
        </div>
    );
}
