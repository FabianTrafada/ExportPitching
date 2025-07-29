import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

// Protected routes that require authentication
const protectedRoutes = [
  '/dashboard',
  '/practice',
  '/admin',
  '/api/point',
];

// Auth routes that should redirect authenticated users
const authRoutes = [
  '/sign-in',
  '/onboarding',
];

// Public routes that don't need authentication
const publicRoutes = [
  '/',
  '/pricing',
  '/features',
  '/about',
  '/contact',
];

interface JWTPayload {
  id: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
}

async function verifyEEIToken(token: string): Promise<{ isValid: boolean; isExpired: boolean }> {
  try {
    // First, check if JWT is structurally valid and not expired
    let decoded: JWTPayload;
    try {
      // Decode without verification to check expiry
      decoded = jwt.decode(token) as JWTPayload;
      
      if (!decoded || !decoded.exp) {
        return { isValid: false, isExpired: false };
      }
      
      // Check if token is expired (exp is in seconds, Date.now() is in milliseconds)
      const currentTime = Math.floor(Date.now() / 1000);
      if (decoded.exp < currentTime) {
        console.log('JWT token has expired');
        return { isValid: false, isExpired: true };
      }
      
    } catch (jwtError) {
      console.error('Invalid JWT structure:', jwtError);
      return { isValid: false, isExpired: false };
    }

    // If JWT structure is valid and not expired, verify with EEI API
    const response = await fetch(process.env.THIRD_PARTY_URL + '/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      const isValid = data && data.data && data.data.id;
      return { isValid, isExpired: false };
    }
    
    // If API call fails, it might be because token is invalid/expired on server side
    if (response.status === 401) {
      return { isValid: false, isExpired: true };
    }
    
    return { isValid: false, isExpired: false };
  } catch (error) {
    console.error('Error verifying EEI token:', error);
    return { isValid: false, isExpired: false };
  }
}

function isProtectedRoute(pathname: string): boolean {
  return protectedRoutes.some(route => pathname.startsWith(route));
}

function isAuthRoute(pathname: string): boolean {
  return authRoutes.some(route => pathname.startsWith(route));
}

function isPublicRoute(pathname: string): boolean {
  return publicRoutes.some(route => pathname === route || (route !== '/' && pathname.startsWith(route)));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for static files and API routes (except protected ones)
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    pathname.includes('.') ||
    (pathname.startsWith('/api/') && !pathname.startsWith('/api/point'))
  ) {
    return NextResponse.next();
  }

  // Check if user is already on expired sign-in page - handle immediately to prevent loops
  const url = new URL(request.url);
  if (pathname === '/sign-in' && url.searchParams.get('expired') === 'true') {
    // Clear any existing tokens and allow access - no further processing needed
    const jwtToken = request.cookies.get('jwt')?.value;
    if (jwtToken) {
      const response = NextResponse.next();
      response.cookies.delete('jwt');
      response.cookies.delete('tokenPitch');
      return response;
    }
    return NextResponse.next();
  }

  // Get JWT token from cookies or headers
  let jwtToken: string | null = null;
  
  // First, try to get from Authorization header (for API requests)
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    jwtToken = authHeader.substring(7);
  }
  
  // If not in header, try to get from cookies (for page requests)
  if (!jwtToken) {
    jwtToken = request.cookies.get('jwt')?.value || null;
  }

  // For other auth routes (not expired sign-in), handle normally
  if (isAuthRoute(pathname)) {
    if (jwtToken) {
      const { isValid, isExpired } = await verifyEEIToken(jwtToken);
      
      if (isExpired) {
        // Token expired, redirect to sign-in with expired flag
        const response = NextResponse.redirect(new URL('/sign-in?expired=true', request.url));
        response.cookies.delete('jwt');
        response.cookies.delete('tokenPitch');
        return response;
      }
      
      if (isValid) {
        // User is already authenticated, redirect to dashboard
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
    
    // User not authenticated, allow access to auth pages
    return NextResponse.next();
  }

  // For all other routes, perform full token verification
  let isAuthenticated = false;
  let isTokenExpired = false;
  
  if (jwtToken) {
    const { isValid, isExpired } = await verifyEEIToken(jwtToken);
    isAuthenticated = isValid;
    isTokenExpired = isExpired;
  }

  // Handle protected routes
  if (isProtectedRoute(pathname)) {
    if (!isAuthenticated) {
      // If token is expired, clear cookies and redirect with expired flag
      if (isTokenExpired) {
        const response = NextResponse.redirect(new URL('/sign-in?expired=true', request.url));
        response.cookies.delete('jwt');
        response.cookies.delete('tokenPitch');
        return response;
      }
      
      // No token or invalid token, redirect to sign-in with callback URL
      const signInUrl = new URL('/sign-in', request.url);
      signInUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(signInUrl);
    }
    // User is authenticated, allow access
    return NextResponse.next();
  }

  // Handle public routes
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // For any other routes, allow access
  return NextResponse.next();
}

// Export as default as well to satisfy Next.js requirements
export default middleware;

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.).*)',
  ],
};
