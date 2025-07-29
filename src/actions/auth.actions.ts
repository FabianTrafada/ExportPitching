"use server";

import { db } from "@/db/neon";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";

const secret_jwt = process.env.SECRET_JWT || '';

interface JWTPayload {
  id: number;
  email: string;
  name: string;
}

/**
 * Get current user from EEI JWT token stored in localStorage
 * This function should be called from client-side with the token
 */
export async function getCurrentUserFromToken(token: string) {
  try {
    if (!token) {
      return null;
    }

    // First verify the EEI token with their API
    const response = await fetch(process.env.THIRD_PARTY_URL + '/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('EEI token verification failed');
      return null;
    }

    const eeiData = await response.json();
    if (!eeiData || !eeiData.data || !eeiData.data.id) {
      console.error('Invalid EEI response data');
      return null;
    }

    // Get user from database using the EEI user ID
    const user = await db.query.users.findFirst({
      where: eq(users.clerkUserId, eeiData.data.id),
    });

    return user;
  } catch (error) {
    console.error('Error getting user from token:', error);
    return null;
  }
}

/**
 * Get current user compatible with existing Clerk-based functions
 * This maintains the same return structure as getCurrentUserWithClerk
 */
export async function getCurrentUserEEI(token: string) {
  const user = await getCurrentUserFromToken(token);
  
  if (!user) {
    return null;
  }

  // Return in the same format as getCurrentUserWithClerk for compatibility
  return {
    dbUser: user,
    // Mock clerkUser structure for backward compatibility
    clerkUser: {
      id: user.clerkUserId, // This is actually EEI user ID
      emailAddresses: [{ emailAddress: user.email }],
      imageUrl: user.imageUrl || '',
      firstName: user.name.split(' ')[0] || '',
      lastName: user.name.split(' ').slice(1).join(' ') || '',
      username: user.name,
    }
  };
}

/**
 * Check if user is authenticated with EEI token
 */
export async function isAuthenticated(token: string): Promise<boolean> {
  try {
    if (!token) return false;
    
    // Verify with EEI API
    const response = await fetch(process.env.THIRD_PARTY_URL + '/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Get user ID from token (for functions that need just the user ID)
 */
export async function getUserIdFromToken(token: string): Promise<number | null> {
  try {
    if (!token) return null;
    
    const decoded = jwt.verify(token, secret_jwt) as JWTPayload;
    return decoded?.id || null;
  } catch {
    return null;
  }
}
