'use client';

import { useEffect } from 'react';
    
export default function OnboardingRefreshHandler() {
  useEffect(() => {
    try {
      // Check if there's a flag in sessionStorage indicating we came from onboarding
      const fromOnboarding = sessionStorage.getItem('fromOnboarding');
      
      if (fromOnboarding) {
        console.log('[Dashboard] User came from onboarding, preparing to refresh...');
        
        // Clear the flag immediately to prevent multiple refreshes
        sessionStorage.removeItem('fromOnboarding');
        
        // Check if we haven't already refreshed (to prevent infinite refresh loop)
        const hasRefreshed = sessionStorage.getItem('dashboardRefreshed');
        const refreshTimestamp = sessionStorage.getItem('dashboardRefreshTime');
        
        // Check if refresh was recent (within last 10 seconds) to prevent rapid refreshes
        const now = Date.now();
        const lastRefreshTime = refreshTimestamp ? parseInt(refreshTimestamp) : 0;
        const timeSinceRefresh = now - lastRefreshTime;
        
        if (!hasRefreshed && timeSinceRefresh > 10000) {
          console.log('[Dashboard] Performing automatic refresh...');
          
          // Set flags to prevent multiple refreshes
          sessionStorage.setItem('dashboardRefreshed', 'true');
          sessionStorage.setItem('dashboardRefreshTime', now.toString());
          
          // Small delay to ensure storage is set and smooth transition
          setTimeout(() => {
            window.location.reload();
          }, 200);
        } else {
          // Clean up the refresh flag after successful load or if recently refreshed
          if (hasRefreshed) {
            sessionStorage.removeItem('dashboardRefreshed');
            sessionStorage.removeItem('dashboardRefreshTime');
            console.log('[Dashboard] Page refreshed successfully, dashboard ready');
          } else {
            console.log('[Dashboard] Skipping refresh (too recent)');
          }
        }
      }
    } catch (error) {
      console.error('[Dashboard] Error in OnboardingRefreshHandler:', error);
      // If there's an error with sessionStorage, just continue without refreshing
      // This ensures the app still works even if localStorage is disabled
    }
  }, []);

  return null; // This component doesn't render anything
}
