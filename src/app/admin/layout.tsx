"use client";

import { redirect } from "next/navigation";

import { Sidebar } from "@/components/admin/Sidebar";
import { useEEIUser } from "@/hooks/use-eei-auth";
import { Toaster } from "@/components/ui/sonner";
import { useEffect, useState } from "react";
import { isUserAdmin } from "@/actions/admin.actions";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoaded } = useEEIUser();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!isLoaded) return;

      // If user is not logged in, redirect to sign-in
      if (!user) {
        redirect("/sign-in");
        return;
      }

      try {
        // Use the isUserAdmin function from admin.actions.ts
        const adminCheck = await isUserAdmin(user.clerkUserId);

        // If not an admin, redirect to dashboard
        if (!adminCheck) {
          redirect("/dashboard");
          return;
        }

        setIsChecking(false);
      } catch (error) {
        console.error("Error checking admin status:", error);
        redirect("/dashboard");
      }
    };

    checkAdminStatus();
  }, [user, isLoaded]);

  if (!isLoaded || isChecking) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 overflow-y-auto">
        <main className="p-6 md:p-8 lg:p-10">{children}</main>
        <Toaster />
      </div>
    </div>
  );
}