'use client'

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RouteGuard } from '@/components/RouteGuard';
import { toast } from 'sonner';

const LoginPage = () => {
  const handleSubmit = () => {
    try {
      const currentUrl = window.location.origin;
      
      if (!currentUrl) {
        toast.error('Unable to get current URL. Please refresh and try again.');
        return;
      }
      
      const callbackUrl = encodeURIComponent(currentUrl + "/onboarding");
      const loginUrl = `https://dev.exportexpert.id/signin?callback=${callbackUrl}`;
      
      // Validate callback parameter exists
      if (!loginUrl.includes('callback=')) {
        toast.error('Failed to generate login URL. Please try again.');
        return;
      }
      
      // Log for debugging
      console.log('Redirecting to:', loginUrl);
      
      window.location.href = loginUrl;
      
    } catch (error) {
      console.error('Login redirect error:', error);
      toast.error('Login failed. Please try again or contact support.');
    }
  }
  
  return (
    <RouteGuard requireAuth={false}>
      <div className='min-h-screen flex flex-col lg:flex-row'>
      {/* Left Side */}
      <div className='flex-1 flex items-center justify-center p-4 sm:p-8 bg-background'>
        <div className='w-full max-w-md space-y-6 sm:space-y-8'>
          <div className='text-center space-y-2'>
            <h1 className='text-2xl sm:text-4xl font-bold text-foreground'>Welcome Back!</h1>
            <p className='text-sm sm:text-base text-muted-foreground px-4 sm:px-0'>
              Start to practice your Export Pitching with Realtime voice AI Agent
            </p>
          </div>

          <div className='space-y-6 px-4 sm:px-0'>
            <Button
              className='w-full h-12 rounded-full text-lg sm:text-xl text-white font-semibold bg-yellow-500 hover:bg-yellow-600 hover:cursor-pointer'
              onClick={handleSubmit}
            >
              Login Using EEI
            </Button>
          </div>
        </div>
      </div>

      <div className='flex-1 bg-gray-50 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden min-h-[50vh] lg:min-h-screen'>
        <div className='absolute inset-0 opacity-10'>
          <div className='absolute top-10 sm:top-20 left-10 sm:left-20 size-16 sm:size-32 bg-yellow rounded-full' />
          <div className='absolute bottom-10 sm:bottom-20 right-10 sm:right-20 size-12 sm:size-24 bg-green-300 rounded-full' />
          <div className='absolute top-1/3 right-1/4 size-8 sm:size-16 bg-yellow/50 rounded-full' />
        </div>

        <div className='relative z-10 text-center max-w-md'>
          <div className='relative mx-auto mb-4 sm:mb-8'>
            <div className='size-48 sm:size-64 mx-auto relative'>
              <div className='absolute bottom-0 left-1/2 transform -translate-x-1/2'>
                <div className='w-16 sm:w-24 h-20 sm:h-32 bg-green-400 rounded-t-full relative'>
                  <div className='absolute top-4 sm:top-8 left-1/2 transform -translate-x-1/2 text-white text-lg sm:text-2xl'>♥</div>
                </div>
                <div className='size-12 sm:size-20 bg-yellow-100 rounded-full mx-auto -mt-2 sm:-mt-4 relative'>
                  <div className='absolute -top-1 sm:-top-2 left-1 right-1 h-6 sm:h-12 bg-gray-800 rounded-t-full' />
                  <div className='absolute top-3 sm:top-6 left-1/2 transform -translate-x-1/2'>
                    <div className='flex space-x-1 sm:space-x-2'>
                      <div className='size-0.5 sm:size-1 bg-gray-600 rounded-full' />
                      <div className='size-0.5 sm:size-1 bg-gray-600 rounded-full' />
                    </div>
                    <div className='w-2 sm:w-3 h-0.5 sm:h-1 bg-pink-300 rounded-full mt-0.5 sm:mt-1 mx-auto' />
                  </div>
                </div>
                <div className='absolute top-8 sm:top-16 -left-4 sm:-left-8 w-3 sm:w-6 h-8 sm:h-16 bg-yellow-100 rounded-full transform rotate-45' />
                <div className='absolute top-8 sm:top-16 -right-4 sm:-right-8 w-3 sm:w-6 h-8 sm:h-16 bg-yellow-100 rounded-full transform -rotate-45' />
                <div className='absolute -bottom-2 sm:-bottom-4 left-1 sm:left-2 w-12 sm:w-20 h-4 sm:h-8 bg-gray-600 rounded-full' />
              </div>
              <div className='absolute top-4 sm:top-8 left-4 sm:left-8 size-2 sm:size-4 bg-green-300 rounded-full animate-bounce' />
              <div className='absolute top-8 sm:top-16 right-6 sm:right-12 size-1.5 sm:size-3 bg-yellow/70 rounded-full animate-pulse' />
              <div className='absolute bottom-10 sm:bottom-20 left-2 sm:left-4 size-1 sm:size-2 bg-green-400 rounded-full' />
              <div className='absolute bottom-16 sm:bottom-32 right-4 sm:right-8 size-2.5 sm:size-5 bg-yellow/50 rounded-full' />
            </div>
          </div>

          <Card className='inline-block p-3 sm:p-4 shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300 mx-4 sm:mx-0'>
            <div className='text-left'>
              <h4 className='font-semibold text-foreground text-sm sm:text-base'>Pitch With Australian Buyer</h4>
              <p className='text-xs sm:text-sm text-muted-foreground'>10 Poin</p>
              <div className='flex items-center mt-2 space-x-2'>
                <span className='px-2 py-1 bg-yellow-muted text-yellow-foreground text-xs rounded'>Agriculture</span>
                <span className='text-xs text-green-600'>0%</span>
              </div>
            </div>
          </Card>

          <div className='mt-6 sm:mt-8 px-4 sm:px-0'>
            <p className='text-lg sm:text-xl text-gray-700 font-medium'>
              Learn Pitching easy with realtime voice AI agent
            </p>
            <p className='text-lg sm:text-xl text-gray-700 font-medium'>
              with <span className='font-bold'>Export Pitch</span>
            </p>
          </div>
        </div>
      </div>
    </div>
    </RouteGuard>
  )
}

export default LoginPage;