"use client";

import { getCurrentUserCredit } from '@/actions/general.actions';
import { useEEIUser } from '@/hooks/use-eei-auth';
import { Coins } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';

export default function UserCredits() {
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
      <div className="bg-white rounded-xl shadow-md p-5 mb-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gray-200 p-3 rounded-full">
              <div className="h-6 w-6 bg-gray-300 rounded"></div>
            </div>
            <div>
              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
              <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
          <div className="h-8 bg-gray-200 rounded w-20"></div>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-5 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-100 p-3 rounded-full">
            <Coins className="h-6 w-6 text-yellow-600" />
          </div>
          <div>
            <h3 className="font-medium text-gray-700">Available Credits</h3>
            <p className="text-2xl font-bold">{credits}</p>
          </div>
        </div>
        <Link
          href="/point/topup"
          className="bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          Get More
        </Link>
      </div>
    </div>
  );
}