"use client";
import { useState, useEffect, createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isSignedIn, setIsSignedIn] = useState(false);
    const router = useRouter();

    const checkAuth = async () => {
        if (typeof window === 'undefined') return;

        // Reset loading state to ensure consumers wait for this new check
        setIsLoaded(false);

        const token = localStorage.getItem('token');
        if (!token) {
            setUser(null);
            setIsSignedIn(false);
            setIsLoaded(true);
            return;
        }

        try {
            const response = await fetch('http://localhost:8000/users/me', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const userData = await response.json();
                setUser(userData);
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
    };

    useEffect(() => {
        checkAuth();
    }, []);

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

