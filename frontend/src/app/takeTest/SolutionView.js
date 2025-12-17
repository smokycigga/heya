import React, { useState, useEffect, useRef } from 'react';
import MathRenderer from '../components/MathRenderer';
import { getApiUrl } from '../../lib/config';

export default function SolutionView({ testData, userAnswers, testResults, onExit }) {
    // Chat State for Level 7
    const [chatOpen, setChatOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputMsg, setInputMsg] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const messagesEndRef = useRef(null);

    // Initialize voices
    useEffect(() => {
        const loadVoices = () => {
            const voices = window.speechSynthesis.getVoices();
            // Just trigger a re-render or ensure voices are loaded
        };
        window.speechSynthesis.onvoiceschanged = loadVoices;
        loadVoices();

        return () => {
            window.speechSynthesis.cancel();
        }
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages, chatOpen]);

    const handleSendMessage = async () => {
        if (!inputMsg.trim()) return;

        const userMsg = inputMsg;
        setInputMsg('');
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setIsTyping(true);

        try {
            const res = await fetch(`${getApiUrl()}/api/tutor/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: 1, // dummy
                    question_context: {
                        content: currentQuestion.content || currentQuestion.question,
                        solution: currentQuestion.solution || "No specific solution provided, derive from options.",
                        subject: currentQuestion.subject,
                        topic: currentQuestion.topic || "Unknown"
                    },
                    chat_history: messages,
                    user_message: userMsg
                })
            });

            if (res.ok) {
                const data = await res.json();
                const tutorResponse = data.response;
                setMessages(prev => [...prev, { role: 'assistant', content: tutorResponse }]);

                // Level 7: Socratic Tutor Speaks
                if (!isMuted) {
                    window.speechSynthesis.cancel(); // Stop previous
                    const utterance = new SpeechSynthesisUtterance(tutorResponse);
                    utterance.rate = 1.1;
                    const voices = window.speechSynthesis.getVoices();
                    const tutorVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha') || v.lang.startsWith('en'));
                    if (tutorVoice) utterance.voice = tutorVoice;
                    window.speechSynthesis.speak(utterance);
                }
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsTyping(false);
        }
    };

    // Generate sections...
    // Generate sections based on Subject + Type
    const generateSections = () => {
        const sections = {};
        const sectionOrder = [];

        testData.questions.forEach((q, index) => {
            const typeLabel = q.type === 'numerical' || q.type === 'integer' ? 'Numerical' : 'Single Correct';
            const sectionName = `${q.subject} ${typeLabel}`;

            if (!sections[sectionName]) {
                sections[sectionName] = [];
                sectionOrder.push(sectionName);
            }
            sections[sectionName].push({ ...q, originalIndex: index });
        });

        return { sections, sectionOrder };
    };

    const { sections, sectionOrder } = generateSections();
    const [activeSection, setActiveSection] = useState(sectionOrder[0]);
    const [currentQuestionInSection, setCurrentQuestionInSection] = useState(0);

    // Get the actual question object
    const questionsInSection = sections[activeSection] || [];
    const currentQuestion = questionsInSection[currentQuestionInSection];
    const originalIndex = currentQuestion?.originalIndex;

    // Helper to get user's answer index
    const getUserAnswerIndex = () => {
        if (!currentQuestion) return -1;

        const questionDetail = testResults?.details?.find(d => d.question_id === currentQuestion.id);
        if (questionDetail?.user_option_index !== undefined && questionDetail?.user_option_index >= 0) {
            return questionDetail.user_option_index;
        }

        const userAnswer = userAnswers[originalIndex];
        if (userAnswer === undefined) return -1;

        const options = currentQuestion.options || [];
        const letterMap = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3 };

        // Try letter match
        if (letterMap[userAnswer] !== undefined) {
            return letterMap[userAnswer];
        }

        // Try direct match
        const directMatchIdx = options.findIndex(opt => {
            const optContent = typeof opt === 'object' ? (opt.content || opt.text || opt.identifier) : opt;
            return optContent === userAnswer || opt === userAnswer;
        });

        if (directMatchIdx >= 0) return directMatchIdx;

        return -1;
    };

    // Helper to get correct answer index - ROBUST VERSION
    const getCorrectAnswerIndex = () => {
        if (!currentQuestion) return -1;

        const options = currentQuestion.options || [];
        const letterMap = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3, '1': 0, '2': 1, '3': 2, '4': 3 };

        // First try to get from testResults.details
        const questionDetail = testResults?.details?.find(d => d.question_id === currentQuestion.id);
        if (questionDetail?.correct_option_index !== undefined && questionDetail?.correct_option_index >= 0) {
            return questionDetail.correct_option_index;
        }

        // Try multiple possible field names for correct answer
        const possibleAnswerFields = [
            currentQuestion.correct_answer,
            currentQuestion.correct_option,
            currentQuestion.answer,
            currentQuestion.correctAnswer,
            currentQuestion.correctOption
        ];

        for (const correctAnsRaw of possibleAnswerFields) {
            if (!correctAnsRaw) continue;

            const trimmedAns = String(correctAnsRaw).trim();

            // Check if it's a direct index (0, 1, 2, 3)
            if (['0', '1', '2', '3'].includes(trimmedAns)) {
                return parseInt(trimmedAns);
            }

            // Check if it's a letter (A, B, C, D)
            if (letterMap[trimmedAns] !== undefined) {
                return letterMap[trimmedAns];
            }

            // Check if first character is a letter
            if (trimmedAns.length > 0 && letterMap[trimmedAns[0]] !== undefined) {
                return letterMap[trimmedAns[0]];
            }
        }

        // Try to extract from "correct answer is..." or "option X" pattern
        const correctAnsRaw = currentQuestion.correct_answer || currentQuestion.solution || '';
        const patterns = [
            /correct answer is[:\s]*([A-Da-d])/i,
            /answer[:\s]*([A-Da-d])/i,
            /option[:\s]*([A-Da-d])/i,
            /\(([A-Da-d])\)/,
        ];

        for (const pattern of patterns) {
            const match = correctAnsRaw.match(pattern);
            if (match && letterMap[match[1]] !== undefined) {
                return letterMap[match[1]];
            }
        }

        // Last resort: Try to match content with options
        const normalize = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\\\\/g, '\\').replace(/\\/g, '').replace(/\s+/g, '').replace(/\$/g, '').toLowerCase().trim();

        for (const field of possibleAnswerFields) {
            if (!field) continue;
            const normCorrect = normalize(String(field));
            if (!normCorrect) continue;

            const idx = options.findIndex(opt => {
                const optContent = typeof opt === 'object' ? (opt.content || opt.text || opt.identifier) : opt;
                const normOpt = normalize(optContent);
                return normOpt && (normOpt === normCorrect || normCorrect.includes(normOpt) || normOpt.includes(normCorrect));
            });

            if (idx >= 0) return idx;
        }

        // Check if any option has an "isCorrect" flag
        const correctIdx = options.findIndex(opt =>
            typeof opt === 'object' && (opt.isCorrect === true || opt.is_correct === true || opt.correct === true)
        );
        if (correctIdx >= 0) return correctIdx;

        return -1;
    };

    const userOptionIndex = getUserAnswerIndex();
    const correctOptionIndex = getCorrectAnswerIndex();
    const isSkipped = userOptionIndex === -1;
    const isCorrect = userOptionIndex === correctOptionIndex && !isSkipped;

    // DEBUG: Log what we're getting
    console.log('Question Debug:', {
        questionId: currentQuestion?.id,
        correct_answer: currentQuestion?.correct_answer,
        correctOptionIndex,
        userOptionIndex,
        isSkipped,
        options: currentQuestion?.options?.length,
        detailFound: testResults?.details?.find(d => d.question_id === currentQuestion?.id)
    });

    // Navigate
    const handleNext = () => {
        if (currentQuestionInSection < questionsInSection.length - 1) {
            setCurrentQuestionInSection(prev => prev + 1);
        } else {
            const currentSectionIndex = sectionOrder.indexOf(activeSection);
            if (currentSectionIndex < sectionOrder.length - 1) {
                setActiveSection(sectionOrder[currentSectionIndex + 1]);
                setCurrentQuestionInSection(0);
            }
        }
    };

    const handlePrev = () => {
        if (currentQuestionInSection > 0) {
            setCurrentQuestionInSection(prev => prev - 1);
        } else {
            const currentSectionIndex = sectionOrder.indexOf(activeSection);
            if (currentSectionIndex > 0) {
                const newSection = sectionOrder[currentSectionIndex - 1];
                setActiveSection(newSection);
                setCurrentQuestionInSection(sections[newSection].length - 1);
            }
        }
    };

    if (!currentQuestion) {
        return (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                <h3 className="text-xl font-bold mb-2">No Questions Available</h3>
                <button onClick={onExit} className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">Go Back</button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-white dark:bg-[#0F1115] text-gray-800 dark:text-gray-200 font-sans">
            {/* Top Header */}
            <div className="h-16 border-b border-gray-200 dark:border-[#2A2D35] flex items-center px-4 bg-white dark:bg-[#181A1F] shrink-0">
                <button onClick={onExit} className="mr-4 p-2 hover:bg-gray-100 dark:hover:bg-[#2A2D35] rounded-full transition-colors">
                    <svg className="w-6 h-6 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>

                <div className="flex overflow-x-auto no-scrollbar gap-6 items-center flex-1">
                    {sectionOrder.map(section => (
                        <button
                            key={section}
                            onClick={() => { setActiveSection(section); setCurrentQuestionInSection(0); }}
                            className={`whitespace-nowrap font-medium text-sm py-5 border-b-2 transition-colors ${activeSection === section
                                ? 'border-gray-800 dark:border-white text-gray-900 dark:text-white'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                }`}
                        >
                            {section}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-4 lg:p-8 relative">

                    {/* Question Info Bar */}
                    <div className="flex items-center gap-3 mb-4">
                        <span className="font-bold text-gray-800 dark:text-white text-xl">Q{currentQuestionInSection + 1}</span>
                        {isSkipped && (
                            <span className="bg-gray-100 dark:bg-[#2A2D35] text-gray-500 dark:text-gray-400 text-xs px-3 py-1 rounded-full font-medium">Skipped</span>
                        )}
                        {!isSkipped && isCorrect && (
                            <span className="bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-xs px-3 py-1 rounded-full font-medium">Correct</span>
                        )}
                        {!isSkipped && !isCorrect && (
                            <span className="bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs px-3 py-1 rounded-full font-medium">Incorrect</span>
                        )}
                    </div>

                    {/* Question Text */}
                    <div className="prose prose-lg dark:prose-invert max-w-none text-gray-800 dark:text-gray-200 mb-8">
                        <MathRenderer text={currentQuestion.content || currentQuestion.question || currentQuestion.question_text || ''} />
                    </div>

                    {/* Options - 2x2 Grid Layout */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mb-12">
                        {currentQuestion.options?.map((option, idx) => {
                            const optionLetter = String.fromCharCode(65 + idx);
                            const optionContent = typeof option === 'object' ? (option.content || option.text) : option;

                            const isCorrectOption = idx === correctOptionIndex;
                            const isUserSelection = idx === userOptionIndex && userOptionIndex >= 0;

                            // Determine styling - ALWAYS show correct answer
                            let containerClass = "border-gray-200 dark:border-[#2A2D35] bg-white dark:bg-[#1e293b]";
                            let circleClass = "bg-gray-100 dark:bg-[#2A2D35] text-gray-600 dark:text-gray-400 border-gray-300 dark:border-[#353942]";
                            let labels = [];

                            // Always highlight the correct answer (even for skipped questions)
                            if (isCorrectOption) {
                                containerClass = "border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-500/50";
                                circleClass = "bg-green-500 text-white border-green-500";
                                labels.push({ text: "Correct Answer", color: "bg-green-500" });
                            }

                            // If user selected this option
                            if (isUserSelection) {
                                if (isCorrectOption) {
                                    // User got it right - update label
                                    labels = [{ text: "Your Answer (Correct)", color: "bg-green-500" }];
                                } else {
                                    // User got it wrong
                                    containerClass = "border-red-400 bg-red-50 dark:bg-red-900/20 dark:border-red-500/50";
                                    circleClass = "bg-red-500 text-white border-red-500";
                                    labels.push({ text: "Your Answer", color: "bg-red-500" });
                                }
                            }

                            return (
                                <div key={idx} className="relative pt-6">
                                    {/* Labels above option */}
                                    {labels.length > 0 && (
                                        <div className="absolute top-0 left-4 z-10 flex gap-2">
                                            {labels.map((label, i) => (
                                                <span key={i} className={`text-xs font-semibold px-2 py-0.5 rounded text-white ${label.color}`}>
                                                    {label.text}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className={`border-2 rounded-xl p-4 flex gap-4 items-center transition-all ${containerClass}`}>
                                        <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 font-semibold text-sm ${circleClass}`}>
                                            {optionLetter}
                                        </div>
                                        <div className="flex-1 text-gray-800 dark:text-gray-200">
                                            <MathRenderer text={optionContent} />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Solution Section */}
                    <div className="bg-slate-50 dark:bg-[#1e293b]/50 border border-slate-200 dark:border-[#2A2D35] rounded-xl p-6">
                        <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            Solution
                        </h3>
                        <div className="prose text-gray-700 dark:text-gray-300">
                            {currentQuestion.solution ? (
                                <MathRenderer text={currentQuestion.solution} />
                            ) : (
                                <p className="text-gray-400 dark:text-gray-500 italic">No detailed solution available for this question.</p>
                            )}
                        </div>
                    </div>

                </div>

                {/* Right Sidebar */}
                <div className="w-80 bg-white dark:bg-[#181A1F] border-l border-gray-200 dark:border-[#2A2D35] p-6 shrink-0 flex flex-col">
                    <h3 className="font-bold text-gray-500 dark:text-gray-400 mb-4 text-sm">Overview</h3>

                    {/* Stats */}
                    <div className="flex gap-2 mb-6">
                        <div className="flex-1 bg-green-50 dark:bg-green-900/20 rounded-lg p-2 text-center">
                            <div className="font-bold text-green-600 dark:text-green-400 text-lg">
                                {testResults?.correct_answers ?? testResults?.correct_count ?? 0}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">Correct</div>
                        </div>
                        <div className="flex-1 bg-red-50 dark:bg-red-900/20 rounded-lg p-2 text-center">
                            <div className="font-bold text-red-500 dark:text-red-400 text-lg">
                                {testResults?.incorrect_answers ?? testResults?.incorrect_count ?? 0}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">Wrong</div>
                        </div>
                        <div className="flex-1 bg-gray-50 dark:bg-[#2A2D35] rounded-lg p-2 text-center">
                            <div className="font-bold text-gray-600 dark:text-gray-300 text-lg">
                                {testData.questions.length - (testResults?.correct_answers ?? testResults?.correct_count ?? 0) - (testResults?.incorrect_answers ?? testResults?.incorrect_count ?? 0)}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">Skipped</div>
                        </div>
                    </div>

                    <div className="h-px bg-gray-100 dark:bg-[#2A2D35] w-full mb-6"></div>

                    {/* Section Legend */}
                    <div className="mb-4 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{activeSection}</div>

                    {/* Palette Grid */}
                    <div className="grid grid-cols-5 gap-2 overflow-y-auto content-start flex-1">
                        {questionsInSection.map((q, idx) => {
                            const globalIdx = q.originalIndex;
                            const userAns = userAnswers[globalIdx];
                            const isAnswered = userAns !== undefined;

                            const detail = testResults?.details?.find(d => d.question_id === q.id);
                            let isRight = detail?.is_correct === true;

                            // Fallback correctness check
                            if (!detail && isAnswered) {
                                const correctAns = q.correct_answer;
                                if (correctAns) {
                                    const letterMap = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
                                    const userIdx = letterMap[userAns] ?? -1;
                                    const correctIdx = letterMap[correctAns?.trim()] ?? -1;
                                    isRight = userIdx >= 0 && userIdx === correctIdx;
                                }
                            }

                            const isWrong = isAnswered && !isRight;

                            let bgClass = "bg-gray-100 dark:bg-[#23262E] text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-[#2A2D35]";
                            if (isRight) bgClass = "bg-[#00C853] dark:bg-[#00C853] text-white";
                            if (isWrong) bgClass = "bg-red-500 dark:bg-red-500 text-white";
                            if (currentQuestionInSection === idx) bgClass += " ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#181A1F]";

                            return (
                                <button
                                    key={idx}
                                    onClick={() => setCurrentQuestionInSection(idx)}
                                    className={`w-10 h-10 rounded-lg font-medium text-sm flex items-center justify-center transition-all ${bgClass}`}
                                >
                                    {idx + 1}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Footer Navigation */}
            <div className="h-20 border-t border-gray-200 dark:border-[#2A2D35] flex items-center justify-between px-8 bg-white dark:bg-[#181A1F] shrink-0">
                <button
                    onClick={handlePrev}
                    className="px-6 py-2 border border-gray-200 dark:border-[#2A2D35] rounded-lg hover:bg-gray-50 dark:hover:bg-[#23262E] font-medium text-gray-600 dark:text-gray-400 disabled:opacity-50"
                    disabled={activeSection === sectionOrder[0] && currentQuestionInSection === 0}
                >
                    Previous
                </button>

                <div className="flex gap-4">
                    <button
                        onClick={handleNext}
                        className="px-8 py-3 bg-[#23262E] dark:bg-[#00C853] text-white font-medium rounded-lg hover:bg-[#1b1e24] dark:hover:bg-[#00A142] shadow-lg shadow-gray-200 dark:shadow-[#00C853]/20"
                    >
                        Next Question
                    </button>
                </div>
            </div>

            {/* Level 7: Floating Chat Button */}
            <div className="fixed bottom-24 right-6 z-50">
                {!chatOpen && (
                    <button
                        onClick={() => { setChatOpen(true); if (messages.length === 0) setMessages([{ role: 'assistant', content: "Hi! I'm your AI Tutor. Stuck on this? Tell me what you're thinking!" }]); }}
                        className="bg-green-500 hover:bg-green-600 text-white rounded-full p-4 shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
                    >
                        <span className="font-bold">Ask AI Tutor</span>
                    </button>
                )}

                {chatOpen && (
                    <div className="bg-white dark:bg-[#181A1F] border border-gray-200 dark:border-[#2A2D35] rounded-2xl shadow-2xl w-96 h-[500px] flex flex-col overflow-hidden">
                        {/* Chat Header */}
                        <div className="bg-green-500 p-4 text-white flex justify-between items-center">
                            <div className="font-bold flex items-center gap-2">
                                BodhAI
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => {
                                        setIsMuted(!isMuted);
                                        if (!isMuted) window.speechSynthesis.cancel();
                                    }}
                                    className="hover:bg-green-600 p-1 rounded"
                                    title={isMuted ? "Unmute" : "Mute"}
                                >
                                    {isMuted ? (
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                                        </svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                        </svg>
                                    )}
                                </button>
                                <button onClick={() => setChatOpen(false)} className="hover:bg-green-600 p-1 rounded">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-[#0F1115]">
                            {messages.map((m, i) => (
                                <div key={i} className={`mb-3 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-lg p-3 text-sm ${m.role === 'user' ? 'bg-green-500 text-white rounded-br-none [&_.katex]:text-white' : 'bg-white dark:bg-[#23262E] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#353942] rounded-bl-none'}`}>
                                        <MathRenderer text={m.content} />
                                    </div>
                                </div>
                            ))}
                            {isTyping && <div className="text-xs text-gray-400 italic">Tutor is thinking...</div>}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-3 border-t border-gray-200 dark:border-[#2A2D35] bg-white dark:bg-[#181A1F] flex gap-2">
                            <input
                                type="text"
                                value={inputMsg}
                                onChange={(e) => setInputMsg(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                placeholder="Ask a doubt..."
                                className="flex-1 border border-gray-300 dark:border-[#353942] bg-white dark:bg-[#23262E] text-gray-800 dark:text-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                            <button onClick={handleSendMessage} className="bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-bold hover:bg-green-600">
                                Send
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
}
