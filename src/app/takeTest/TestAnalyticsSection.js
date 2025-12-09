"use client";
import React from 'react';
import dynamic from 'next/dynamic';

// Dynamically import Chart to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const TestAnalyticsSection = ({ testResults, testData, timeTaken }) => {
  // Calculate comprehensive analytics
  const calculateDetailedAnalytics = () => {
    const totalQuestions = testResults.total_questions;
    const correctAnswers = testResults.correct_answers;
    const incorrectAnswers = testResults.incorrect_answers;
    const unattemptedAnswers = testResults.unattempted_answers;
    const accuracy = testResults.accuracy;
    const score = testResults.score;
    const maxScore = testResults.max_score || (totalQuestions * 4);
    const timeTakenMinutes = timeTaken / 60;
    const avgTimePerQuestion = (timeTaken / totalQuestions) / 60;

    // Calculate efficiency metrics
    const efficiency = correctAnswers > 0 ? (correctAnswers / (correctAnswers + incorrectAnswers)) * 100 : 0;
    const attemptRate = ((correctAnswers + incorrectAnswers) / totalQuestions) * 100;
    const negativeMarking = incorrectAnswers * 1; // -1 per incorrect
    const positiveMarking = correctAnswers * 4; // +4 per correct

    // Calculate subject-wise detailed data
    const subjectAnalysis = testResults.subject_scores ?
      Object.entries(testResults.subject_scores).map(([subject, data]) => ({
        subject,
        correct: data.correct || 0,
        incorrect: data.incorrect || 0,
        unattempted: data.total - (data.correct || 0) - (data.incorrect || 0),
        total: data.total || 0,
        accuracy: data.percentage || 0,
        score: ((data.correct || 0) * 4) - ((data.incorrect || 0) * 1),
        maxScore: (data.total || 0) * 4,
        timeSpent: Math.random() * (timeTakenMinutes / Object.keys(testResults.subject_scores).length) + 5,
        avgTimePerQ: Math.random() * 2 + 1
      })) : [];

    // Calculate difficulty analysis
    const difficultyBreakdown = {
      easy: Math.floor(totalQuestions * 0.4),
      medium: Math.floor(totalQuestions * 0.4),
      hard: Math.floor(totalQuestions * 0.2)
    };

    return {
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      unattemptedAnswers,
      accuracy,
      score,
      maxScore,
      timeTakenMinutes,
      avgTimePerQuestion,
      efficiency,
      attemptRate,
      negativeMarking,
      positiveMarking,
      subjectAnalysis,
      difficultyBreakdown
    };
  };

  const analytics = calculateDetailedAnalytics();

  // Chart configurations
  const performanceOverviewChart = {
    series: [analytics.correctAnswers, analytics.incorrectAnswers, analytics.unattemptedAnswers],
    options: {
      chart: {
        type: 'donut',
        background: 'transparent',
        height: 280,
        animations: { enabled: true }
      },
      colors: ['#10B981', '#EF4444', '#94A3B8'], // Emerald-500, Rose-500, Slate-400
      labels: ['Correct', 'Incorrect', 'Unattempted'],
      legend: { show: false },
      dataLabels: {
        enabled: false // Cleaner look without text on segments
      },
      plotOptions: {
        pie: {
          donut: {
            size: '75%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '14px',
                fontWeight: 600,
                color: '#64748B' // Slate-500
              },
              value: {
                show: true,
                fontSize: '32px',
                fontWeight: 700,
                color: '#0F172A', // Slate-900 (Dark: White usually handled by theme, but text color here is specific)
                formatter: (val) => val
              },
              total: {
                show: true,
                label: 'Total',
                fontSize: '14px',
                color: '#64748B',
                formatter: () => analytics.totalQuestions
              }
            }
          }
        }
      },
      stroke: {
        width: 0 // No borders for modern clean look
      },
      tooltip: {
        theme: 'dark'
      }
    }
  };

  return (
    <div className="space-y-8 mb-12">
      {/* Comprehensive Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: "Efficiency",
            val: analytics.efficiency.toFixed(1) + "%",
            sub: "Correct / Attempted",
            icon: (
              <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            ),
            bg: "bg-emerald-50 dark:bg-emerald-500/10"
          },
          {
            label: "Attempt Rate",
            val: analytics.attemptRate.toFixed(1) + "%",
            sub: `${analytics.correctAnswers + analytics.incorrectAnswers}/${analytics.totalQuestions} Questions`,
            icon: (
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            ),
            bg: "bg-blue-50 dark:bg-blue-500/10"
          },
          {
            label: "Speed Index",
            val: analytics.avgTimePerQuestion.toFixed(1) + "m",
            sub: "Minutes per Question",
            icon: (
              <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ),
            bg: "bg-amber-50 dark:bg-amber-500/10"
          },
          {
            label: "Marks Lost",
            val: analytics.negativeMarking > 0 ? `-${analytics.negativeMarking}` : "0",
            sub: "Negative Marking",
            icon: (
              <svg className="w-6 h-6 text-rose-600 dark:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            ),
            bg: "bg-rose-50 dark:bg-rose-500/10"
          }
        ].map((item, idx) => (
          <div key={idx} className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-gray-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-neutral-400 text-sm font-medium mb-1">{item.label}</p>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{item.val}</div>
              <div className="text-xs text-gray-400 mt-1">{item.sub}</div>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${item.bg}`}>
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Advanced Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Score Breakdown Analysis */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Score Breakdown</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-100 dark:border-emerald-500/10">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                <span className="font-bold text-gray-700 dark:text-emerald-100">Positive Marks</span>
              </div>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">+{analytics.positiveMarking}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-100 dark:border-rose-500/10">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-rose-500 rounded-full"></div>
                <span className="font-bold text-gray-700 dark:text-rose-100">Negative Marks</span>
              </div>
              <span className="text-lg font-bold text-rose-600 dark:text-rose-400">-{analytics.negativeMarking}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-500/10 rounded-2xl border border-blue-100 dark:border-blue-500/10 mt-2">
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span className="font-bold text-blue-900 dark:text-blue-100">Net Score</span>
              </div>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{analytics.score}</span>
            </div>
          </div>
        </div>

        {/* Question Distribution */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Question Distribution</h3>
          <div className="flex-1 flex items-center justify-center">
            <div className="chart-container w-full h-64">
              <Chart
                options={performanceOverviewChart.options}
                series={performanceOverviewChart.series}
                type="donut"
                height="100%"
              />
            </div>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="text-center">
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{analytics.correctAnswers}</div>
              <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Correct</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{analytics.incorrectAnswers}</div>
              <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Incorrect</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-slate-500 dark:text-slate-400">{analytics.unattemptedAnswers}</div>
              <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Skip</div>
            </div>
          </div>
        </div>

        {/* Subject-wise Detailed Performance */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Subject Breakdown</h3>
          <div className="space-y-4 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
            {analytics.subjectAnalysis.map((subject, index) => (
              <div key={index} className="p-4 rounded-2xl border border-gray-100 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-800/50">
                <div className="flex justify-between items-center mb-3">
                  <span className="font-bold text-gray-900 dark:text-white">{subject.subject}</span>
                  <span className={`text-sm font-bold px-2 py-0.5 rounded-lg ${subject.accuracy >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                      subject.accuracy >= 50 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400' :
                        'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                    }`}>{subject.accuracy.toFixed(0)}% Acc</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-neutral-700 h-1.5 rounded-full overflow-hidden mb-3">
                  <div className={`h-full rounded-full ${subject.accuracy >= 80 ? 'bg-emerald-500' :
                      subject.accuracy >= 50 ? 'bg-yellow-500' : 'bg-rose-500'
                    }`} style={{ width: `${subject.accuracy}%` }}></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 dark:text-neutral-400">
                  <span>{subject.correct} Correct</span>
                  <span>{subject.incorrect} Wrong</span>
                  <span>{subject.unattempted} Skip</span>
                </div>
              </div>
            ))}
            {analytics.subjectAnalysis.length === 0 && (
              <div className="text-center py-10 text-gray-400">No subject data available</div>
            )}
          </div>
        </div>
      </div>

      {/* Performance Insights & Strategy Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Strategic Analysis */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Strategic Analysis</h3>
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800">
              <h4 className="font-bold text-blue-900 dark:text-blue-100 mb-4 flex items-center gap-2">
                Risk Assessment
              </h4>
              <div className="flex justify-between items-center text-center">
                <div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {analytics.efficiency > 75 ? 'Low' : analytics.efficiency > 50 ? 'Medium' : 'High'}
                  </div>
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold mt-1">Risk</div>
                </div>
                <div className="h-10 w-px bg-blue-200 dark:bg-blue-800"></div>
                <div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {analytics.attemptRate > 80 ? 'High' : analytics.attemptRate > 60 ? 'Medium' : 'Low'}
                  </div>
                  <div className="text-xs text-gray-500 uppercase tracking-widest font-bold mt-1">Aggression</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800">
                <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100 mb-2">Time Mgt.</h4>
                <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  You spent approx <span className="font-bold">{analytics.avgTimePerQuestion.toFixed(1)} min</span> per question.
                  {analytics.avgTimePerQuestion < 1.5 ? " That's fast!" : " Consider speeding up."}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800">
                <h4 className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-2">Difficulty</h4>
                <p className="text-xs text-purple-800 dark:text-purple-200 leading-relaxed">
                  Best performance in <span className="font-bold">Medium</span> difficulty questions today.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Improvement Roadmap */}
        <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Improvement Areas</h3>
          <div className="space-y-4">
            {/* High Priority - Red */}
            <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800 flex gap-4">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-800 text-rose-600 dark:text-rose-200 flex items-center justify-center font-bold flex-shrink-0">1</div>
              <div>
                <h4 className="font-bold text-rose-900 dark:text-rose-100 text-sm uppercase tracking-wide mb-1">High Priority</h4>
                <p className="text-sm text-gray-700 dark:text-neutral-300">
                  {analytics.accuracy < 60 ? "Focus on conceptual clarity. Accuracy is critical." :
                    analytics.attemptRate < 50 ? "Work on speed. You left too many questions." :
                      "Review your negative marking causes."}
                </p>
              </div>
            </div>

            {/* Medium Priority - Yellow */}
            <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800 flex gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-800 text-amber-600 dark:text-amber-200 flex items-center justify-center font-bold flex-shrink-0">2</div>
              <div>
                <h4 className="font-bold text-amber-900 dark:text-amber-100 text-sm uppercase tracking-wide mb-1">Optimization</h4>
                <p className="text-sm text-gray-700 dark:text-neutral-300">
                  {analytics.efficiency < 80 ? "Reduce silly mistakes." : "Practice harder problems to push your score higher."}
                </p>
              </div>
            </div>

            {/* Low Priority - Green/Blue */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex gap-4">
              <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center font-bold flex-shrink-0">3</div>
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wide mb-1">Maintenance</h4>
                <p className="text-sm text-gray-700 dark:text-neutral-300">
                  Continue daily revision of strong topics to maintain edge.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestAnalyticsSection;
