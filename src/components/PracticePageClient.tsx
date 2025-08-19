/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getPracticeById } from '@/actions/practice-eei.actions';
import { startPracticeSessionEEI } from "@/actions/practice-eei.actions";
import Agent from "@/components/Agent";
import { useEEIUser } from '@/hooks/use-eei-auth';
import Link from "next/link";

interface PracticePageProps {
  templateId: number;
}

export default function PracticePageClient({ templateId }: PracticePageProps) {
  const { user, isLoaded } = useEEIUser();
  const router = useRouter();
  const [pitching, setPitching] = useState<any>(null);
  const [pitchingId, setPitchingId] = useState<any>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializePractice = async () => {
      if (!isLoaded) return;
      
      if (!user) {
        router.push('/sign-in');
        return;
      }

      try {
        // Get practice template
        const template = await getPracticeById(templateId);
        if (!template) {
          router.push('/dashboard');
          return;
        }
        setPitching(template);
        console.log(template);

        // Start practice session
        const token = localStorage.getItem('jwt');
        if (!token) {
          router.push('/sign-in');
          return;
        }

        const { success, pitchingId: sessionId, message } = await startPracticeSessionEEI(templateId, token);
        
        if (!success) {
          setError(message || 'Failed to start practice session');
          return;
        }

        setPitchingId(sessionId);
      } catch (err) {
        console.error('Error initializing practice:', err);
        setError('Failed to initialize practice session');
      } finally {
        setIsLoading(false);
      }
    };

    initializePractice();
  }, [isLoaded, user, templateId, router]);

  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  if (error) {
    if (error === "Not enough credits to start a practice session") {
      return (
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-lg p-8 text-center">
            <h1 className="text-2xl font-bold text-red-500 mb-4">Insufficient Credits</h1>
            <p className="text-gray-600 mb-6">
              You need at least 10 credits to start a practice session. Please purchase more credits to continue.
            </p>
            <div className="flex justify-center space-x-4">
              <Link
                href="/dashboard"
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-6 py-2 rounded-lg transition-colors"
              >
                Go to Dashboard
              </Link>
              <Link
                href="/dashboard/point"
                className="bg-yellow-500 hover:bg-yellow-600 text-white font-medium px-6 py-2 rounded-lg transition-colors"
              >
                Get Credits
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link
            href="/dashboard"
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-6 py-2 rounded-lg transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!pitching || !pitchingId || !user) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-yellow-400 p-6 rounded-xl shadow-lg mb-8">
        <h1 className="text-3xl font-bold text-white mb-4">{pitching.title}</h1>
        <div className="flex flex-wrap gap-4">
          <div className="bg-white px-4 py-2 rounded-lg">
            <span className="font-medium text-gray-800">Template ID:</span>{" "}
            <span className="text-gray-800">{templateId}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-lg">
            <span className="font-medium text-gray-800">Difficulty:</span>{" "}
            <span className="text-gray-800">{pitching.difficulty}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-lg">
            <span className="font-medium text-gray-800">Duration:</span>{" "}
            <span className="text-gray-800">{pitching.duration} minutes</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-lg">
            <span className="font-medium text-gray-800">Industry:</span>{" "}
            <span className="text-gray-800">{pitching.industry}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-lg">
            <span className="font-medium text-gray-800">Target Market:</span>{" "}
            <span className="text-gray-800">{pitching.targetMarket}</span>
          </div>
        </div>
      </div>

      <Agent
        username={user.name}
        userId={user.id}
        pitchingId={pitchingId}
        questions={pitching.questions}
        language={pitching.language}
        duration={pitching.duration}
      />
    </div>
  );
}
