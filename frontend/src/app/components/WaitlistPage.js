"use client";
import React from 'react';
import { useRouter } from 'next/navigation';
import { TbRocket, TbMail, TbUsers, TbSparkles, TbCheck, TbConfetti } from 'react-icons/tb';

export default function WaitlistPage({ user }) {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-green-50 flex items-center justify-center p-6">
            <div className="max-w-2xl w-full">
                {/* Main Card */}
                <div className="bg-white rounded-3xl shadow-2xl shadow-slate-200/50 p-8 md:p-12 border border-slate-100">
                    {/* Heading */}
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <h1 className="text-3xl md:text-4xl font-black text-slate-900 text-center">
                            You&apos;re on the Waitlist!
                        </h1>
                        <TbConfetti className="w-8 h-8 text-green-500" />
                    </div>

                    {/* Waitlist Position */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 mb-6 border border-green-100">
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <TbUsers className="w-6 h-6 text-green-600" />
                            <p className="text-sm font-semibold text-green-900 uppercase tracking-wide">
                                Your Position
                            </p>
                        </div>
                        <p className="text-5xl font-black text-center text-green-500">
                            #{user?.waitlist_position || '---'}
                        </p>
                    </div>

                    {/* Message */}
                    <div className="space-y-4 mb-8">
                        <p className="text-lg text-slate-700 text-center leading-relaxed">
                            Thank you for your interest in <span className="font-bold text-green-600">Bodh.ai</span>!
                        </p>
                        <p className="text-slate-600 text-center">
                            We&apos;re currently operating at limited capacity to ensure the best experience for our early users.
                            We&apos;re working hard to scale up and serve everyone who wants to join.
                        </p>
                    </div>

                    {/* Email Notification Info */}
                    <div className="bg-slate-50 rounded-2xl p-6 mb-6 border border-slate-200">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                                <TbMail className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 mb-2">We&apos;ll notify you!</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    As soon as we&apos;re ready to welcome you, we&apos;ll send an email to{' '}
                                    <span className="font-semibold text-slate-900">{user?.email}</span>.
                                    Keep an eye on your inbox!
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* What to Expect */}
                    <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border border-slate-200">
                        <div className="flex items-center gap-2 mb-4">
                            <TbSparkles className="w-5 h-5 text-green-600" />
                            <h3 className="font-bold text-slate-900">What you&apos;ll get access to:</h3>
                        </div>
                        <ul className="space-y-2 text-sm text-slate-700">
                            <li className="flex items-start gap-2">
                                <TbCheck className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>AI-powered personalized test generation</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <TbCheck className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>Adaptive learning with real-time difficulty adjustment</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <TbCheck className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>Daily personalized drills and study plans</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <TbCheck className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>Comprehensive performance analytics</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <TbCheck className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <span>Socratic AI tutor for concept clarity</span>
                            </li>
                        </ul>
                    </div>

                    {/* Logout Button */}
                    <div className="mt-8 text-center">
                        <button
                            onClick={() => {
                                localStorage.removeItem('token');
                                router.push('/login');
                            }}
                            className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>

                {/* Footer Note */}
                <p className="text-center text-sm text-slate-500 mt-6">
                    Questions? Reach out to us at{' '}
                    <a href="mailto:support@bodh.ai" className="text-green-600 hover:underline font-medium">
                        support@bodh.ai
                    </a>
                </p>
            </div>
        </div>
    );
}
