'use client';

import Sidebar from '../components/sidebar';
import { Construction, AutoFixHigh, NoteAlt } from '@mui/icons-material';

export default function QuickNotesPage() {
    return (
        <div className="flex min-h-screen bg-[#FDFDFD] dark:bg-[#0A0A0A]">
            <Sidebar />

            <main className="flex-1 ml-16 lg:ml-64 p-8 flex flex-col items-center justify-center min-h-screen">
                <div className="max-w-md w-full text-center space-y-8">

                    {/* Icon Circle */}
                    <div className="relative w-32 h-32 mx-auto">
                        <div className="absolute inset-0 bg-blue-100 dark:bg-blue-900/30 rounded-full animate-pulse"></div>
                        <div className="relative w-32 h-32 bg-white dark:bg-zinc-900 rounded-full border-4 border-blue-50 dark:border-blue-900/50 flex items-center justify-center shadow-xl">
                            <NoteAlt className="text-6xl text-blue-500" />
                            <div className="absolute -top-2 -right-2 bg-yellow-400 p-2 rounded-full shadow-lg border-2 border-white dark:border-zinc-900">
                                <Construction className="text-white text-xl" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight">
                            Smart Notebooks
                        </h1>
                        <p className="text-xl text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-widest">
                            Coming Soon
                        </p>
                        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                            We&apos;re building an AI-powered notebook that automatically organizes your learning, extracts key concepts, and generates revision cards.
                        </p>
                    </div>

                    {/* Feature Sneak Peek */}
                    <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-lg text-left space-y-4">
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">What to expect</h3>

                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-600 flex items-center justify-center">
                                <AutoFixHigh />
                            </div>
                            <div>
                                <div className="font-bold text-gray-900 dark:text-white">AI Formatting</div>
                                <div className="text-xs text-gray-500">Auto-structuring of messy notes</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 flex items-center justify-center">
                                <NoteAlt />
                            </div>
                            <div>
                                <div className="font-bold text-gray-900 dark:text-white">Smart Integration</div>
                                <div className="text-xs text-gray-500">Link notes directly to practice questions</div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-8">
                        <button className="px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-black rounded-xl font-bold hover:scale-105 transition-transform shadow-xl shadow-gray-200 dark:shadow-none">
                            Notify Me When Ready
                        </button>
                    </div>

                </div>
            </main>
        </div>
    );
}
