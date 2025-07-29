// src/components/dashboard/Billboard.tsx
"use client";

import { useEEIUser } from "@/hooks/use-eei-auth";

export default function Billboard() {
    const { user, isLoaded } = useEEIUser();

    if (!isLoaded) {
        return (
            <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 md:p-8 rounded-2xl mb-6 md:mb-8 animate-pulse">
                <div className="flex flex-wrap items-center gap-4 mb-2 md:mb-4">
                    <div className="p-2 md:p-3">
                        <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    </div>
                    <div className="h-6 bg-gray-200 rounded w-48"></div>
                </div>
                <div className="h-4 bg-gray-200 rounded w-96"></div>
            </div>
        );
    }

    if(!user) {
        return null
    }
  return (
    <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-4 md:p-8 rounded-2xl mb-6 md:mb-8">
      <div className="flex flex-wrap items-center gap-4 mb-2 md:mb-4">
        <div className="p-2 md:p-3">
          <div className="w-10 h-10 rounded-full bg-yellow-400 flex items-center justify-center text-white font-medium">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        </div>
        <h1 className="text-xl md:text-2xl font-bold">Welcome back, {user.name}!</h1>
      </div>
      <p className="text-sm md:text-base text-gray-600">
        Ready to improve your pitch? Start practicing with our AI-powered templates.
      </p>
    </div>
  );
};