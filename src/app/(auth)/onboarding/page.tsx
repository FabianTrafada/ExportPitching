'use client';

import { useRouter } from "next/navigation"
import { useEffect, Suspense } from "react";

import { Card } from "@/components/ui/card"
import { verifEEIJWT } from "@/actions/general.actions"
import { useSearchParams } from "next/navigation";

// Create a separate component that uses useSearchParams
function OnboardingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  useEffect(() => {
    const jwtToken = searchParams.get('jwt');
    const state = searchParams.get('state'); // Callback URL from sign-in
    
    if(jwtToken) {
      verifEEIJWT(jwtToken).then((result) => {
        if (result?.user && result?.tokenPitch) {
          // Store in localStorage for client-side access
          localStorage.setItem('jwt', jwtToken);
          localStorage.setItem('tokenPitch', result.tokenPitch);
          
          // Also store in cookies for middleware access (httpOnly for security)
          document.cookie = `jwt=${jwtToken}; path=/; max-age=${7 * 24 * 60 * 60}; secure; samesite=strict`;
          document.cookie = `tokenPitch=${result.tokenPitch}; path=/; max-age=${7 * 24 * 60 * 60}; secure; samesite=strict`;
          
          // Redirect to callback URL if provided, otherwise to dashboard
          const redirectUrl = state || '/dashboard';
          router.push(redirectUrl);
        } else {
          console.error('Invalid response from verification');
          router.push('/sign-in?error=verification_failed');
        }
      }).catch((error) => {
        console.error('Verification error:', error);
        router.push('/sign-in?error=authentication_failed');
      })
    } else {
      router.push('/sign-in?error=no_token');
    }
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="relative mx-auto mb-8">
          <div className="size-32 mx-auto relative">
            <div className="absolute inset-0 border-4 border-muted rounded-full" />
            <div className="absolute inset-0 border-4 border-transparent border-t-yellow rounded-full animate-spin" />
            <div className="absolute inset-4 bg-yellow/10 rounded-full flex items-center justify-center">
              <div className="size-8 bg-yellow rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-bold text-foreground">
            Waiting for EEI to response
          </h1>
          <p className="text-muted-foreground">
            Please wait while we authenticate your credentials.
            <br />
            This may take a few moments...
          </p>
        </div>

        <div className="flex justify-center space-x-2 py-4">
          <div className="size-2 bg-yellow rounded-full animate-bounce" />
          <div className="size-2 bg-yellow rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
          <div className="size-2 bg-yellow rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
        </div>

        <Card className="p-6 border-yellow/20">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <span className="text-sm font-medium text-yellow-foreground">In Progress</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-yellow h-2 rounded-full animate-pulse" style={{ width: '65%' }} />
            </div>
            <p className="text-xs text-muted-foreground"></p>
          </div>
        </Card>
      </div>
    </div>
  )
}

// Loading component for Suspense fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="relative mx-auto mb-8">
          <div className="size-32 mx-auto relative">
            <div className="absolute inset-0 border-4 border-muted rounded-full" />
            <div className="absolute inset-0 border-4 border-transparent border-t-yellow rounded-full animate-spin" />
            <div className="absolute inset-4 bg-yellow/10 rounded-full flex items-center justify-center">
              <div className="size-8 bg-yellow rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Loading...</h1>
      </div>
    </div>
  )
}

// Main component with Suspense boundary
export default function WaitingPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <OnboardingContent />
    </Suspense>
  )
}