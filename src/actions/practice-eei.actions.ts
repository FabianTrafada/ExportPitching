"use server";

import { eq, and, desc, sql } from "drizzle-orm";
import axios from "axios";

import { getCurrentUserFromToken } from "@/actions/auth.actions";
import { db } from "@/db/neon";
import { pitchingSessions, practiceTemplates } from "@/db/schema";

export async function getPracticeById(id: number) {
  try {
    const template = await db.query.practiceTemplates.findFirst({
      where: eq(practiceTemplates.id, id),
    });

    if (!template) {
      return null;
    }

    // Parse the questions string to array if it's stored as JSON string
    return {
      ...template,
      questions: typeof template.questions === 'string' 
        ? JSON.parse(template.questions) 
        : template.questions
    };
  } catch (error) {
    console.error("Error fetching practice template:", error);
    throw new Error("Failed to fetch practice template");
  }
}

export async function startPracticeSessionEEI(templateId: number, token: string) {
  try {
    const user = await getCurrentUserFromToken(token);

    if (!user) {
      return { success: false, message: "User not authenticated" };
    }

    // Get practice template details
    const [template] = await db
      .select({ title: practiceTemplates.title })
      .from(practiceTemplates)
      .where(eq(practiceTemplates.id, templateId));

    if(!template) {
      return { success: false, message: "Practice template not found" };
    }

    try {
      const response = await axios.post(process.env.THIRD_PARTY_URL + '/point/use-point', {
          name: template.title,
          user_id: parseInt(user.clerkUserId),
          quantity: 10
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.JWT_SECRET}`,
          'Content-Type': 'application/json'
        },
      });

      if(!response.status) {
        throw new Error(`External API request failed: ${response.status}`)
      }
    } catch {
      return {
        success: false,
        message: "Failed to process point deduction"
      }
    }

    // Increment usageCount for the template
    await db
      .update(practiceTemplates)
      .set({
        usageCount: sql`${practiceTemplates.usageCount} + 1`,
      })
      .where(eq(practiceTemplates.id, templateId));

    // Create new pitching session
    const [session] = await db
      .insert(pitchingSessions)
      .values({
        userId: user.id,
        templateId: templateId,
        status: "active",
        createdAt: new Date(),
      })
      .returning();

    return {
      success: true,
      pitchingId: session.id.toString(),
      message: "Practice session started successfully",
    };
  } catch (error) {
    console.error("Error starting practice session:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function getPracticeSessionsEEI(token: string, page = 1, limit = 10) {
  try {
    const user = await getCurrentUserFromToken(token);

    if (!user) {
      return { success: false, sessions: [], total: 0 };
    }

    const offset = (page - 1) * limit;

    // Get sessions with template details
    const sessions = await db
      .select({
        id: pitchingSessions.id,
        status: pitchingSessions.status,
        createdAt: pitchingSessions.createdAt,
        templateId: pitchingSessions.templateId,
        templateTitle: practiceTemplates.title,
        templateDifficulty: practiceTemplates.difficulty,
        templateIndustry: practiceTemplates.industry,
        templateTargetMarket: practiceTemplates.targetMarket,
      })
      .from(pitchingSessions)
      .leftJoin(practiceTemplates, eq(pitchingSessions.templateId, practiceTemplates.id))
      .where(eq(pitchingSessions.userId, user.id))
      .orderBy(desc(pitchingSessions.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const [totalResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pitchingSessions)
      .where(eq(pitchingSessions.userId, user.id));

    return {
      success: true,
      sessions,
      total: totalResult.count,
    };
  } catch (error) {
    console.error("Error getting practice sessions:", error);
    return { success: false, sessions: [], total: 0 };
  }
}

export async function completePracticeSessionEEI(sessionId: number, token: string) {
  try {
    const user = await getCurrentUserFromToken(token);

    if (!user) {
      return { success: false, message: "User not authenticated" };
    }

    // Update session status
    await db
      .update(pitchingSessions)
      .set({
        status: "completed",
      })
      .where(and(
        eq(pitchingSessions.id, sessionId),
        eq(pitchingSessions.userId, user.id)
      ));

    return { success: true, message: "Practice session completed" };
  } catch (error) {
    console.error("Error completing practice session:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
