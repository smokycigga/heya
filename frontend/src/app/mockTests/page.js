"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../components/sidebar";
import { useAuth } from "../../lib/auth";
import dynamic from 'next/dynamic';
import { api } from '../../lib/api_client';
import { API_BASE_URL } from '@/lib/config';

// Dynamically import ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function CreateMockTest() {
  const [selectedSubjects, setSelectedSubjects] = useState({
    Physics: { selected: true, questions: 25, maxQuestions: 50 },
    Chemistry: { selected: true, questions: 25, maxQuestions: 50 },
    Mathematics: { selected: true, questions: 25, maxQuestions: 50 }
  });
  const [difficultyLevel, setDifficultyLevel] = useState('mixed');
  const [testMode, setTestMode] = useState('timed');
  const [duration, setDuration] = useState('1hour');
  const [isLoading, setIsLoading] = useState(false);
  const [testCreated, setTestCreated] = useState(false);
  const [testData, setTestData] = useState(null);
  const { isLoaded, userId } = useAuth();
  const [testId, setTestId] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    if (!userId) {
      router.push("/login");
      return;
    }
  }, [isLoaded, userId, router]);

  // Helper functions
  const getTotalQuestions = () => {
    return Object.values(selectedSubjects).reduce((total, subject) =>
      subject.selected ? total + subject.questions : total, 0
    );
  };

  const getDurationInMinutes = () => {
    switch (duration) {
      case '15min': return 15;
      case '30min': return 30;
      case '1hour': return 60;
      case '3hours': return 180;
      default: return 60;
    }
  };

  const handleSubjectToggle = (subjectName) => {
    setSelectedSubjects(prev => ({
      ...prev,
      [subjectName]: {
        ...prev[subjectName],
        selected: !prev[subjectName].selected,
        questions: !prev[subjectName].selected ? 25 : 0
      }
    }));
  };

  const handleQuestionCountChange = (subjectName, count) => {
    setSelectedSubjects(prev => ({
      ...prev,
      [subjectName]: {
        ...prev[subjectName],
        questions: Math.min(Math.max(5, count), prev[subjectName].maxQuestions)
      }
    }));
  };

  const generateQuestionsForSubject = async (subject, count) => {
    try {
      console.log(`Generating exactly ${count} questions for ${subject}`);

      const data = await api.generateTest({
        subject: subject,
        num_questions: count,
        difficulty: difficultyLevel
      });

      console.log(`✅ Generated ${data.questions?.length || 0} questions for ${subject}`);
      return data.questions || [];
    } catch (error) {
      console.error(`Error generating questions for ${subject}:`, error);
      return [];
    }
  };

  const handleCreateTest = async () => {
    setIsLoading(true);
    console.log('🚀 Starting test creation...');

    try {
      let allQuestions = [];
      const selectedSubjectsList = Object.entries(selectedSubjects)
        .filter(([_, data]) => data.selected)
        .map(([name, data]) => ({ name, count: data.questions }));

      console.log('📋 Selected subjects:', selectedSubjectsList);

      for (const subject of selectedSubjectsList) {
        console.log(`🔄 Generating questions for ${subject.name}...`);
        const questions = await generateQuestionsForSubject(subject.name, subject.count);

        if (questions && questions.length > 0) {
          console.log(`✅ Successfully generated ${questions.length} questions for ${subject.name}`);
          allQuestions = [...allQuestions, ...questions];
        } else {
          console.warn(`⚠️ No questions generated for ${subject.name}`);
        }
      }

      console.log(`📊 Total questions generated: ${allQuestions.length}`);

      if (allQuestions.length === 0) {
        alert('No questions were generated. Please check your internet connection and try again.');
        setIsLoading(false);
        return;
      }

      const testConfig = {
        questions: allQuestions,
        timeLimit: getDurationInMinutes(),
        testType: "custom",
        subjects: selectedSubjectsList.map(s => s.name),
        totalQuestions: allQuestions.length,
        difficultyLevel,
        testMode
      };

      if (userId) {
        // TODO: Implement save-test endpoint in backend
        /*
        const response = await fetch(`${API_BASE_URL}/api/save-test`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            testConfig
          }),
        });

        if (response.ok) {
          const result = await response.json();
          setTestId(result.testId);
          console.log('✅ Test saved successfully with ID:', result.testId);
        }
        */
      }

      setTestData(testConfig);
      setTestCreated(true);
      console.log('🎉 Test creation completed successfully!');
    } catch (error) {
      console.error('❌ Error creating test:', error);
      alert('Failed to create test. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTakeTest = () => {
    localStorage.setItem("currentTest", JSON.stringify({ ...testData, testId }));
    router.push("/takeTest");
  };

  // Chart configurations with distinct colors
  const pieChartOptions = {
    chart: {
      type: 'donut',
      background: 'transparent'
    },
    colors: ['#60A5FA', '#34D399', '#A78BFA'], // Brighter colors for better dark mode visibility: Light Blue, Light Green, Light Purple
    labels: Object.keys(selectedSubjects).filter(key => selectedSubjects[key].selected),
    legend: {
      position: 'bottom',
      fontSize: '14px',
      fontWeight: 600,
      labels: {
        colors: 'hsl(var(--foreground))', // Dynamic color that adapts to theme
        useSeriesColors: false
      },
      markers: {
        width: 12,
        height: 12,
        strokeWidth: 0,
        strokeColor: '#fff',
        fillColors: undefined,
        radius: 12,
        customHTML: undefined,
        onClick: undefined,
        offsetX: 0,
        offsetY: 0
      },
      itemMargin: {
        horizontal: 15,
        vertical: 8
      }
    },
    dataLabels: {
      enabled: true,
      style: {
        fontSize: '16px',
        fontWeight: 'bold',
        colors: ['#FFFFFF'] // White text for better contrast on colored backgrounds
      },
      dropShadow: {
        enabled: true,
        top: 1,
        left: 1,
        blur: 1,
        color: '#000',
        opacity: 0.45
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '60%',
          labels: {
            show: true,
            total: {
              show: true,
              showAlways: true,
              label: 'Total Questions',
              fontSize: '16px',
              fontWeight: 600,
              color: 'hsl(var(--foreground))', // Dynamic color
              formatter: function (w) {
                return w.globals.seriesTotals.reduce((a, b) => a + b, 0);
              }
            }
          }
        }
      }
    },
    theme: {
      mode: 'light' // Will be overridden by CSS variables
    }
  };

  const pieChartSeries = Object.values(selectedSubjects).map(subject =>
    subject.selected ? subject.questions : 0
  );

  const barChartOptions = {
    chart: {
      type: 'bar',
      background: 'transparent',
      toolbar: {
        show: false
      },
      height: 280,
      offsetY: 0,
      offsetX: 0,
      margin: {
        top: 20,
        right: 30,
        bottom: 60,
        left: 30
      }
    },
    colors: ['#60A5FA', '#34D399', '#A78BFA'],
    xaxis: {
      categories: Object.keys(selectedSubjects)
        .filter(key => selectedSubjects[key].selected)
        .map(subject => {
          if (subject === 'Mathematics') return 'Maths';
          if (subject === 'Chemistry') return 'Chemistry';
          if (subject === 'Physics') return 'Physics';
          return subject;
        }),
      labels: {
        style: {
          colors: 'hsl(var(--foreground))',
          fontSize: '13px',
          fontWeight: 600
        },
        rotate: 0,
        offsetY: 0,
        maxHeight: 120,
        trim: false,
        hideOverlappingLabels: false,
        minHeight: 30
      },
      axisBorder: {
        show: true,
        color: 'hsl(var(--border))',
        offsetY: 0
      },
      axisTicks: {
        show: true,
        color: 'hsl(var(--border))',
        offsetY: 0
      }
    },
    yaxis: {
      labels: {
        style: {
          colors: 'hsl(var(--foreground))',
          fontSize: '14px',
          fontWeight: 600
        }
      },
      axisBorder: {
        show: true,
        color: 'hsl(var(--border))'
      }
    },
    grid: {
      borderColor: 'hsl(var(--border))',
      strokeDashArray: 3,
      opacity: 0.3,
      yaxis: {
        lines: {
          show: true
        }
      },
      xaxis: {
        lines: {
          show: false
        }
      }
    },
    dataLabels: {
      enabled: true,
      style: {
        colors: 'hsl(var(--foreground))',
        fontSize: '16px',
        fontWeight: 'bold'
      },
      offsetY: -15
    },
    plotOptions: {
      bar: {
        distributed: true,
        borderRadius: 8,
        columnWidth: '15%',
        dataLabels: {
          position: 'top'
        }
      }
    },
    legend: {
      show: false
    },
    tooltip: {
      enabled: true,
      theme: 'dark',
      style: {
        fontSize: '12px'
      },
      y: {
        formatter: function (val) {
          return val + " questions";
        }
      }
    },
    theme: {
      mode: 'light'
    }
  };

  const barChartSeries = [{
    name: 'Questions',
    data: Object.entries(selectedSubjects)
      .filter(([_, data]) => data.selected)
      .map(([_, data]) => data.questions)
  }];

  // Clean Card Component for consistent styling
  const CleanCard = ({ children, className = "" }) => (
    <div className={`bg-card p-6 md:p-8 rounded-3xl border border-border shadow-[0_2px_10px_rgba(0,0,0,0.02)] ${className}`}>
      {children}
    </div>
  );

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!userId) return null;

  if (testCreated && testData) {
    return (
      <div className="flex min-h-screen bg-background dark:bg-background">
        <Sidebar />
        <main className="flex-1 ml-16 lg:ml-64 p-8 flex items-center justify-center">
          <div className="max-w-xl w-full">
            <CleanCard className="text-center py-12 px-8 border-t-4 border-t-green-500">
              <div className="w-20 h-20 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-3xl font-extrabold text-foreground mb-3">Assessment Ready</h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                We&apos;ve generated a personalized test based on your selection.
              </p>

              <div className="grid grid-cols-2 gap-4 mb-10">
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <span className="block text-2xl font-bold text-foreground">{testData.totalQuestions}</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Questions</span>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <span className="block text-2xl font-bold text-foreground">{testData.timeLimit}</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Minutes</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleTakeTest}
                  className="w-full py-4 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-green-500/20 transition-all transform hover:-translate-y-1"
                >
                  Start Now
                </button>
                <button
                  onClick={() => setTestCreated(false)}
                  className="w-full py-4 bg-white dark:bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-bold transition-all"
                >
                  Configure New
                </button>
              </div>
            </CleanCard>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="flex-1 ml-16 lg:ml-64 p-6 lg:p-12 transition-all duration-300 max-w-[1600px] mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">
            New Assessment
          </h1>
          <p className="text-muted-foreground font-medium text-lg">
            Customize your practice session or full mock exam.
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">

          {/* Main Config Column */}
          <div className="xl:col-span-8 space-y-6">

            {/* Subject Selection */}
            <div className="grid grid-cols-1 gap-4">
              {Object.entries(selectedSubjects).map(([subject, data]) => (
                <div
                  key={subject}
                  className={`group relative p-1 rounded-[2rem] transition-all duration-300 ${data.selected ? 'bg-gradient-to-r from-transparent via-gray-100 to-transparent' : ''}`}
                >
                  <div
                    className={`relative p-6 md:p-8 rounded-[1.8rem] border transition-all duration-200 flex flex-col md:flex-row gap-6 ${data.selected
                      ? 'bg-card border-green-500 shadow-md ring-1 ring-green-500/20'
                      : 'bg-card border-border opacity-70 hover:opacity-100 hover:border-border'
                      }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-5">
                        {/* Variable Icon Backgrounds based on Subject */}
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${!data.selected ? 'bg-gray-100 text-gray-400' :
                          subject === 'Physics' ? 'bg-blue-50 text-blue-600' :
                            subject === 'Chemistry' ? 'bg-purple-50 text-purple-600' :
                              'bg-orange-50 text-orange-600'
                          }`}>
                          {subject === 'Physics' && <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
                          {subject === 'Chemistry' && <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>}
                          {subject === 'Mathematics' && <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>}
                        </div>
                        <div>
                          <h3 className={`text-xl font-bold ${data.selected ? 'text-foreground' : 'text-muted-foreground'}`}>{subject}</h3>
                          <p className="text-sm text-muted-foreground font-medium">Core Subject</p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={data.selected} onChange={() => handleSubjectToggle(subject)} />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                      </label>
                    </div>

                    {data.selected && (
                      <div className="mt-6 md:mt-0 md:ml-auto w-full md:w-1/3 pt-6 md:pt-0 border-t md:border-t-0 md:border-l border-border md:pl-8">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm font-semibold text-muted-foreground">Count</span>
                          <span className="text-sm font-bold text-foreground">{data.questions}</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max={data.maxQuestions}
                          value={data.questions}
                          onChange={(e) => handleQuestionCountChange(subject, parseInt(e.target.value))}
                          className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-green-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Config Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Duration */}
              <CleanCard className="relative overflow-hidden group min-h-[160px]">
                <div className="absolute top-4 right-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity pointer-events-none">
                  <svg className="w-24 h-24 text-orange-500 transform rotate-12" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" /></svg>
                </div>

                <div className="relative z-10 h-full flex flex-col">
                  <div className="flex items-center justify-between mb-auto pb-4">
                    <div>
                      <h3 className="text-xl font-extrabold text-foreground">Duration</h3>
                      <span className="text-xs font-medium text-muted-foreground">Select test length</span>
                    </div>
                    <div className="text-orange-500">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-muted/50 p-1.5 rounded-2xl border border-border">
                    {['15min', '30min', '1hour', '3hours'].map((d) => (
                      <button
                        key={d}
                        onClick={() => setDuration(d)}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${duration === d
                          ? 'bg-foreground text-background shadow-lg shadow-gray-900/10'
                          : 'bg-transparent text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-sm'
                          }`}
                      >
                        {d.replace('min', 'm').replace('hour', 'h').replace('hours', 'hs')}
                      </button>
                    ))}
                  </div>
                </div>
              </CleanCard>

              {/* Difficulty */}
              <CleanCard className="relative overflow-hidden group min-h-[160px]">
                <div className="absolute top-2 right-2 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity pointer-events-none">
                  <svg className="w-28 h-28 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" /></svg>
                </div>

                <div className="relative z-10 h-full flex flex-col">
                  <div className="flex items-center justify-between mb-auto pb-4">
                    <div>
                      <h3 className="text-xl font-extrabold text-foreground">Difficulty</h3>
                      <span className="text-xs font-medium text-muted-foreground">Select intensity</span>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-50 text-green-600">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-1.5">
                    {['Easy', 'Medium', 'Hard', 'Mixed'].map((level) => {
                      const l = level.toLowerCase();
                      const isActive = difficultyLevel === l;
                      return (
                        <button
                          key={level}
                          onClick={() => setDifficultyLevel(l)}
                          className={`flex-1 py-3 text-sm font-bold rounded-xl border transition-all duration-200 ${isActive
                            ? 'bg-green-500 border-green-500 text-white shadow-lg shadow-green-500/20'
                            : 'bg-card border-border text-muted-foreground hover:border-border hover:bg-muted'
                            }`}
                        >
                          {level}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </CleanCard>
            </div>
          </div>

          {/* Right Sidebar - Summary */}
          <div className="xl:col-span-4">
            <div className="sticky top-8">
              <CleanCard className="border-t-4 border-t-green-500 shadow-xl shadow-green-500/5">
                <h3 className="text-xl font-extrabold text-foreground mb-6">Summary</h3>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center pb-4 border-b border-border">
                    <span className="text-muted-foreground font-medium">Total Questions</span>
                    <span className="text-2xl font-bold text-foreground">{getTotalQuestions()}</span>
                  </div>

                  {/* Pie Chart for Subject Distribution */}
                  {getTotalQuestions() > 0 && (
                    <div className="flex items-center justify-center py-2">
                      <Chart
                        options={{
                          chart: {
                            type: 'donut',
                            sparkline: { enabled: false },
                            dropShadow: {
                              enabled: true,
                              enabledOnSeries: undefined,
                              top: 5,
                              left: 0,
                              blur: 3,
                              color: '#000',
                              opacity: 0.1
                            }
                          },
                          labels: Object.entries(selectedSubjects)
                            .filter(([_, d]) => d.selected && d.questions > 0)
                            .map(([subject]) => subject),
                          colors: ['#2563EB', '#7C3AED', '#EA580C'],
                          fill: {
                            type: 'gradient',
                            gradient: {
                              shade: 'light',
                              type: 'diagonal2',
                              shadeIntensity: 0.6,
                              inverseColors: false,
                              opacityFrom: 1,
                              opacityTo: 1,
                              stops: [0, 100]
                            }
                          },
                          legend: {
                            position: 'bottom',
                            fontSize: '13px',
                            fontWeight: 600,
                            labels: { colors: '#374151' },
                            markers: { width: 10, height: 10, radius: 10 },
                            itemMargin: { horizontal: 10, vertical: 5 }
                          },
                          stroke: {
                            show: true,
                            width: 0, // No border for smoother 3D look
                            colors: ['transparent']
                          },
                          plotOptions: {
                            pie: {
                              startAngle: 0,
                              endAngle: 360,
                              expandOnClick: true,
                              donut: {
                                size: '65%', // Thicker donut
                                labels: {
                                  show: true,
                                  name: {
                                    show: true,
                                    fontSize: '14px',
                                    fontWeight: 600,
                                    color: '#6b7280',
                                    offsetY: -5
                                  },
                                  total: {
                                    show: true,
                                    label: 'Questions',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    color: '#9ca3af',
                                    formatter: () => getTotalQuestions()
                                  },
                                  value: {
                                    show: true,
                                    fontSize: '28px',
                                    fontWeight: 800,
                                    color: '#111827',
                                    offsetY: 8,
                                    formatter: (val) => val
                                  }
                                }
                              }
                            }
                          },
                          dataLabels: {
                            enabled: true,
                            formatter: (val, opts) => opts.w.config.series[opts.seriesIndex],
                            style: {
                              fontSize: '14px',
                              fontWeight: '800',
                              colors: ['#000000']
                            },
                            background: { enabled: false },
                            dropShadow: { enabled: false }
                          },
                          tooltip: {
                            enabled: true,
                            y: { formatter: (val) => `${val} questions` },
                            theme: 'light'
                          }
                        }}
                        series={Object.entries(selectedSubjects)
                          .filter(([_, d]) => d.selected && d.questions > 0)
                          .map(([_, d]) => d.questions)}
                        type="donut"
                        width="100%"
                        height={280}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={handleCreateTest}
                  disabled={isLoading || getTotalQuestions() === 0}
                  className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all ${isLoading || getTotalQuestions() === 0
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-green-500 hover:bg-green-600 text-white shadow-green-500/20 hover:-translate-y-1'
                    }`}
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      Create Assessment <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-gray-400 mt-4 font-medium">
                  AI-Powered Generation • Instant Results
                </p>
              </CleanCard>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

