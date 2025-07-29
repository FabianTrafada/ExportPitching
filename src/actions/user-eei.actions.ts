"use server";

import { db } from "@/db/neon";
import { users, notificationPreferences, pitchFeedback, pitchingSessions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserFromToken, getCurrentUserEEI } from "./auth.actions";

export async function getCurrentUserEEIAction(token: string) {
  return await getCurrentUserEEI(token);
}

export async function updateUserNameEEI(token: string, name: string) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }
    
    // Update user in the database
    const result = await db
      .update(users)
      .set({
        name: name,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();
      
    if (!result || result.length === 0) {
      return { success: false, error: "Failed to update user" };
    }
    
    // Revalidate relevant paths to ensure UI updates
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    
    return { result, success: true };
  } catch (error) {
    console.error("Error updating user name:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}

export async function updateUserProfileEEI(token: string, data: { name: string; username?: string }) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    // Update the database
    const dbResult = await db
      .update(users)
      .set({
        name: data.name,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();
      
    if (!dbResult || dbResult.length === 0) {
      return { success: false, error: "Failed to update user in database" };
    }

    // Revalidate pages to reflect changes
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard");
    
    return { success: true };
  } catch (error) {
    console.error("Error updating user profile:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}

export async function updateUserEmailEEI(token: string, email: string) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    // Update email in our database
    await db
      .update(users)
      .set({
        email: email,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
    
    // Revalidate paths
    revalidatePath("/dashboard/settings");
    
    return { 
      success: true, 
      message: "Email updated successfully." 
    };
  } catch (error) {
    console.error("Error updating user email:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}

export async function updateNotificationPreferencesEEI(token: string, preferences: {
  emailNotifications: boolean,
  feedbackAlerts: boolean,
}) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    // Check if preferences record exists
    const existingPrefs = await db.query.notificationPreferences.findFirst({
      where: eq(notificationPreferences.userId, user.id),
    });
    
    if (existingPrefs) {
      // Update existing preferences
      await db
        .update(notificationPreferences)
        .set({
          emailNotifications: preferences.emailNotifications,
          feedbackAlerts: preferences.feedbackAlerts,
          updatedAt: new Date(),
        })
        .where(eq(notificationPreferences.userId, user.id));
    } else {
      // Create new preferences record
      await db.insert(notificationPreferences).values({
        userId: user.id,
        emailNotifications: preferences.emailNotifications,
        feedbackAlerts: preferences.feedbackAlerts,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    
    // Revalidate paths
    revalidatePath("/dashboard/settings");
    
    return { success: true };
  } catch (error) {
    console.error("Error updating notification preferences:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}

export async function getUserNotificationPreferencesEEI(token: string) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return null;
    }

    // Find preferences or return defaults
    const prefs = await db.query.notificationPreferences.findFirst({
      where: eq(notificationPreferences.userId, user.id),
    });
    
    if (prefs) {
      return {
        emailNotifications: prefs.emailNotifications,
        feedbackAlerts: prefs.feedbackAlerts,
      };
    }
    
    // Return default preferences if none found
    return {
      emailNotifications: true,
      feedbackAlerts: true,
    };
  } catch (error) {
    console.error("Error getting notification preferences:", error);
    // Return default preferences on error
    return {
      emailNotifications: true,
      feedbackAlerts: true,
    };
  }
}

export async function deleteUserAccountEEI(token: string) {
  try {
    const user = await getCurrentUserFromToken(token);
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    // Delete all user-related data 
    // 1. Delete pitch feedback
    await db
      .delete(pitchFeedback)
      .where(eq(pitchFeedback.userId, user.id));
    
    // 2. Delete pitching sessions
    await db
      .delete(pitchingSessions)
      .where(eq(pitchingSessions.userId, user.id));
    
    // 3. Delete notification preferences
    await db
      .delete(notificationPreferences)
      .where(eq(notificationPreferences.userId, user.id));
    
    // 4. Delete user from database
    await db.delete(users).where(eq(users.id, user.id));
    
    return { success: true };
  } catch (error) {
    console.error("Error deleting user account:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}
