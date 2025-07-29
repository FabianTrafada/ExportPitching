"use client";

import { useEEIUser } from "@/hooks/use-eei-auth";
import { AuthComponentsProps } from "@/types/type";

export function SignedIn({ children }: AuthComponentsProps) {
    const { isSignedIn, isLoaded } = useEEIUser();

    if (!isLoaded) {
        return (
            <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500"></div>
            </div>
        );
    }

    if (!isSignedIn) {
        return null;
    }

    return <>{children}</>;
}

export function SignedOut({ children }: AuthComponentsProps) {
    const { isSignedIn, isLoaded } = useEEIUser();

    if (!isLoaded) {
        return (
            <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500"></div>
            </div>
        );
    }

    if (isSignedIn) {
        return null;
    }

    return <>{children}</>;
}