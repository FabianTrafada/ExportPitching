'use client';

import { useRouter } from "next/navigation"
import { useEffect, Suspense, useState } from "react";

import { Card } from "@/components/ui/card"
import { verifEEIJWT } from "@/actions/general.actions"
import { useSearchParams } from "next/navigation";

// Create a separate component that uses useSearchParams
function OnboardingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('Initializing')
  const [currentStep, setCurrentStep] = useState('Starting authentication process...')
  
  useEffect(() => {
    const jwtToken = searchParams.get('jwt');
    const state = searchParams.get('state'); // Callback URL from sign-in
    
    // Initial progress animation
    setProgress(10)
    setStatus('Connecting')
    setCurrentStep('Establishing connection to EEI servers...')
    
    if(jwtToken) {
      // Update progress for token validation
      setTimeout(() => {
        setProgress(30)
        setStatus('Validating')
        setCurrentStep('Validating authentication token...')
      }, 500)
      
      // Start verification process
      setTimeout(() => {
        setProgress(50)
        setStatus('Verifying')
        setCurrentStep('Verifying credentials with EEI...')
        
        verifEEIJWT(jwtToken).then((result) => {
          // Update progress for successful verification
          setProgress(80)
          setStatus('Processing')
          setCurrentStep('Processing user data...')
          
          setTimeout(() => {
            if (result?.user && result?.tokenPitch) {
              setProgress(95)
              setStatus('Finalizing')
              setCurrentStep('Setting up your session...')
              
              // Store in localStorage for client-side access
              localStorage.setItem('jwt', jwtToken);
              localStorage.setItem('tokenPitch', result.tokenPitch);
              
              // Also store in cookies for middleware access (httpOnly for security)
              document.cookie = `jwt=${jwtToken}; path=/; max-age=${7 * 24 * 60 * 60}; secure; samesite=strict`;
              document.cookie = `tokenPitch=${result.tokenPitch}; path=/; max-age=${7 * 24 * 60 * 60}; secure; samesite=strict`;
              
              // Complete progress
              setTimeout(() => {
                setProgress(100)
                setStatus('Complete')
                setCurrentStep('Redirecting to dashboard...')
                
                // Redirect to callback URL if provided, otherwise to dashboard
                const redirectUrl = state || '/dashboard';
                
                // Set flag to indicate user is coming from onboarding only if going to dashboard
                if (redirectUrl === '/dashboard' || redirectUrl.includes('/dashboard')) {
                  sessionStorage.setItem('fromOnboarding', 'true');
                  console.log('[Onboarding] Setting refresh flag for dashboard redirect');
                }
                
                setTimeout(() => {
                  router.push(redirectUrl);
                }, 500)
              }, 300)
            } else {
              setProgress(100)
              setStatus('Error')
              setCurrentStep('Authentication failed - redirecting...')
              console.error('Invalid response from verification');
              setTimeout(() => {
                router.push('/sign-in?error=verification_failed');
              }, 1500)
            }
          }, 800)
        }).catch((error) => {
          setProgress(100)
          setStatus('Error')
          setCurrentStep('Connection error - redirecting...')
          console.error('Verification error:', error);
          setTimeout(() => {
            router.push('/sign-in?error=authentication_failed');
          }, 1500)
        })
      }, 1000)
    } else {
      setProgress(100)
      setStatus('Error')
      setCurrentStep('No authentication token found - redirecting...')
      setTimeout(() => {
        router.push('/sign-in?error=no_token');
      }, 1500)
    }
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-background">
      <div className="w-full max-w-md space-y-6 sm:space-y-8 text-center px-4 sm:px-0">
        <div className="relative mx-auto mb-6 sm:mb-8">
          <div className="size-24 sm:size-32 mx-auto relative">
            <div className="absolute inset-0 border-2 sm:border-4 border-muted rounded-full" />
            <div className={`absolute inset-0 border-2 sm:border-4 border-transparent rounded-full ${
              status === 'Error' 
                ? 'border-t-red-500' 
                : status === 'Complete' 
                  ? 'border-t-green-500' 
                  : 'border-t-yellow'
            } ${status !== 'Complete' && status !== 'Error' ? 'animate-spin' : ''}`} />
            <div className={`absolute inset-2 sm:inset-4 rounded-full flex items-center justify-center ${
              status === 'Error' 
                ? 'bg-red-500/10' 
                : status === 'Complete' 
                  ? 'bg-green-500/10' 
                  : 'bg-yellow/10'
            }`}>
              <div className={`size-6 sm:size-8 rounded-full ${
                status === 'Error' 
                  ? 'bg-red-500' 
                  : status === 'Complete' 
                    ? 'bg-green-500' 
                    : 'bg-yellow'
              } ${status !== 'Complete' && status !== 'Error' ? 'animate-pulse' : ''}`}>
                {status === 'Complete' && (
                  <div className="flex items-center justify-center h-full">
                    <svg className="w-3 h-3 sm:w-4 sm:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
                {status === 'Error' && (
                  <div className="flex items-center justify-center h-full">
                    <svg className="w-3 h-3 sm:w-4 sm:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 sm:space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {status === 'Error' ? 'Authentication Error' : 'Waiting for EEI to response'}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground px-2 sm:px-0">
            {status === 'Error' 
              ? 'There was an issue with your authentication. Please try again.'
              : 'Please wait while we authenticate your credentials.'
            }
            <br />
            <span className="text-xs sm:text-sm font-medium">{currentStep}</span>
          </p>
        </div>

        <div className="flex justify-center space-x-1.5 sm:space-x-2 py-3 sm:py-4">
          <div className={`size-1.5 sm:size-2 rounded-full ${
            status === 'Error' ? 'bg-red-500' : 
            status === 'Complete' ? 'bg-green-500' : 'bg-yellow'
          } ${status !== 'Complete' && status !== 'Error' ? 'animate-bounce' : ''}`} />
          <div className={`size-1.5 sm:size-2 rounded-full ${
            status === 'Error' ? 'bg-red-500' : 
            status === 'Complete' ? 'bg-green-500' : 'bg-yellow'
          } ${status !== 'Complete' && status !== 'Error' ? 'animate-bounce' : ''}`} 
            style={{ animationDelay: '0.1s' }} />
          <div className={`size-1.5 sm:size-2 rounded-full ${
            status === 'Error' ? 'bg-red-500' : 
            status === 'Complete' ? 'bg-green-500' : 'bg-yellow'
          } ${status !== 'Complete' && status !== 'Error' ? 'animate-bounce' : ''}`} 
            style={{ animationDelay: '0.2s' }} />
        </div>

        <Card className="p-4 sm:p-6 border-yellow/20 mx-2 sm:mx-0">
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm text-muted-foreground">Status</span>
              <span className={`text-xs sm:text-sm font-medium ${
                status === 'Error' 
                  ? 'text-red-500' 
                  : status === 'Complete' 
                    ? 'text-green-500' 
                    : 'text-yellow-foreground'
              }`}>
                {status}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 sm:h-2">
              <div 
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-500 ease-out ${
                  status === 'Error' 
                    ? 'bg-red-500' 
                    : status === 'Complete' 
                      ? 'bg-green-500' 
                      : 'bg-yellow'
                }`}
                style={{ width: `${progress}%` }} 
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {status === 'Complete' ? 'Authentication successful!' : 
                 status === 'Error' ? 'Please try again' : 
                 'Processing...'}
              </p>
              <span className="text-xs font-mono text-muted-foreground">
                {progress}%
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

// Loading component for Suspense fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-background">
      <div className="w-full max-w-md space-y-6 sm:space-y-8 text-center px-4 sm:px-0">
        <div className="relative mx-auto mb-6 sm:mb-8">
          <div className="size-24 sm:size-32 mx-auto relative">
            <div className="absolute inset-0 border-2 sm:border-4 border-muted rounded-full" />
            <div className="absolute inset-0 border-2 sm:border-4 border-transparent border-t-yellow rounded-full animate-spin" />
            <div className="absolute inset-2 sm:inset-4 bg-yellow/10 rounded-full flex items-center justify-center">
              <div className="size-6 sm:size-8 bg-yellow rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Loading...</h1>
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