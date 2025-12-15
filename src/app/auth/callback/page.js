'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';

function CallbackContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { checkAuth } = useAuth();

    useEffect(() => {
        const token = searchParams.get('token');

        if (token) {
            localStorage.setItem('token', token);

            // Fire and forget - AuthProvider handles the fetch and state update
            // We reset loading state in checkAuth so Dashboard will wait
            checkAuth();
            router.push('/dashboard');
        } else {
            // Handle no token case
        }
    }, [router, searchParams, checkAuth]);

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            <p className="text-neutral-600 dark:text-neutral-400 font-medium">Completing secure sign in...</p>
        </div>
    );
}

export default function AuthCallbackPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-neutral-950">
            <Suspense fallback={<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>}>
                <CallbackContent />
            </Suspense>
        </div>
    );
}
