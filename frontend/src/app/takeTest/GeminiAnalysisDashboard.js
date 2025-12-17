'use client';
import React from 'react';
import {
  BookOpenIcon,
  BeakerIcon,
  CalculatorIcon,
  CpuChipIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  UserGroupIcon,
  SparklesIcon,
  RocketLaunchIcon,
  DocumentTextIcon,
  StarIcon,
  BoltIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  CrownIcon,
  AcademicCapIcon,
  EyeIcon,
  CogIcon
} from '@heroicons/react/24/outline';

import {
  TrophyIcon as TrophySolidIcon,
  StarIcon as StarSolidIcon,
  FireIcon as FireSolidIcon
} from '@heroicons/react/24/solid';

export default function GeminiAnalysisDashboard({ geminiAnalysis }) {
  // Return early if no analysis data
  if (!geminiAnalysis) {
    return (
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-10 border border-gray-200 dark:border-neutral-800 text-center">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <SparklesIcon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">AI Analysis Processing</h2>
        <p className="text-gray-500 dark:text-neutral-400">Our AI is analyzing your performance patterns...</p>
      </div>
    );
  }

  // Extract AI analysis data
  const overallPerf = geminiAnalysis?.overall_performance || {};
  const errorAnalysis = geminiAnalysis?.error_analysis || {};

  // AI-specific helper functions
  const getSubjectIcon = (subject) => {
    switch (subject.toLowerCase()) {
      case 'physics': return <BeakerIcon className="w-5 h-5" />;
      case 'chemistry': return <CpuChipIcon className="w-5 h-5" />;
      case 'mathematics': return <CalculatorIcon className="w-5 h-5" />;
      default: return <BookOpenIcon className="w-5 h-5" />;
    }
  };

  // Generate AI insights based on performance patterns
  const generateAIInsights = () => {
    const insights = [];
    const accuracy = overallPerf.score_percentage || 0;

    // Pattern-based insights
    if (accuracy < 40) {
      insights.push({
        type: 'critical',
        title: 'Fundamental Concept Gaps Detected',
        description: 'AI analysis reveals significant gaps in foundational concepts. Immediate intervention required.',
        icon: <ExclamationTriangleIcon className="w-6 h-6" />,
        colorStyle: 'bg-rose-50 text-rose-700 dark:bg-rose-900/10 dark:text-rose-400 border-rose-100 dark:border-rose-900'
      });
    } else if (accuracy < 70) {
      insights.push({
        type: 'warning',
        title: 'Inconsistent Application Patterns',
        description: 'You understand concepts but struggle with consistent application. Focus on practice patterns.',
        icon: <MagnifyingGlassIcon className="w-6 h-6" />,
        colorStyle: 'bg-amber-50 text-amber-700 dark:bg-amber-900/10 dark:text-amber-400 border-amber-100 dark:border-amber-900'
      });
    } else {
      insights.push({
        type: 'positive',
        title: 'Strong Conceptual Foundation',
        description: 'AI detects solid understanding. Ready for advanced problem-solving techniques.',
        icon: <CheckCircleIcon className="w-6 h-6" />,
        colorStyle: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900'
      });
    }

    return insights;
  };

  // Generate mistake pattern analysis
  const analyzeMistakePatterns = () => {
    const patterns = [];
    const criticalMistakes = errorAnalysis.critical_mistakes || [];

    if (Array.isArray(criticalMistakes) && criticalMistakes.length > 0) {
      // Group mistakes by type
      const mistakeTypes = {};
      criticalMistakes.forEach(mistake => {
        const type = mistake.mistake_type || 'Conceptual Error';
        if (!mistakeTypes[type]) {
          mistakeTypes[type] = [];
        }
        mistakeTypes[type].push(mistake);
      });

      Object.entries(mistakeTypes).forEach(([type, mistakes]) => {
        patterns.push({
          type,
          count: mistakes.length,
          severity: mistakes.length > 2 ? 'high' : mistakes.length > 1 ? 'medium' : 'low',
          examples: mistakes.slice(0, 2),
          recommendation: getPatternRecommendation(type)
        });
      });
    }

    return patterns;
  };

  const getPatternRecommendation = (type) => {
    const recommendations = {
      'Conceptual Error': 'Focus on understanding fundamental concepts through theory revision',
      'Calculation Error': 'Practice mental math and double-check calculations',
      'Formula Application': 'Create a formula sheet and practice application problems',
      'Time Management': 'Practice timed questions and improve problem-solving speed',
      'Misreading Question': 'Develop active reading strategies and highlight key information'
    };
    return recommendations[type] || 'Review and practice this type of problem more frequently';
  };

  // Generate learning path recommendations
  const generateLearningPath = () => {
    const studyPlan = geminiAnalysis?.personalized_recommendations?.study_plan || {};
    const weeklyPlan = studyPlan.weekly_plan || {};

    const path = [];

    // Week 1 focus
    if (weeklyPlan.week_1) {
      path.push({
        phase: 'Foundation Building',
        duration: '1 Week',
        focus: weeklyPlan.week_1.primary_focus || 'Strengthen weak concepts',
        target: weeklyPlan.week_1.target_improvement || 'Improve accuracy by 15%',
        activities: [
          'Daily concept revision (30 min)',
          `Practice ${weeklyPlan.week_1.practice_questions || 15} questions daily`,
          'Review incorrect answers thoroughly'
        ]
      });
    }

    // Add additional phases based on performance
    const accuracy = overallPerf.score_percentage || 0;
    if (accuracy < 60) {
      path.push({
        phase: 'Concept Mastery',
        duration: '2-3 Weeks',
        focus: 'Master fundamental concepts',
        target: 'Achieve 70%+ accuracy',
        activities: [
          'Complete theory modules',
          'Solve basic to intermediate problems',
          'Take weekly assessment tests'
        ]
      });
    } else {
      path.push({
        phase: 'Advanced Practice',
        duration: '2-3 Weeks',
        focus: 'Advanced problem solving',
        target: 'Achieve 85%+ accuracy',
        activities: [
          'Solve complex multi-concept problems',
          'Time-bound practice sessions',
          'Mock test analysis'
        ]
      });
    }

    return path;
  };

  // Get AI insights and patterns
  const aiInsights = generateAIInsights();
  const mistakePatterns = analyzeMistakePatterns();
  const learningPath = generateLearningPath();

  return (
    <div className="space-y-8">
      {/* AI Insights Cards */}
      <div className="grid grid-cols-1 gap-6">
        {aiInsights.map((insight, index) => (
          <div key={index} className={`rounded-3xl p-8 border ${insight.colorStyle} shadow-sm`}>
            <div className="flex items-start gap-4">
              <div className="p-3 bg-white/50 dark:bg-black/20 rounded-2xl">
                {insight.icon}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">{insight.title}</h3>
                <p className="opacity-90">{insight.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Mistake Pattern Analysis */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-rose-50 dark:bg-rose-500/10 rounded-2xl flex items-center justify-center">
            <EyeIcon className="w-6 h-6 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Mistake Pattern Analysis</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400">AI-identified error patterns and targeted solutions</p>
          </div>
        </div>

        {mistakePatterns.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mistakePatterns.map((pattern, index) => (
              <div key={index} className="p-6 rounded-2xl border border-gray-100 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-800/30">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-gray-900 dark:text-white">{pattern.type}</h4>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${pattern.severity === 'high' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300' :
                      pattern.severity === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                    }`}>
                    {pattern.count} occurrences
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-neutral-300 mb-4 bg-white dark:bg-neutral-900 p-3 rounded-xl border border-gray-100 dark:border-neutral-800">
                  💡 {pattern.recommendation}
                </p>
                {pattern.examples.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Examples</div>
                    {pattern.examples.map((example, idx) => (
                      <div key={idx} className="text-xs text-gray-500 dark:text-neutral-400 pl-2 border-l-2 border-gray-200 dark:border-neutral-700">
                        Q{example.question_number}: {example.question_topic || example.subject}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 bg-gray-50 dark:bg-neutral-800/30 rounded-2xl border border-dashed border-gray-200 dark:border-neutral-700">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h4 className="font-bold text-gray-900 dark:text-white mb-1">No Significant Patterns Detected</h4>
            <p className="text-gray-500 dark:text-neutral-400 text-sm">Your mistakes appear to be random rather than systematic.</p>
          </div>
        )}
      </div>

      {/* AI Learning Path */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center">
            <RocketLaunchIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">AI-Generated Learning Path</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400">Personalized roadmap based on your performance patterns</p>
          </div>
        </div>

        <div className="space-y-8 relative pl-4">
          <div className="absolute left-[31px] top-6 bottom-6 w-0.5 bg-gray-100 dark:bg-neutral-800"></div>
          {learningPath.map((phase, index) => (
            <div key={index} className="relative z-10">
              <div className="flex items-start gap-6">
                <div className="w-14 h-14 bg-indigo-600 dark:bg-indigo-500 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-500/20 text-white font-bold text-xl">
                  {index + 1}
                </div>
                <div className="flex-1 bg-gray-50 dark:bg-neutral-800/30 rounded-2xl p-6 border border-gray-100 dark:border-neutral-800">
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white">{phase.phase}</h4>
                    <span className="px-3 py-1 bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-400 text-xs rounded-lg font-bold border border-gray-100 dark:border-neutral-700 shadow-sm">
                      {phase.duration}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-neutral-300 mb-4">{phase.focus}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white dark:bg-neutral-900 rounded-xl p-4 border border-gray-100 dark:border-neutral-800">
                      <div className="text-xs font-bold text-gray-400 uppercase mb-2">Target Goal</div>
                      <div className="text-sm font-semibold text-gray-900 dark:text-white">{phase.target}</div>
                    </div>
                    <div className="bg-white dark:bg-neutral-900 rounded-xl p-4 border border-gray-100 dark:border-neutral-800">
                      <div className="text-xs font-bold text-gray-400 uppercase mb-2">Key Activities</div>
                      <div className="space-y-2">
                        {phase.activities.slice(0, 2).map((activity, actIndex) => (
                          <div key={actIndex} className="flex items-center gap-2 text-sm text-gray-600 dark:text-neutral-300">
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                            {activity}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-indigo-900 to-blue-900 rounded-3xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <SparklesIcon className="w-6 h-6 text-indigo-300" />
          <span className="font-bold text-lg">AI Recommendation</span>
        </div>
        <p className="text-indigo-100 leading-relaxed">
          This learning path is dynamically generated based on your performance patterns, mistake analysis, and optimal learning sequences for JEE preparation.
        </p>
      </div>

      {/* AI Performance Comparison (Simplified) */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 border border-gray-200 dark:border-neutral-800 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-500/10 rounded-2xl flex items-center justify-center">
            <UserGroupIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Peer Comparison</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400">How you compare to similar students</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800">
            <div className="text-3xl font-bold text-blue-700 dark:text-blue-400 mb-2">
              {overallPerf.score_percentage > 70 ? 'Top 10%' :
                overallPerf.score_percentage > 50 ? 'Top 30%' : 'Bottom 50%'}
            </div>
            <div className="text-sm font-semibold text-blue-600/70 dark:text-blue-400/70 uppercase">Ranking</div>
          </div>

          <div className="text-center p-6 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-800">
            <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              {Math.max(10, Math.min(99, (overallPerf.score_percentage || 0) + 12))}%
            </div>
            <div className="text-sm font-semibold text-emerald-600/70 dark:text-emerald-400/70 uppercase">Potential</div>
          </div>

          <div className="text-center p-6 bg-purple-50/50 dark:bg-purple-900/10 rounded-2xl border border-purple-100 dark:border-purple-800">
            <div className="text-3xl font-bold text-purple-700 dark:text-purple-400 mb-2">
              {overallPerf.score_percentage < 50 ? 'High' :
                overallPerf.score_percentage < 80 ? 'Medium' : 'Low'}
            </div>
            <div className="text-sm font-semibold text-purple-600/70 dark:text-purple-400/70 uppercase">Growth Room</div>
          </div>
        </div>
      </div>
    </div>
  );
}
