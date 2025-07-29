"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface RouteGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

export function RouteGuard({ 
  children, 
  requireAuth = true, 
  redirectTo = '/sign-in' 
}: RouteGuardProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = localStorage.getItem('tokenPitch');
        const authenticated = !!token;
        
        setIsAuthed(authenticated);
        
        if (requireAuth && !authenticated) {
          router.push(redirectTo);
          return;
        }
        
        if (!requireAuth && authenticated) {
          // If user is authenticated but trying to access auth pages, redirect to dashboard
          router.push('/dashboard');
          return;
        }
        
      } catch (error) {
        console.error('Auth check failed:', error);
        if (requireAuth) {
          router.push(redirectTo);
        }
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [requireAuth, redirectTo, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  // If requireAuth is true and user is not authenticated, don't render children
  if (requireAuth && !isAuthed) {
    return null;
  }

  // If requireAuth is false and user is authenticated, don't render children  
  if (!requireAuth && isAuthed) {
    return null;
  }

  return <>{children}</>;
}
