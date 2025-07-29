"use client";

import { getCurrentUserFromToken } from "@/actions/auth.actions";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface User {
  id: number;
  name: string;
  email: string;
  credit: number; // Change from credits to credit to match database schema
  clerkUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface AuthContextType {
  user: User | null;
  isLoaded: boolean;
  isSignedIn: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useEEIUser() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useEEIUser must be used within a UserProvider');
  }
  return context;
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshUser = async () => {
    try {
      setIsLoaded(false);
      
      const jwt = localStorage.getItem('jwt');
      if (!jwt) {
        setUser(null);
        setIsLoaded(true);
        return;
      }

      const userData = await getCurrentUserFromToken(jwt);
      if (userData) {
        setUser(userData);
      } else {
        // If API call fails, token might be invalid
        signOut();
        return;
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
      // If there's an error, likely token is invalid
      signOut();
      return;
    } finally {
      setIsLoaded(true);
    }
  };

  function signOut() {
    // Clear localStorage
    localStorage.removeItem('jwt');
    localStorage.removeItem('tokenPitch');
    
    // Clear cookies
    document.cookie = 'jwt=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    document.cookie = 'tokenPitch=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    
    // Clear user state
    setUser(null);
    
    // Redirect to sign-in
    window.location.href = '/sign-in';
  }

  useEffect(() => {
    refreshUser();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    user,
    isLoaded,
    isSignedIn: !!user,
    refreshUser,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
