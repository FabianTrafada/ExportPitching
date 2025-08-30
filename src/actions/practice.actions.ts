"use server";

import { getCurrentUser } from "@/actions/general.actions";
import { db } from "@/db/neon";
import { pitchingSessions, practiceTemplates, users } from "@/db/schema";
import { eq, and, desc, sql, count } from "drizzle-orm";

export async function startPracticeSession(id: number, token: string) {
  try {
    const user = await getCurrentUser(token);

    if (!user) {
      throw new Error("User not authenticated");
    }
    
    // Check if user has enough credits
    if (user.credit < 10) {
      return { success: false, message: "Not enough credits to start a practice session" };
    }

    // Deduct 1 credit from user
    await db
      .update(users)
      .set({
        credit: user.credit - 10,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // Increment usageCount
    await db
      .update(practiceTemplates)
      .set({
        usageCount: sql`${practiceTemplates.usageCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(practiceTemplates.id, id));

    const newSession = await db.insert(pitchingSessions).values({
      userId: user.id,
      templateId: id,
      status: "in_progress",
      createdAt: new Date(),
    }).returning();

    if(newSession && newSession[0]) {
        return { success: true, pitchingId: newSession[0].id };
    }

    return { success: false, message: "Failed to create new session" };
  } catch (error) {
    console.error("Error starting practice session:", error);
    return { success: false, message: "Failed to start practice session" };
  }
}

export async function getUserPracticeSessions(userId: number) {
  try {
    // Using select query pattern instead of findMany
    const sessions = await db
      .select()
      .from(pitchingSessions)
      .where(eq(pitchingSessions.userId, userId))
      .orderBy(desc(pitchingSessions.createdAt))
      .limit(5);

    // Load templates in a separate query
    const sessionsWithTemplates = await Promise.all(
      sessions.map(async (session) => {
        const template = await db
          .select({
            id: practiceTemplates.id,
            title: practiceTemplates.title,
            difficulty: practiceTemplates.difficulty,
            industry: practiceTemplates.industry,
            targetMarket: practiceTemplates.targetMarket,
            imageUrl: practiceTemplates.imageUrl,
          })
          .from(practiceTemplates)
          .where(eq(practiceTemplates.id, session.templateId))
          .then((results) => results[0]);

        return {
          ...session,
          template,
        };
      })
    );

    return sessionsWithTemplates;
  } catch (error) {
    console.error("Error fetching user practice sessions:", error);
    throw new Error("Failed to fetch user practice sessions");
  }
}

export async function getRecommendedTemplates(userId: number) {
  try {
    const result = await db
      .select({
        template: practiceTemplates,
        userSessionCount: count(pitchingSessions.id)
      })
      .from(practiceTemplates)
      .leftJoin(
        pitchingSessions,
        and(
          eq(pitchingSessions.templateId, practiceTemplates.id),
          eq(pitchingSessions.userId, userId)
        )
      )
      .where(eq(practiceTemplates.isActive, true))
      .groupBy(practiceTemplates.id)
      .orderBy(desc(practiceTemplates.usageCount))
      .limit(3);

    return result.map(r => r.template)
  } catch (error) {
    console.error("Error fetching recommended templates:", error);
    throw new Error("Failed to fetch recommended templates");
  }
} 