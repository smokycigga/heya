"use client";
import { useState, useEffect, createContext, useContext, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getApiUrl } from './config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isSignedIn, setIsSignedIn] = useState(false);
    const router = useRouter();

    // Prevent multiple simultaneous auth checks
    const isCheckingAuth = useRef(false);
    const hasInitialized = useRef(false);

    const checkAuth = useCallback(async () => {
        if (typeof window === 'undefined') return;

        // Prevent concurrent auth checks
        if (isCheckingAuth.current) return;
        isCheckingAuth.current = true;

        const token = localStorage.getItem('token');
        if (!token) {
            setUser(null);
            setIsSignedIn(false);
            setIsLoaded(true);
            isCheckingAuth.current = false;
            return;
        }

        try {
            const response = await fetch(`${getApiUrl()}/users/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const userData = await response.json();
                // Only update user if data actually changed (compare by ID to avoid infinite loops)
                setUser(prevUser => {
                    if (!prevUser || prevUser.id !== userData.id ||
                        prevUser.is_active !== userData.is_active ||
                        prevUser.waitlist_position !== userData.waitlist_position) {
                        return userData;
                    }
                    return prevUser;
                });
                setIsSignedIn(true);
            } else {
                // Token invalid/expired
                localStorage.removeItem('token');
                setUser(null);
                setIsSignedIn(false);
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            setUser(null);
            setIsSignedIn(false);
        }
        setIsLoaded(true);
        isCheckingAuth.current = false;
    }, []);

    useEffect(() => {
        // Only run once on mount
        if (hasInitialized.current) return;
        hasInitialized.current = true;
        checkAuth();
    }, [checkAuth]);

    const logout = () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
        }
        setUser(null);
        setIsSignedIn(false);
        router.push('/login');
    };

    const value = {
        user,
        userId: user?.id,
        isLoaded,
        isSignedIn,
        logout,
        checkAuth
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        // Fallback for pages that don't have AuthProvider yet
        return {
            isLoaded: true,
            isSignedIn: false,
            userId: null,
            user: null,
            logout: () => {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                }
            }
        };
    }
    return context;
}

export default useAuth;

