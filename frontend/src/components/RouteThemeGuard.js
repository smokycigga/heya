'use client';

import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

// Pages where dark mode toggle is allowed
const THEME_ENABLED_PATHS = ['/', '/login', '/home'];

export default function RouteThemeGuard() {
    const pathname = usePathname();
    const { theme, setTheme, resolvedTheme } = useTheme();
    const hasInitialized = useRef(false);

    useEffect(() => {
        // Only run once per path change, after mount
        if (typeof window === 'undefined') return;

        const isThemeEnabled = THEME_ENABLED_PATHS.some(p => pathname === p || pathname?.startsWith(p + '/'));

        if (!isThemeEnabled) {
            // Force light mode on non-allowed pages
            // Save current preference first if it's dark
            if (resolvedTheme === 'dark' && !hasInitialized.current) {
                try {
                    localStorage.setItem('bodh-user-theme', 'dark');
                } catch (e) { /* ignore */ }
            }
            if (theme !== 'light') {
                setTheme('light');
            }
        } else if (!hasInitialized.current) {
            // On allowed pages, restore user's saved preference (only once on initial load)
            try {
                const saved = localStorage.getItem('bodh-user-theme');
                if (saved === 'dark' && theme !== 'dark') {
                    setTheme('dark');
                }
            } catch (e) { /* ignore */ }
        }

        hasInitialized.current = true;
    }, [pathname]); // Only run on pathname change, not on theme change

    return null;
}
