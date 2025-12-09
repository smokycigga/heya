'use client';

import Sidebar from '../../components/sidebar';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Profile() {
  const { user, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !user) {
      router.push('/login');
    }
  }, [isLoaded, user, router]);

  if (!isLoaded || !user) {
    return (
      <div className="min-h-screen bg-background flex">
        <Sidebar />
        <div className="flex-1 ml-64 p-8 flex items-center justify-center">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 ml-64 p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <div className="bg-card border border-border shadow-xl rounded-3xl p-8">
            <h1 className="text-3xl font-bold text-foreground mb-6">My Profile</h1>

            <div className="space-y-6">
              <div className="flex items-center space-x-6">
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center border-2 border-primary">
                  <span className="text-4xl font-bold text-primary">
                    {(user.full_name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                  </span>
                </div>
                <div>
                  <h2 className="text-2xl font-semibold text-foreground">{user.full_name || 'User'}</h2>
                  <p className="text-muted-foreground">{user.email}</p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2 mt-8">
                <div className="p-6 bg-accent/50 rounded-2xl border border-border">
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">User ID</h3>
                  <p className="font-mono text-foreground bg-background/50 p-2 rounded-lg border border-border/50">
                    {user.id}
                  </p>
                </div>

                <div className="p-6 bg-accent/50 rounded-2xl border border-border">
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">Account Type</h3>
                  <p className="text-foreground">Student (Standard)</p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  To update your profile details or password, please contact support or use the backend administration portal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}