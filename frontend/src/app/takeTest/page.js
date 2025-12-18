"use client";
import React, { useState, useEffect, useCallback } from "react";
import { api } from "../../lib/api_client";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../lib/auth";
import { getApiUrl } from "../../lib/config";
import Sidebar from "../components/sidebar";
import MathRenderer from "../components/MathRenderer";
import GeminiAnalysisDashboard from "./GeminiAnalysisDashboard";
import TestAnalyticsSection from "./TestAnalyticsSection";
import QuestionRenderer from "../components/QuestionRenderer";
import ExitTestModal from "../components/ExitTestModal";
import { TestStateManager } from "../utils/testStateManager";
import ReportCard from "./ReportCard";
import SolutionView from "./SolutionView";

import { Suspense } from "react";

function TakeTestContent() {
  const [testData, setTestData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [testCompleted, setTestCompleted] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [geminiAnalysis, setGeminiAnalysis] = useState(null);
  const [showSolution, setShowSolution] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [markedForReview, setMarkedForReview] = useState({});
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!isLoaded) return;

    if (!userId) {
      router.push("/login");
      return;
    }
  }, [isLoaded, userId, router]);

  // Debug: Log current question structure (safely placed after other useEffects)
  useEffect(() => {
    if (testData?.questions?.[currentQuestionIndex]) {
      const currentQuestion = testData.questions[currentQuestionIndex];
      console.log("🔍 Current Question Debug:", {
        index: currentQuestionIndex,
        hasContent: !!currentQuestion.content,
        hasQuestion: !!currentQuestion.question,
        contentType: typeof currentQuestion.content,
        questionType: typeof currentQuestion.question,
        optionsType: typeof currentQuestion.options,
        optionsIsArray: Array.isArray(currentQuestion.options),
        optionsLength: currentQuestion.options?.length,
        subject: currentQuestion.subject,
        sampleOption: currentQuestion.options?.[0],
      });
    }
  }, [currentQuestionIndex, testData]);

  const handleSubmitTest = useCallback(async () => {
    if (!testData || !testData.questions) {
      console.error("Test data not available");
      return;
    }

    setIsLoading(true);
    try {
      // Format answers for backend
      const formattedAnswers = Object.entries(userAnswers).map(
        ([index, option]) => {
          const q = testData.questions[index];
          return {
            question_id: q.id, // Assuming backend question object has .id
            selected_option: option,
          };
        }
      );

      // Calculate time taken in seconds (default to 0 if inputs are missing)
      const timeLimitSeconds = (testData?.timeLimit || 0) * 60;
      const timeTaken = Math.max(0, timeLimitSeconds - timeLeft);

      const payload = {
        user_id: 1, // Dummy user ID for now
        exam_type: "JEE Main", // Default or get from testData
        answers: formattedAnswers,
        time_taken: timeTaken, // Added: Send time taken in seconds
      };

      const results = await api.submitTest(payload);

      // Transform backend response to match frontend expectations
      // Use local testData for reliable total counts
      const totalQs = testData.questions.length;
      const attemptedCount = results.correct_count + results.incorrect_count;

      const transformedResults = {
        total_questions: totalQs,
        correct_answers: results.correct_count,
        incorrect_answers: results.incorrect_count,
        unattempted_answers: totalQs - attemptedCount,
        score: results.score,
        score_percentage: (results.score / (totalQs * 4)) * 100, // Assuming 4 marks per Q
        max_score: totalQs * 4,
        accuracy:
          attemptedCount > 0
            ? (results.correct_count / attemptedCount) * 100
            : 0,
        subject_scores: results.subject_scores || {},
        details: results.details,
      };

      setTestResults(transformedResults);
      setTestCompleted(true);

      // Save results and questions for future viewing
      if (testData?.testId) {
        TestStateManager.saveTestResults(testData.testId, transformedResults);
        TestStateManager.markTestCompleted(testData.testId);
        // Also save questions for AI analysis on past tests
        localStorage.setItem(
          `testQuestions_${testData.testId}`,
          JSON.stringify(testData.questions)
        );
      }

      // Notify via WebSocket if connected (optional, as we already have results)
    } catch (error) {
      console.error("Error submitting test:", error);
      alert("Error submitting test. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [testData, userAnswers, timeLeft]);

  useEffect(() => {
    if (isLoaded && userId) {
      try {
        // Check if viewing past results from Recent Activity
        const viewMode = searchParams.get("view");
        if (viewMode === "results") {
          const viewTestData = localStorage.getItem("viewTestResults");
          if (viewTestData) {
            const parsedViewData = JSON.parse(viewTestData);
            setTestData({
              testId: parsedViewData.testId,
              questions: parsedViewData.questions || [],
              timeLimit: Math.round((parsedViewData.timeTaken || 0) / 60) || 60,
            });
            setTestResults(parsedViewData.results);
            setTestCompleted(true);
            setUserAnswers(parsedViewData.results?.user_answers || {});
            setTimeLeft(0); // No time left, test is complete
            // Clean up after loading
            localStorage.removeItem("viewTestResults");
            return;
          }
        }

        const storedTest = localStorage.getItem("currentTest");
        if (storedTest) {
          const parsedTest = JSON.parse(storedTest);

          if (!parsedTest.questions || parsedTest.questions.length === 0) {
            alert("Error: Test has no questions. Please create a new test.");
            router.push("/mockTests");
            return;
          }

          // Check if options are in old format (objects instead of strings)
          const firstQuestion = parsedTest.questions[0];
          if (
            firstQuestion &&
            firstQuestion.options &&
            firstQuestion.options.length > 0
          ) {
            const firstOption = firstQuestion.options[0];
            if (
              typeof firstOption === "object" &&
              firstOption.content !== undefined
            ) {
              // Old format detected - clear localStorage and redirect
              console.log("Old test format detected, clearing cache...");
              localStorage.removeItem("currentTest");
              alert("Test format updated. Please generate a new test.");
              router.push("/mockTests");
              return;
            }
          }

          // Check if this test is already completed
          if (
            parsedTest.completed ||
            (parsedTest.testId &&
              TestStateManager.isTestCompleted(parsedTest.testId))
          ) {
            // Test already completed, show results
            const savedResults = TestStateManager.getTestResults(
              parsedTest.testId
            );
            if (savedResults) {
              setTestData(parsedTest);
              setTestCompleted(true);
              setTestResults(savedResults);
              // Load any saved analysis
              const analysisData = localStorage.getItem(
                `geminiAnalysis_${parsedTest.testId}`
              );
              if (analysisData) {
                setGeminiAnalysis(JSON.parse(analysisData));
              }
            } else {
              // No saved results, redirect back
              router.push("/mockTests");
            }
          } else {
            // Fresh test, start normally
            setTestData(parsedTest);
            setTimeLeft(parsedTest.timeLimit * 60);
          }
        } else if (viewMode !== "results") {
          router.push("/mockTests");
        }
      } catch (error) {
        console.error("Error loading test data:", error);
        alert("Error loading test data. Please create a new test.");
        router.push("/mockTests");
      }
    }
  }, [router, isLoaded, userId, searchParams]);

  useEffect(() => {
    if (timeLeft > 0 && !testCompleted && testData) {
      if (timeLeft === 300) {
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 5000);
      }

      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !testCompleted && testData) {
      handleSubmitTest();
    }
  }, [timeLeft, testCompleted, testData, handleSubmitTest]);

  // Handle browser back button and exit confirmation
  useEffect(() => {
    if (!testCompleted && testData) {
      const handleBeforeUnload = (e) => {
        e.preventDefault();
        e.returnValue = "";
      };

      const handlePopState = (e) => {
        e.preventDefault();
        setShowExitModal(true);
        // Push the current state back to prevent navigation
        window.history.pushState(null, "", window.location.pathname);
      };

      // Add event listeners
      window.addEventListener("beforeunload", handleBeforeUnload);
      window.addEventListener("popstate", handlePopState);

      // Push initial state to handle back button
      window.history.pushState(null, "", window.location.pathname);

      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
        window.removeEventListener("popstate", handlePopState);
      };
    }
  }, [testCompleted, testData]);

  // Handle exit confirmation
  const handleExitTest = () => {
    localStorage.removeItem("currentTest");
    router.push("/mockTests");
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleAnswerSelect = (questionIndex, answer) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionIndex]: answer,
    }));
  };

  const toggleMarkForReview = (questionIndex) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [questionIndex]: !prev[questionIndex],
    }));
  };

  const generateGeminiAnalysis = async (
    testResults,
    userId,
    retryCount = 0
  ) => {
    const maxRetries = 2;

    try {
      setLoadingAnalysis(true);

      // Create detailed mistakes array from available data
      const detailedMistakes = [];

      // Try to build mistakes from userAnswers if available
      if (userAnswers && testData?.questions) {
        testData.questions.forEach((question, index) => {
          const userAnswer = userAnswers[index];
          if (userAnswer && userAnswer !== question.correct_answer) {
            detailedMistakes.push({
              question_number: index + 1,
              question_topic: question.topic || "Unknown Topic",
              subject: question.subject || "Unknown Subject",
              chapter: question.chapter || "Unknown Chapter",
              user_answer: userAnswer,
              correct_answer: question.correct_answer,
              mistake_type: "Incorrect Answer",
            });
          }
        });
      }

      const analysisData = {
        user_id: userId,
        test_results: testResults,
        subject_performance: testResults.subject_scores || {},
        test_questions: testData?.questions || [],
        user_answers: userAnswers,
        detailed_mistakes: detailedMistakes,
        intelligence_insights: {
          time_taken: testData?.timeLimit * 60 - timeLeft,
          time_per_question:
            (testData?.timeLimit * 60 - timeLeft) /
            Math.max(testResults.total_questions, 1),
          subjects_tested: Object.keys(testResults.subject_scores || {}),
          difficulty_distribution:
            testData?.questions?.reduce((acc, q) => {
              const diff = q.difficulty || "medium";
              acc[diff] = (acc[diff] || 0) + 1;
              return acc;
            }, {}) || {},
        },
      };

      const response = await fetch(`${getApiUrl()}/api/gemini-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(analysisData),
      });

      if (response.ok) {
        const analysisResult = await response.json();
        if (
          analysisResult.success &&
          analysisResult.analysis &&
          typeof analysisResult.analysis === "object"
        ) {
          // Check if this is a fallback analysis
          const isAIGenerated =
            analysisResult.analysis.analysis_metadata?.ai_model !==
            "fallback-comprehensive";

          const analysisData = {
            ...analysisResult.analysis,
            _isAIGenerated: isAIGenerated,
            _retryAttempt: retryCount,
          };

          setGeminiAnalysis(analysisData);

          // Save analysis to localStorage for later retrieval
          if (testData?.testId) {
            localStorage.setItem(
              `geminiAnalysis_${testData.testId}`,
              JSON.stringify(analysisData)
            );
          }

          // If it's a fallback and we haven't exceeded retries, try again after a delay
          if (!isAIGenerated && retryCount < maxRetries) {
            setTimeout(() => {
              console.log(
                `Retrying Gemini analysis (attempt ${retryCount + 1}/${maxRetries})`
              );
              generateGeminiAnalysis(testResults, userId, retryCount + 1);
            }, 5000); // Retry after 5 seconds
          }
        } else {
          throw new Error("Invalid analysis structure received");
        }
      } else {
        const errorText = await response.text();

        // If it's a server error and we haven't exceeded retries, try again
        if (response.status >= 500 && retryCount < maxRetries) {
          console.log(
            `Server error, retrying in 3 seconds (attempt ${retryCount + 1}/${maxRetries})`
          );
          setTimeout(() => {
            generateGeminiAnalysis(testResults, userId, retryCount + 1);
          }, 3000);
          return;
        }

        throw new Error(`Analysis generation failed: ${errorText}`);
      }
    } catch (error) {
      console.error("Error generating Gemini analysis:", error);

      // Create comprehensive fallback analysis
      const fallbackAnalysis = {
        overall_performance: {
          summary: `You scored ${testResults.correct_answers}/${testResults.total_questions} (${testResults.accuracy}%) in this test. Our AI analysis system is currently processing your detailed insights and will be available shortly.`,
          score_percentage: testResults.accuracy || 0,
          performance_level:
            testResults.accuracy >= 80
              ? "Excellent"
              : testResults.accuracy >= 60
                ? "Good"
                : "Needs Improvement",
          total_questions: testResults.total_questions || 0,
          correct_answers: testResults.correct_answers || 0,
          incorrect_answers: testResults.incorrect_answers || 0,
          unattempted_answers: testResults.unattempted_answers || 0,
          rank_estimate: "Analysis in progress",
        },
        subject_analysis: {},
        error_analysis: {
          total_errors: testResults.incorrect_answers || 0,
          error_patterns: [
            {
              pattern_type: "Analysis in Progress",
              frequency: testResults.incorrect_answers || 0,
              description:
                "Detailed error pattern analysis is being generated by our AI system",
              fix_strategy:
                "Comprehensive recommendations will be available shortly",
            },
          ],
          critical_mistakes: detailedMistakes
            .slice(0, 5)
            .map((mistake, index) => ({
              question_number: mistake.question_number,
              question_topic: mistake.question_topic,
              subject: mistake.subject,
              chapter: mistake.chapter,
              mistake_type: mistake.mistake_type,
              correct_approach: "Detailed solution approach will be provided",
              why_wrong: "AI analysis in progress",
              practice_recommendation: `Practice more problems on ${mistake.question_topic}`,
            })),
          improvement_priority: [
            "Conceptual understanding",
            "Problem-solving accuracy",
            "Time management",
          ],
        },
        strengths_analysis: [
          `Successfully completed ${testResults.total_questions} questions`,
          `Achieved ${testResults.accuracy}% accuracy`,
          "Consistent performance across the test",
        ],
        improvement_areas: [
          "Review incorrect answers for targeted improvement",
          "Focus on weak subject areas",
          "Practice time management strategies",
        ],
        time_analysis: {
          total_time_spent: `${testData?.timeLimit * 60 - timeLeft} seconds`,
          average_time_per_question: `${((testData?.timeLimit * 60 - timeLeft) / Math.max(testResults.total_questions, 1)).toFixed(1)} seconds`,
          efficiency_insights: [
            "Time management analysis in progress",
            "Detailed timing insights will be available shortly",
            "Focus on maintaining steady pace across all questions",
          ],
        },
        personalized_recommendations: {
          immediate_actions: [
            "Review all incorrect answers carefully",
            "Identify common mistake patterns",
            "Practice similar question types",
          ],
          study_plan: {
            daily_schedule: {
              morning_session: {
                duration: "60 minutes",
                focus: "Concept revision",
                activities: ["Review theory", "Solve practice problems"],
                target: "Strengthen weak areas",
              },
              afternoon_session: {
                duration: "90 minutes",
                focus: "Problem solving",
                activities: ["Timed practice", "Mock tests"],
                target: "Improve speed and accuracy",
              },
              evening_session: {
                duration: "45 minutes",
                focus: "Review and analysis",
                activities: ["Analyze mistakes", "Plan next day"],
                target: "Continuous improvement",
              },
            },
          },
        },
        motivational_insights: {
          positive_highlights: [
            `Successfully completed a ${testResults.total_questions}-question test`,
            `Achieved ${testResults.accuracy}% accuracy`,
          ],
          progress_indicators: [
            "Consistent performance across subjects",
            "Good test-taking endurance",
          ],
          encouragement_message: `Your ${testResults.accuracy}% score shows solid preparation. Our AI system is analyzing your performance patterns to provide personalized recommendations. Keep practicing consistently!`,
          success_tips: [
            "Review mistakes immediately after each test",
            "Practice regularly with timed sessions",
            "Focus on understanding concepts, not just memorizing",
          ],
        },
        next_steps: {
          immediate_review: [
            {
              topic: "Incorrect answers analysis",
              subject: "All subjects",
              priority: "High",
              estimated_time: "30 minutes",
              resources: ["Test solutions", "Concept notes"],
            },
          ],
          practice_recommendations: [
            {
              type: "Topic-wise practice",
              focus: "Weak areas identified",
              difficulty: "Medium",
              duration: "45 minutes daily",
              frequency: "Daily",
              success_metric: "Improved accuracy in similar questions",
            },
          ],
        },
        analysis_metadata: {
          generated_at: new Date().toISOString(),
          ai_model: "fallback-comprehensive",
          analysis_version: "2.0",
          note: "This is a comprehensive fallback analysis. Detailed AI-powered insights will be available once our system processes your test data.",
        },
      };

      // Generate subject analysis from test data
      if (testData?.questions) {
        const subjects = {};
        testData.questions.forEach((question, index) => {
          const subject = question.subject || "Unknown";
          if (!subjects[subject]) {
            subjects[subject] = { total: 0, correct: 0 };
          }
          subjects[subject].total++;

          const userAnswer = userAnswers[index];
          if (
            userAnswer &&
            userAnswer.toUpperCase() === question.correct_answer?.toUpperCase()
          ) {
            subjects[subject].correct++;
          }
        });

        Object.entries(subjects).forEach(([subject, data]) => {
          const accuracy = (data.correct / data.total) * 100;
          fallbackAnalysis.subject_analysis[subject] = {
            accuracy_percentage: accuracy,
            total_questions: data.total,
            correct_answers: data.correct,
            attempted_questions: data.total,
            key_insights: [
              `Scored ${data.correct}/${data.total} in ${subject}`,
              `Accuracy: ${accuracy.toFixed(1)}%`,
              "Detailed analysis will be available shortly",
            ],
            improvement_areas: [
              "Review fundamental concepts",
              "Practice more problems",
            ],
            specific_recommendations: [
              `Focus on ${subject} problem-solving techniques`,
              "Strengthen conceptual understanding",
            ],
          };
        });
      }

      setGeminiAnalysis(fallbackAnalysis);

      // Save fallback analysis to localStorage
      if (testData?.testId) {
        localStorage.setItem(
          `geminiAnalysis_${testData.testId}`,
          JSON.stringify(fallbackAnalysis)
        );
      }
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const getSubjectStats = () => {
    if (!testResults || !testData) return {};

    // Use subject_scores from backend response if available
    if (testResults.subject_scores) {
      const subjectStats = {};
      Object.keys(testResults.subject_scores).forEach((subject) => {
        const subjectData = testResults.subject_scores[subject];
        subjectStats[subject] = {
          total: subjectData.total || 0,
          correct: subjectData.correct || 0,
          percentage: (subjectData.percentage || 0).toFixed(1),
        };
      });
      return subjectStats;
    }

    // Fallback: calculate from questions if subject_scores not available
    const subjectStats = {};
    const subjects = [...new Set(testData.questions.map((q) => q.subject))];

    subjects.forEach((subject) => {
      const subjectQuestions = testData.questions.filter(
        (q) => q.subject === subject
      );
      // Since we don't have individual question results, use overall accuracy
      const estimatedCorrect = Math.round(
        (subjectQuestions.length * (testResults.accuracy || 0)) / 100
      );

      subjectStats[subject] = {
        total: subjectQuestions.length,
        correct: estimatedCorrect,
        percentage: (testResults.accuracy || 0).toFixed(1),
      };
    });
    return subjectStats;
  };

  if (!isLoaded || !testData) {
    return (
      <div className="min-h-screen bg-[#0F1115] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-700 border-t-[#00C853] rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-[#00C853] font-medium">
            Loading Bodh.ai Test...
          </div>
        </div>
      </div>
    );
  }

  if (testCompleted && testResults) {
    if (showSolution) {
      return (
        <SolutionView
          testData={testData}
          userAnswers={userAnswers}
          testResults={testResults}
          onExit={() => setShowSolution(false)}
        />
      );
    }

    return (
      <ReportCard
        testResults={testResults}
        testData={testData}
        timeTaken={testData.timeLimit * 60 - timeLeft}
        onReattempt={() => {
          // Create new test session with same questions
          const newSession = {
            ...testData,
            testId: `reattempt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            completed: false,
          };
          localStorage.setItem("currentTest", JSON.stringify(newSession));
          localStorage.removeItem("viewTestResults");
          window.location.reload();
        }}
        onViewSolution={() => setShowSolution(true)}
        onBack={() => router.push("/mockTests")}
      />
    );
  }

  const currentQuestion = testData.questions[currentQuestionIndex];
  const answeredCount = Object.keys(userAnswers).length;
  const unattemptedCount = testData.questions.length - answeredCount;

  // MathRenderer is now imported from components

  // Get subject-wise question counts with proper ordering
  const getSubjectCounts = () => {
    const subjects = {};
    const subjectOrder = ["Physics", "Chemistry", "Mathematics", "Biology"]; // Define preferred order

    testData.questions.forEach((q, index) => {
      const subject = q.subject || "Unknown";
      if (!subjects[subject]) {
        subjects[subject] = { total: 0, answered: 0, questions: [] };
      }
      subjects[subject].total++;
      subjects[subject].questions.push(index);
      if (userAnswers.hasOwnProperty(index)) {
        subjects[subject].answered++;
      }
    });

    // Sort subjects according to preferred order
    const orderedSubjects = {};
    subjectOrder.forEach((subject) => {
      if (subjects[subject]) {
        orderedSubjects[subject] = subjects[subject];
      }
    });

    // Add any remaining subjects that weren't in the preferred order
    Object.keys(subjects).forEach((subject) => {
      if (!orderedSubjects[subject]) {
        orderedSubjects[subject] = subjects[subject];
      }
    });

    return orderedSubjects;
  };

  const subjectCounts = getSubjectCounts();

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Top Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-6">
          <button
            onClick={() => setShowExitModal(true)}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-medium"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back
          </button>

          <div className="h-6 w-px bg-slate-200"></div>

          <div className="flex items-center gap-2">
            <img
              src="/Bodh_Main_Full.png"
              alt="Bodh.ai Logo"
              className="h-8 w-auto object-contain"
            />
          </div>

          <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

          {/* Subject Tabs - Header */}
          <div className="hidden md:flex gap-1">
            {Object.entries(subjectCounts).map(([subject, data]) => {
              const isActive =
                testData.questions[currentQuestionIndex].subject === subject;
              return (
                <button
                  key={subject}
                  onClick={() => {
                    // Find first question of this subject
                    const firstQIndex = testData.questions.findIndex(
                      (q) => q.subject === subject
                    );
                    if (firstQIndex !== -1)
                      setCurrentQuestionIndex(firstQIndex);
                  }}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${isActive
                      ? "text-emerald-700 bg-emerald-50 border border-emerald-200 shadow-sm font-bold"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-slate-200 shadow-sm">
            <svg
              className="w-5 h-5 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span
              className={`text-lg font-mono font-medium ${timeLeft <= 300 ? "text-red-500 animate-pulse" : "text-slate-700"}`}
            >
              {formatTime(timeLeft)}
            </span>
          </div>

          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-6 py-2 bg-[#00C853] hover:bg-[#00A142] text-white rounded-lg font-semibold transition-colors shadow-lg shadow-[#00C853]/20"
          >
            Submit
          </button>
        </div>
      </header>

      {/* Warning Toast */}
      {showWarning && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 px-6 py-3 rounded-xl shadow-2xl backdrop-blur-md font-bold flex items-center gap-3">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>Time Warning: Less than 5 minutes remaining!</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - Question Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
          {/* Question Header */}
          <div className="px-8 py-6 pb-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold text-slate-800">
                  Q{currentQuestionIndex + 1}
                </h2>
                <div className="h-6 w-px bg-slate-200"></div>
                <span className="text-slate-500 font-medium">
                  {currentQuestion.subject}
                </span>
                {currentQuestion.topic && (
                  <span className="px-3 py-1 bg-white text-slate-500 text-xs rounded-full border border-slate-200 shadow-sm">
                    {currentQuestion.topic}
                  </span>
                )}
              </div>
              <div className="text-sm text-slate-500 font-medium">
                Question {currentQuestionIndex + 1} of{" "}
                {testData.questions.length}
              </div>
            </div>
          </div>

          {/* Scrollable Question Content */}
          <div className="flex-1 overflow-y-auto px-8 py-4 custom-scrollbar">
            {/* Question Card */}
            <div className="bg-white dark:bg-[#1e293b] text-gray-900 dark:text-white rounded-xl p-8 min-h-[400px] shadow-sm border border-transparent dark:border-gray-700">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#00C853] text-white flex items-center justify-center font-bold text-sm">
                    {currentQuestionIndex + 1}
                  </div>
                  <span className="font-semibold text-gray-700 dark:text-gray-200">
                    {currentQuestion.subject}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">
                    +4
                  </span>
                  <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded">
                    -1
                  </span>
                </div>
              </div>

              <div className="prose max-w-none mb-8 text-lg text-gray-800 dark:text-gray-200 dark:prose-invert">
                <QuestionRenderer
                  question={currentQuestion}
                  questionIndex={currentQuestionIndex}
                  userAnswer={userAnswers[currentQuestionIndex]}
                  onAnswerChange={handleAnswerSelect}
                  isReviewMode={false}
                  onlyQuestion={true} // Special prop to render only question text if supported, otherwise renders full
                />
              </div>

              {/* Options Section - Custom Render to match white card look */}
              <div className="space-y-4">
                {currentQuestion.options.map((option, idx) => {
                  // Normalize option data
                  const optionId =
                    option.identifier ||
                    option.id ||
                    String.fromCharCode(65 + idx);
                  const optionContent =
                    typeof option === "object"
                      ? option.content || option.text || ""
                      : option;
                  const isSelected =
                    userAnswers[currentQuestionIndex] === optionId ||
                    userAnswers[currentQuestionIndex] === option; // Handle both ID and whole option tracking if needed, though ID is preferred

                  // NOTE: userAnswers state seems to store the whole option object/string in some cases or just ID?
                  // In QuestionRenderer it was storing 'optionId'.
                  // Let's check handleAnswerSelect implementation in this file.
                  // It receives 'answer'. The custom onClick below calls handleAnswerSelect(currentQuestionIndex, option).
                  // So it stores the whole 'option' (string or object).
                  // This matches the isSelected logic: userAnswers[currentQuestionIndex] === option.
                  // BUT, if we want to be robust, we should probably stick to what the previous logic did.
                  // However, let's ensure we display text correctly.

                  return (
                    <div
                      key={idx}
                      onClick={() =>
                        handleAnswerSelect(currentQuestionIndex, option)
                      }
                      className={`
                                    w-full p-4 rounded-xl border-2 flex items-center gap-4 cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-700/50
                                    ${isSelected
                          ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/30 dark:border-indigo-500"
                          : "border-gray-200 dark:border-gray-700 dark:bg-gray-800/50"
                        }
                                `}
                    >
                      <div
                        className={`
                                    w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0
                                    ${isSelected ? "border-indigo-600 bg-indigo-600 dark:border-indigo-500 dark:bg-indigo-500" : "border-gray-300 dark:border-gray-600"}
                                `}
                      >
                        {isSelected && (
                          <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                        )}
                      </div>
                      <div className="text-gray-700 dark:text-gray-200 font-medium text-lg">
                        <MathRenderer text={optionContent} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Control Bar */}
          <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            <div className="flex gap-4">
              <button
                onClick={() =>
                  setUserAnswers((prev) => {
                    const newAnswers = { ...prev };
                    delete newAnswers[currentQuestionIndex];
                    return newAnswers;
                  })
                }
                className="px-6 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors font-medium"
              >
                Clear Response
              </button>
              <button
                onClick={() => toggleMarkForReview(currentQuestionIndex)}
                className={`px-6 py-2.5 rounded-lg border transition-colors font-medium flex items-center gap-2 ${markedForReview[currentQuestionIndex]
                    ? "border-indigo-500/50 text-indigo-600 bg-indigo-50"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                  />
                </svg>
                {markedForReview[currentQuestionIndex]
                  ? "Unmark Review"
                  : "Mark for Review"}
              </button>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() =>
                  setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))
                }
                disabled={currentQuestionIndex === 0}
                className="px-8 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white font-medium transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCurrentQuestionIndex((prev) =>
                    Math.min(testData.questions.length - 1, prev + 1)
                  )
                }
                className="px-8 py-2.5 rounded-lg bg-[#00C853] hover:bg-[#00A142] text-white font-bold shadow-lg shadow-[#00C853]/20 transition-all hover:translate-y-[-1px]"
              >
                Save & Next
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Question Palette */}
        <div className="w-[400px] bg-white border-l border-slate-200 flex flex-col shrink-0 z-30 shadow-xl">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-slate-200 bg-slate-50/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                  {/* Placeholder for user avatar */}
                  <span className="text-slate-500 font-bold">U</span>
                </div>
                <div>
                  <div className="text-slate-900 font-bold">Candidate</div>
                  <div className="text-xs text-slate-500">Standard User</div>
                </div>
              </div>
            </div>

            {/* Legend Grid - Compact */}
            <div className="grid grid-cols-2 gap-y-3 gap-x-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#00C853] rounded-sm"></div>
                <span className="text-xs text-slate-500">Answered</span>
                <span className="text-xs font-bold text-slate-900 ml-auto">
                  {answeredCount}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-rose-500 rounded-sm"></div>
                <span className="text-xs text-slate-500">Not Answered</span>
                <span className="text-xs font-bold text-slate-900 ml-auto">
                  {testData.questions.length -
                    answeredCount -
                    Object.values(markedForReview).filter(Boolean).length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-slate-100 border border-slate-300 rounded-sm"></div>
                <span className="text-xs text-slate-500">Not Visited</span>
                <span className="text-xs font-bold text-slate-900 ml-auto">
                  0
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
                <span className="text-xs text-slate-500">Marked</span>
                <span className="text-xs font-bold text-slate-900 ml-auto">
                  {Object.values(markedForReview).filter(Boolean).length}
                </span>
              </div>
            </div>
          </div>

          {/* Scrollable Palette */}
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-8">
            {Object.entries(subjectCounts).map(([subject, data]) => (
              <div
                key={subject}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm"
              >
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${subject === "Physics"
                          ? "bg-blue-500"
                          : subject === "Chemistry"
                            ? "bg-purple-500"
                            : subject === "Mathematics"
                              ? "bg-orange-500"
                              : "bg-gray-500"
                        }`}
                    ></span>
                    <span className="font-bold text-sm text-slate-700">
                      {subject}
                    </span>
                  </div>
                  <span className="text-xs px-2 py-0.5 bg-white rounded text-slate-500 border border-slate-200">
                    {data.questions.length} Qs
                  </span>
                </div>
                <div className="p-4 grid grid-cols-5 gap-3">
                  {data.questions.map((qIndex) => {
                    const isAnswered = userAnswers.hasOwnProperty(qIndex);
                    const isMarked = markedForReview[qIndex];
                    const isCurrent = currentQuestionIndex === qIndex;
                    const isNotVisited = false; // logic for visited tracking can be added

                    let bgClass =
                      "bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100"; // Default Not Visited/Skipped

                    if (isCurrent) {
                      bgClass =
                        "bg-indigo-600 text-white border-indigo-500 shadow-md scale-110 z-10 ring-2 ring-indigo-100";
                    } else if (isMarked && isAnswered) {
                      bgClass =
                        "bg-indigo-50 text-indigo-600 border-indigo-200 relative after:content-[''] after:absolute after:top-1 after:right-1 after:w-1.5 after:h-1.5 after:bg-green-500 after:rounded-full";
                    } else if (isMarked) {
                      bgClass =
                        "bg-indigo-50 text-indigo-600 border-indigo-200";
                    } else if (isAnswered) {
                      bgClass =
                        "bg-[#00C853] text-white border-green-600 shadow-sm";
                    } else {
                      bgClass = "bg-rose-50 text-rose-500 border-rose-100"; // Not Answered but Visited (assuming all visible are visited for now or handle logic)
                    }

                    return (
                      <button
                        key={qIndex}
                        onClick={() => setCurrentQuestionIndex(qIndex)}
                        className={`
                                        h-10 w-full rounded-lg text-sm font-bold border transition-all
                                        flex items-center justify-center
                                        ${bgClass}
                                    `}
                      >
                        {qIndex + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Submit Section Sidebar Footer */}
          <div className="p-4 border-t border-slate-200 bg-white">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-xs text-slate-500 uppercase font-semibold">
                Attempted
              </span>
              <div className="text-lg font-bold text-slate-800">
                {Object.keys(userAnswers).length}{" "}
                <span className="text-xs text-slate-400 font-normal">
                  / {testData.questions.length}
                </span>
              </div>
            </div>
            <button
              onClick={() => setShowSubmitModal(true)}
              className="w-full py-2.5 bg-[#00C853] hover:bg-[#00A142] text-white font-bold rounded-xl shadow-lg shadow-[#00C853]/20 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Submit Test</span>
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 border border-slate-200 shadow-2xl relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-32 h-32 bg-[#00C853]/5 rounded-full blur-3xl"></div>

            <div className="relative text-center">
              {/* Close button */}
              <button
                onClick={() => setShowSubmitModal(false)}
                className="absolute -top-2 -right-2 p-2 text-slate-400 hover:text-slate-600 transition-colors bg-slate-100 rounded-full hover:bg-slate-200"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>

              {/* Icon */}
              <div className="w-20 h-20 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-100 shadow-inner">
                <svg
                  className="w-10 h-10 text-emerald-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>

              {/* Title */}
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                Ready to Submit?
              </h3>
              <p className="text-slate-500 mb-8 px-4 text-sm">
                You have answered{" "}
                <span className="text-slate-900 font-bold">
                  {Object.keys(userAnswers).length}
                </span>{" "}
                out of{" "}
                <span className="text-slate-900 font-bold">
                  {testData.questions.length}
                </span>{" "}
                questions.
              </p>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setShowSubmitModal(false);
                    handleSubmitTest();
                  }}
                  disabled={isLoading}
                  className="w-full py-3.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    "Yes, Submit Assessment"
                  )}
                </button>

                <button
                  onClick={() => setShowSubmitModal(false)}
                  className="w-full py-3.5 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl font-bold transition-colors"
                >
                  Return to Test
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Exit Test Modal */}
      <ExitTestModal
        isOpen={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirmExit={handleExitTest}
      />
    </div>
  );
}

export default function TakeTest() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0F1115] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-700 border-t-[#00C853] rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-[#00C853] font-medium">
            Loading...
          </div>
        </div>
      </div>
    }>
      <TakeTestContent />
    </Suspense>
  );
}
