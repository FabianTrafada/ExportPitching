"use client";

import { useEffect } from 'react';

/**
 * Component that syncs localStorage auth tokens with cookies
 * This ensures middleware can access tokens that are stored in localStorage
 */
export function AuthCookieSync() {
  useEffect(() => {
    const syncAuthCookies = () => {
      const jwt = localStorage.getItem('jwt');
      const tokenPitch = localStorage.getItem('tokenPitch');

      if (jwt && tokenPitch) {
        // Set cookies with 7 days expiration
        const maxAge = 7 * 24 * 60 * 60; // 7 days in seconds
        document.cookie = `jwt=${jwt}; path=/; max-age=${maxAge}; secure; samesite=strict`;
        document.cookie = `tokenPitch=${tokenPitch}; path=/; max-age=${maxAge}; secure; samesite=strict`;
      } else {
        // Clear cookies if tokens are not in localStorage
        document.cookie = 'jwt=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        document.cookie = 'tokenPitch=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
      }
    };

    // Sync on mount
    syncAuthCookies();

    // Listen for storage changes (when user logs in/out in another tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'jwt' || e.key === 'tokenPitch') {
        syncAuthCookies();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also sync periodically to catch any missed changes
    const interval = setInterval(syncAuthCookies, 30000); // Every 30 seconds

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  return null; // This component doesn't render anything
}
