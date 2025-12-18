"use client";

import { useState } from "react";
import { api } from "../../lib/api_client";
import { useRouter } from "next/navigation";

export default function GenerateTestPage() {
    const router = useRouter();
    const [exam, setExam] = useState("JEE Main");
    const [subjects, setSubjects] = useState(["Physics"]);
    const [difficulty, setDifficulty] = useState(5);
    const [questionCount, setQuestionCount] = useState(30);

    // const questions = useQuery(api.questions.getQuestions, { limit: 100 });
    // const createTest = useMutation(api.tests.createTest);

    const exams = ["JEE Main", "JEE Advanced", "NEET", "BITSAT"];
    const allSubjects = ["Physics", "Chemistry", "Mathematics", "Biology"];

    const toggleSubject = (subject) => {
        setSubjects((prev) =>
            prev.includes(subject)
                ? prev.filter((s) => s !== subject)
                : [...prev, subject]
        );
    };

    const handleGenerate = async () => {
        try {
            const payload = {
                exam_type: exam,
                subject: subjects.length === 1 ? subjects[0] : "Unknown", // Backend currently supports single subject adaptive or full exam
                num_questions: questionCount
            };

            const data = await api.generateTest(payload);

            if (!data || !data.questions || data.questions.length === 0) {
                alert("No questions received from server!");
                return;
            }

            // Transform to match frontend expectation if needed, or just save
            // Frontend expects { questions: [], testId: ..., timeLimit: ... }
            const testObject = {
                testId: data.test_id,
                questions: data.questions,
                timeLimit: questionCount, // 1 min per question approx
                testName: `${exam} Practice Test`,
                subjects: subjects
            };

            localStorage.setItem('currentTest', JSON.stringify(testObject));
            router.push(`/takeTest`);
        } catch (error) {
            console.error("Error generating test:", error);
            alert("Failed to generate test: " + error.message);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-5xl font-bold text-white mb-2">
                    Generate Your Test
                </h1>
                <p className="text-gray-400 mb-8">
                    Personalized to your learning needs
                </p>

                {/* Exam Selection */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <label className="text-white text-lg font-semibold mb-3 block">
                        Select Exam
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {exams.map((e) => (
                            <button
                                key={e}
                                onClick={() => setExam(e)}
                                className={`py-3 px-4 rounded-lg font-medium transition-all ${exam === e
                                    ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105"
                                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                                    }`}
                            >
                                {e}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Subject Selection */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <label className="text-white text-lg font-semibold mb-3 block">
                        Select Subjects
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {allSubjects.map((s) => (
                            <button
                                key={s}
                                onClick={() => toggleSubject(s)}
                                className={`py-3 px-4 rounded-lg font-medium transition-all ${subjects.includes(s)
                                    ? "bg-gradient-to-r from-green-500 to-teal-500 text-white shadow-lg"
                                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                                    }`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Difficulty Slider */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <label className="text-white text-lg font-semibold mb-3 block">
                        Max Difficulty: {difficulty}/10
                    </label>
                    <input
                        type="range"
                        min="1"
                        max="10"
                        value={difficulty}
                        onChange={(e) => setDifficulty(parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                </div>

                {/* Question Count */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
                    <label className="text-white text-lg font-semibold mb-3 block">
                        Number of Questions
                    </label>
                    <input
                        type="number"
                        min="5"
                        max="100"
                        value={questionCount}
                        onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                        className="w-full bg-gray-800 text-white px-4 py-3 rounded-lg border border-gray-700 focus:border-purple-500 focus:outline-none"
                    />
                </div>

                {/* Generate Button */}
                <button
                    onClick={handleGenerate}
                    // disabled={!questions}
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-2xl hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {"Generate Test"}
                </button>

                {/* Stats */}
                {/* {questions && (
                    <div className="mt-6 text-center text-gray-400">
                        <p>
                            {questions.length} questions available in the database
                        </p>
                    </div>
                )} */}
            </div>
        </div>
    );
}

