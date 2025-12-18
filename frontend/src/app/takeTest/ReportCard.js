"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { getApiUrl } from '../../lib/config';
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
    TbMoodEmpty,
    TbChartPie,
    TbChartBar
} from 'react-icons/tb';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function ReportCard({ testResults, testData, timeTaken, onReattempt, onViewSolution, onBack }) {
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

                const response = await fetch(`${getApiUrl()}/coaching/analyze-test`, {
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
                        console.error('AI analysis failed:', data.error || 'Unknown error');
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
    const normalizedDetails = testResults.details || [];

    const subjectScores = distinctSubjects.map(sub => {
        // Calculate raw marks for the subject
        // Iterate through questions of this subject
        const subQs = testData.questions.filter(q => q.subject === sub);
        let marks = 0;

        subQs.forEach(q => {
            // Find detail
            const detail = normalizedDetails.find(d => d.question_id === q.id);
            if (detail) {
                if (detail.is_correct) {
                    marks += 4;
                } else {
                    // Check if attempted (user_answer is distinct from null/undefined/empty)
                    // If user_answer is 0 (first option), it is still attempted.
                    const isAttempted = detail.user_answer !== null && detail.user_answer !== undefined && detail.user_answer !== "";
                    if (isAttempted) {
                        marks -= 1;
                    }
                    // Else: Skipped -> 0 marks (no change)
                }
            }
        });
        return marks;
    });

    const subjectColors = ['#2962FF', '#00C853', '#FF6D00', '#AA00FF'];

    const subjectOptions = {
        chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Inter, sans-serif', background: 'transparent' },
        colors: subjectColors,
        plotOptions: {
            bar: {
                borderRadius: 6,
                columnWidth: '45%',
                distributed: true,
                dataLabels: {
                    position: 'top'
                }
            }
        },
        xaxis: {
            categories: distinctSubjects,
            labels: { style: { fontSize: '12px', fontWeight: 600, colors: '#94A3B8' } },
            axisBorder: { show: false },
            axisTicks: { show: false }
        },
        yaxis: {
            show: true,
            labels: { style: { colors: '#94A3B8' } }
        },
        grid: { show: true, strokeDashArray: 4, yaxis: { lines: { show: true } }, borderColor: '#334155' },
        dataLabels: {
            enabled: true,
            formatter: (val) => `${val}`, // Show marks
            style: { fontSize: '11px', fontWeight: 'bold' },
            offsetY: -20,
        },
        legend: { show: false },
        theme: { mode: 'dark' },
        tooltip: {
            y: {
                formatter: (val) => `${val} Marks`
            }
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F1115] flex flex-col font-sans text-slate-800 dark:text-gray-200">
            {/* Top Navigation Bar */}
            <div className="bg-white dark:bg-[#181A1F] sticky top-0 z-30 border-b border-slate-200 dark:border-[#2A2D35] px-6 py-4 shadow-sm">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button onClick={onBack} className="p-2 hover:bg-slate-100 dark:hover:bg-[#2A2D35] rounded-full transition-colors text-slate-500 dark:text-gray-400">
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

            <main className="flex-1 max-w-6xl mx-auto w-full p-6 lg:p-10 space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Test Report</h1>
                        <p className="text-slate-500 mt-1">Detailed analysis of your performance</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={onReattempt}
                            className="px-6 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors bg-white shadow-sm"
                        >
                            Reattempt Test
                        </button>
                        <button
                            onClick={onViewSolution}
                            className="px-6 py-2.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-semibold shadow-lg shadow-green-500/20 transition-all flex items-center gap-2"
                        >
                            <TbBook2 size={20} />
                            Review Solutions
                        </button>
                    </div>
                </div>

                {/* Primary Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Score Card - Clean & Minimal */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16 blur-2xl opacity-50"></div>

                        <div className="relative z-10">
                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Score</span>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="text-6xl font-black text-slate-900 tracking-tight">{score}</span>
                                <span className="text-xl text-slate-400 font-medium">/{maxScore > 1 ? maxScore : 0}</span>
                            </div>
                        </div>

                        <div className="mt-6 relative z-10">
                            <div className="flex items-center gap-3 mb-3">
                                <div className={`px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-100 flex items-center gap-1.5`}>
                                    {React.createElement(gradeIcon, { size: 14 })}
                                    {gradeText}
                                </div>
                                <span className="text-sm text-slate-500 font-medium">
                                    {validPercentage}% Score
                                </span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2">
                                <div
                                    className="bg-[#22c55e] h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${Math.max(validPercentage, 0)}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Overview */}
                    <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            Icon={TbTargetArrow}
                            label="Accuracy"
                            value={`${accuracy}%`}
                            sublabel="Efficiency"
                            iconColor="text-emerald-600"
                            iconBg="bg-emerald-50"
                            delay={0}
                        />
                        <StatCard
                            Icon={TbClockHour4}
                            label="Time Taken"
                            value={`${(timeTaken / 60).toFixed(1)}m`}
                            sublabel="Duration"
                            iconColor="text-blue-600"
                            iconBg="bg-blue-50"
                            delay={1}
                        />
                        <StatCard
                            Icon={TbFilePencil}
                            label="Attempted"
                            value={attempted}
                            sublabel="Questions"
                            iconColor="text-violet-600"
                            iconBg="bg-violet-50"
                            delay={2}
                        />
                        <StatCard
                            Icon={TbCircleX}
                            label="Incorrect"
                            value={testResults.incorrect_answers || 0}
                            sublabel="Mistakes"
                            iconColor="text-rose-600"
                            iconBg="bg-rose-50"
                            delay={3}
                        />
                    </div>
                </div>


                {/* Analytical Charts Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Question Distribution</h3>
                                <p className="text-sm text-slate-500">Attempt breakdown</p>
                            </div>
                            <div className="p-2 bg-slate-50 rounded-lg text-slate-400">
                                <TbChartPie size={20} />
                            </div>
                        </div>
                        <div className="flex justify-center -ml-4 pb-2">
                            <Chart options={donutOptions} series={donutSeries} type="donut" width={340} height={280} />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Subject Performance</h3>
                                <p className="text-sm text-slate-500">Marks per subject</p>
                            </div>
                            <div className="p-2 bg-slate-50 rounded-lg text-slate-400">
                                <TbChartBar size={20} />
                            </div>
                        </div>
                        <div className="flex-1 min-h-[220px]">
                            <Chart options={subjectOptions} series={[{ name: 'Marks', data: subjectScores }]} type="bar" height="100%" />
                        </div>
                        <div className="mt-8 pt-6 border-t border-slate-50 flex flex-wrap gap-x-6 gap-y-3 justify-center">
                            {distinctSubjects.map((sub, i) => (
                                <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className={`w-2 h-2 rounded-full shadow-sm`} style={{ backgroundColor: subjectColors[i % subjectColors.length] }}></div>
                                    <span className="text-xs font-bold text-slate-600">{sub}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* AI Coaching Section - Powered by Amazon Nova */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="p-6 border-b border-slate-100 bg-white">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                <TbSparkles size={24} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-xl">
                                    AI Study Coach
                                </h3>
                                <p className="text-slate-500 text-sm mt-0.5">Personalized guidance based on your performance</p>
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
                            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                <p className="text-lg text-slate-700 font-medium leading-relaxed">
                                    {coachingAdvice.greeting || "Great effort on completing the test!"}
                                </p>
                                {coachingAdvice.performance_analysis && (
                                    <p className="text-slate-500 mt-2 text-sm leading-relaxed">
                                        {coachingAdvice.performance_analysis}
                                    </p>
                                )}
                            </div>

                            {/* Analytics Row 1: Error Patterns + Marks Lost */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Error Pattern Analysis */}
                                {coachingAdvice.error_patterns && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                                                <TbAlertCircle size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">Mistake Patterns</h4>
                                        </div>
                                        <div className="space-y-4">
                                            {Object.entries(coachingAdvice.error_patterns).map(([key, value]) => {
                                                const percentageVal = parseInt(String(value).replace('%', '')) || 0;
                                                return (
                                                    <div key={key} className="space-y-1.5">
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-slate-600 capitalize font-medium">{key.replace(/_/g, ' ')}</span>
                                                            <span className="font-bold text-slate-900">{percentageVal}%</span>
                                                        </div>
                                                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${percentageVal > 30 ? 'bg-rose-500' : percentageVal > 20 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                                style={{ width: `${percentageVal}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Marks Lost Analysis */}
                                {coachingAdvice.marks_lost_analysis && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                                                <TbAlertCircle size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">Marks Lost Analysis</h4>
                                        </div>

                                        <div className="mb-6 p-4 bg-orange-50 rounded-xl border border-orange-100">
                                            <p className="text-3xl font-bold text-orange-600 mb-1">~{coachingAdvice.marks_lost_analysis.total_lost}</p>
                                            <p className="text-slate-600 text-sm font-medium">Marks lost due to {coachingAdvice.marks_lost_analysis.primary_reason?.toLowerCase()}</p>
                                        </div>

                                        <div className="space-y-2">
                                            {(coachingAdvice.marks_lost_analysis.by_topic || coachingAdvice.marks_lost_analysis.by_subject)?.map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center text-sm p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                                                    <span className="font-medium text-slate-700">{item.topic || item.subject}</span>
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-orange-600 font-bold">-{item.marks_lost}</span>
                                                        {item.suggestion && (
                                                            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 max-w-[120px] truncate" title={item.suggestion}>{item.suggestion}</span>
                                                        )}
                                                        {item.fixable_in && (
                                                            <span className="text-xs text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">Fix in {item.fixable_in}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Analytics Row 2: Progress Forecast + Daily Targets */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Progress Forecast */}
                                {coachingAdvice.progress_forecast && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                                <TbTrendingUp size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">Projected Score</h4>
                                        </div>
                                        <div className="grid grid-cols-3 gap-4 mb-6">
                                            <div className="text-center p-4 bg-slate-50 rounded-xl border border-slate-100">
                                                <p className="text-xs text-slate-500 mb-1 font-medium">Current</p>
                                                <p className="text-2xl font-bold text-slate-900">{parseInt(String(coachingAdvice.progress_forecast.current_accuracy).replace('%', ''))}%</p>
                                            </div>
                                            <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-100">
                                                <p className="text-xs text-blue-600 mb-1 font-medium">10 Days</p>
                                                <p className="text-2xl font-bold text-blue-700">{parseInt(String(coachingAdvice.progress_forecast.projected_10_day).replace('%', ''))}%</p>
                                            </div>
                                            <div className="text-center p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                                <p className="text-xs text-emerald-600 mb-1 font-medium">30 Days</p>
                                                <p className="text-2xl font-bold text-emerald-700">{parseInt(String(coachingAdvice.progress_forecast.projected_30_day).replace('%', ''))}%</p>
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-400 italic text-center px-4">{coachingAdvice.progress_forecast.conditions}</p>
                                    </div>
                                )}

                                {/* Daily Targets */}
                                {coachingAdvice.daily_targets && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col">
                                        <div className="flex items-center justify-between mb-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                                    <TbTargetArrow size={20} />
                                                </div>
                                                <h4 className="font-bold text-slate-800">Today&apos;s Mission</h4>
                                            </div>
                                            <div className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-100">
                                                {coachingAdvice.daily_targets.questions} Qs Goal
                                            </div>
                                        </div>

                                        <p className="text-slate-600 text-sm mb-6 italic">&quot;{coachingAdvice.daily_targets.focus_message}&quot;</p>

                                        <div className="space-y-3 mb-6 flex-1">
                                            {coachingAdvice.daily_targets.breakdown?.map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-lg border border-slate-100">
                                                    <span className="text-slate-700 font-medium">{item.topic} <span className="text-slate-400 font-normal">({item.count} Qs)</span></span>
                                                    <span className="text-emerald-600 font-bold text-xs">Target: {parseInt(String(item.target_accuracy).replace('%', ''))}%</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-slate-500 text-xs font-medium">
                                            <TbClockHour4 size={14} className="text-slate-400" />
                                            Target Time: {coachingAdvice.daily_targets.time_minutes} mins
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Confidence Detector + Time Insight */}
                            {/* Confidence Detector + Time Insight */}
                            {(coachingAdvice.confidence_detector || coachingAdvice.time_accuracy_insight) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {coachingAdvice.confidence_detector && (
                                        <div className={`rounded-2xl p-6 border shadow-sm ${coachingAdvice.confidence_detector.status === 'overconfident'
                                            ? 'bg-amber-50 border-amber-100'
                                            : coachingAdvice.confidence_detector.status === 'underconfident'
                                                ? 'bg-blue-50 border-blue-100'
                                                : 'bg-emerald-50 border-emerald-100'
                                            }`}>
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${coachingAdvice.confidence_detector.status === 'overconfident'
                                                    ? 'bg-white text-amber-600 shadow-sm'
                                                    : coachingAdvice.confidence_detector.status === 'underconfident'
                                                        ? 'bg-white text-blue-600 shadow-sm'
                                                        : 'bg-white text-emerald-600 shadow-sm'
                                                    }`}>
                                                    {coachingAdvice.confidence_detector.status === 'overconfident' ? <TbAlertCircle size={22} /> :
                                                        coachingAdvice.confidence_detector.status === 'underconfident' ? <TbMoodEmpty size={22} /> : <TbMoodSmile size={22} />}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-slate-800 capitalize">{coachingAdvice.confidence_detector.status}</h4>
                                                </div>
                                            </div>
                                            <p className="text-sm text-slate-700 mb-4 leading-relaxed">{coachingAdvice.confidence_detector.reason}</p>
                                            <div className="bg-white/80 rounded-lg p-3 text-sm font-medium text-slate-800 flex gap-2 items-start border border-black/5">
                                                <TbBulb className="shrink-0 mt-0.5 text-amber-500" size={16} />
                                                <span>{coachingAdvice.confidence_detector.recommendation}</span>
                                            </div>
                                        </div>
                                    )}
                                    {coachingAdvice.time_accuracy_insight && (
                                        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                                    <TbClockHour4 size={20} />
                                                </div>
                                                <h4 className="font-bold text-slate-800">Speed vs Concept</h4>
                                            </div>
                                            <p className="text-slate-600 leading-relaxed">{coachingAdvice.time_accuracy_insight}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Recommended Resources */}
                            {coachingAdvice.recommended_resources?.length > 0 && (
                                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                            <TbBook2 size={20} />
                                        </div>
                                        <h4 className="font-bold text-slate-800">Instant Fix Resources</h4>
                                    </div>
                                    <div className="space-y-4">
                                        {coachingAdvice.recommended_resources.map((res, idx) => (
                                            <div key={idx} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                                                <p className="font-bold text-slate-800 mb-3 text-sm flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                                    {res.topic}
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                    <a
                                                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(res.video)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 text-xs bg-white p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer group"
                                                    >
                                                        <TbVideo className="text-red-500 shrink-0 group-hover:scale-110 transition-transform" size={14} />
                                                        <span className="truncate underline-offset-2 hover:underline" title={`Watch: ${res.video}`}>{res.video}</span>
                                                    </a>
                                                    <div className="flex items-center gap-2 text-xs bg-white p-2.5 rounded-lg border border-slate-200 text-slate-600">
                                                        <TbBook2 className="text-blue-500 shrink-0" size={14} />
                                                        <span className="truncate" title={res.book}>{res.book}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs bg-white p-2.5 rounded-lg border border-slate-200 text-slate-600">
                                                        <TbPencil className="text-emerald-500 shrink-0" size={14} />
                                                        <span className="truncate" title={res.practice}>{res.practice}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Immediate Action */}
                                {coachingAdvice.immediate_action && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                                                <TbRocket size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">Immediate Action Required</h4>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="bg-orange-50 rounded-xl p-4 border border-orange-100">
                                                <p className="font-semibold text-slate-800 mb-1">{coachingAdvice.immediate_action.topic_to_revise}</p>
                                                <p className="text-sm text-slate-600">{coachingAdvice.immediate_action.why}</p>
                                            </div>
                                            {coachingAdvice.immediate_action.resource && (
                                                <p className="text-sm text-slate-500">
                                                    <span className="font-medium text-slate-700">Resource:</span> {coachingAdvice.immediate_action.resource}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Focus Areas */}
                                {(coachingAdvice.focus_topics?.length > 0 || coachingAdvice.weak_topics_this_test?.length > 0 || coachingAdvice.weak_topic_advice) && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                                <TbBulb size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">
                                                {coachingAdvice.weak_topics_this_test ? 'Weak Topics (This Test)' : 'Focus Areas'}
                                            </h4>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap gap-2">
                                                {coachingAdvice.weak_topics_this_test?.slice(0, 4).map((topic, idx) => (
                                                    <div key={idx} className="px-3 py-1.5 rounded-md bg-rose-50 text-rose-700 border border-rose-100 text-sm font-medium">
                                                        {topic}
                                                    </div>
                                                ))}
                                                {!coachingAdvice.weak_topics_this_test && coachingAdvice.focus_topics?.slice(0, 4).map((item, idx) => (
                                                    <div key={idx} className={`px-3 py-1.5 rounded-md border text-sm font-medium ${item.priority === 'critical' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                                        item.priority === 'high' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                                            'bg-blue-50 text-blue-700 border-blue-100'
                                                        }`}>
                                                        {item.topic} <span className="opacity-60 font-normal">({item.subject})</span>
                                                    </div>
                                                ))}
                                            </div>
                                            {coachingAdvice.weak_topic_advice && (
                                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                                    <p className="text-sm text-slate-600 mb-2"><span className="font-medium text-slate-900">Why:</span> {coachingAdvice.weak_topic_advice.why_struggling}</p>
                                                    <p className="text-sm text-slate-600"><span className="font-medium text-slate-900">Tip:</span> {coachingAdvice.weak_topic_advice.study_tip}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* 3-Day Study Plan */}
                                {coachingAdvice.study_plan?.length > 0 && (
                                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                                <TbBrain size={20} />
                                            </div>
                                            <h4 className="font-bold text-slate-800">3-Day Action Plan</h4>
                                        </div>
                                        <div className="space-y-4">
                                            {coachingAdvice.study_plan.map((step, idx) => (
                                                <div key={idx} className="flex items-start gap-4">
                                                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{idx + 1}</div>
                                                    <p className="text-sm text-slate-600 leading-relaxed pt-0.5">{step}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Motivation & Next Focus */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                {coachingAdvice.motivation && (
                                    <div className="flex-1 bg-indigo-50 rounded-2xl p-5 border border-indigo-100 text-indigo-900">
                                        <div className="flex items-center gap-2 mb-2">
                                            <TbRocket className="text-indigo-600" size={20} />
                                            <span className="font-semibold text-sm uppercase tracking-wider text-indigo-600">Motivation</span>
                                        </div>
                                        <p className="text-lg font-medium leading-relaxed">
                                            {coachingAdvice.motivation}
                                        </p>
                                    </div>
                                )}
                                {coachingAdvice.next_focus && (
                                    <div className="flex-1 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-2 mb-2">
                                            <TbTargetArrow className="text-blue-600" size={20} />
                                            <span className="font-semibold text-sm uppercase tracking-wider text-slate-500">Next Session Focus</span>
                                        </div>
                                        <p className="text-slate-700 font-medium">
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
        <div className={`flex flex-col p-5 rounded-2xl border border-slate-200 shadow-sm bg-white hover:shadow-md transition-all duration-200`}>
            <div className={`w-10 h-10 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center mb-4`}>
                <Icon size={20} />
            </div>
            <div className="mb-1">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">{value}</span>
            </div>
            <p className="text-sm font-semibold text-slate-700">{label}</p>
            <p className="text-xs text-slate-500 mt-0.5">{sublabel}</p>
        </div>
    );
}
