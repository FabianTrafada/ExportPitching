"use client";

import { getCurrentUserCredit } from '@/actions/general.actions';
import { useEEIUser } from '@/hooks/use-eei-auth';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';

export default function UserCreditsDisplay() {
  const { user, isLoaded } = useEEIUser();
  const [credits, setCredits] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const fetchCredits = useCallback(async () => {
    if (user?.clerkUserId) {
      try {
        setLoading(true);
        const currentCredit = await getCurrentUserCredit(parseInt(user.clerkUserId));
        setCredits(currentCredit || 0);
      } catch (error) {
        console.error('Failed to fetch credits:', error);
        setCredits(0);
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [user?.clerkUserId]);

  useEffect(() => {
    if (isLoaded && user) {
      fetchCredits();
    } else if (isLoaded && !user) {
      setLoading(false);
    }
  }, [isLoaded, user, fetchCredits]);

  if (!isLoaded || loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
            <div className="h-6 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="h-8 bg-gray-200 rounded w-24"></div>
        </div>
        <div className="h-10 bg-gray-200 rounded w-full"></div>
      </div>
    );
  }
  
  if (!user) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium">Available Credits</h3>
            <p className="text-sm text-gray-500">Used to generate AI feedback</p>
          </div>
          <span className="text-2xl font-bold text-yellow-500">0</span>
        </div>
        
        <Link 
          href="/dashboard/point/topup" 
          className="block w-full text-center px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-white rounded-md transition-colors"
        >
          Buy More Credits
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Available Credits</h3>
          <p className="text-sm text-gray-500">Used to generate AI feedback</p>
        </div>
        <span className="text-2xl font-bold text-yellow-500">{credits}</span>
      </div>
      
      <Link 
        href="/dashboard/point/topup" 
        className="block w-full text-center px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-white rounded-md transition-colors"
      >
        Buy More Credits
      </Link>
    </div>
  );
}
