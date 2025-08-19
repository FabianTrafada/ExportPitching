"use server";

import axios from "axios";
import { google } from "@ai-sdk/google";
import { and, eq, ilike, count, sql } from "drizzle-orm";
import { generateObject, generateText } from "ai";
import jwt from "jsonwebtoken"

import { CreateFeedbackParams, exportPitchFeedbackSchema } from "@/types/type";
import { practiceTemplates, users, pitchFeedback, pitchingSessions } from "@/db/schema";
import { notifyFeedbackReady } from '@/lib/notification-manager';
import { db } from "@/db/neon";

const secret_jwt = process.env.SECRET_JWT || ''

export async function verifEEIJWT(token: string) {
  try {
    const res = await axios.get(process.env.THIRD_PARTY_URL + '/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`
      } 
    })

    const result = res.data.data

    let user = await db.query.users.findFirst({
      where: eq(users.clerkUserId, result.id),
    });

    if(!user) {
      const [{ id: insertedId }] = await db.insert(users).values({
        email: result.email,
        name: result.name,
        clerkUserId: result.id,
        role: result.role.role_name
      }).returning({ id: users.id });

      const newUser = await db.query.users.findFirst({
        where: eq(users.id, insertedId)
      })

      user = newUser
    }

    const tokenPitch = jwt.sign({
      id: user?.id || '',
      email: user?.email,
      name: user?.name
    }, secret_jwt)

    return { user, tokenPitch };
  } catch (error) {
    console.error('Error decoding JWT Token:', error);
  }
}

export async function getCurrentUser(token: string) {
  const eeiUser = await axios.get(process.env.THIRD_PARTY_URL + '/auth/me', {
    headers: {
        Authorization: `Bearer ${token}`
    } 
  })

  if (!eeiUser.data.data.id) {
    return null;
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkUserId, eeiUser.data.data.id),
  });

  return user;
}

export async function getPracticeTemplates(
  search?: string,
  difficulty?: string,
  industry?: string,
  page: number = 1,
  pageSize: number = 8,
  sortBy: string = "default"
) {
  const whereConditions = [eq(practiceTemplates.isActive, true)];

  if (search && search.trim() !== "") {
    whereConditions.push(ilike(practiceTemplates.title, `%${search}%`));
  }

  if (difficulty && difficulty.trim() !== "") {
    whereConditions.push(eq(practiceTemplates.difficulty, difficulty));
  }

  if (industry && industry.trim() !== "") {
    whereConditions.push(eq(practiceTemplates.industry, industry));
  }

  const countResult = await db
    .select({ value: count() })
    .from(practiceTemplates)
    .where(and(...whereConditions));

  const totalCount = countResult[0].value;

  // First, get all templates based on where conditions
  const templatesList = await db.query.practiceTemplates.findMany({
    where: and(...whereConditions),
  });
  
  // Apply sorting based on the sortBy parameter
  const sortedTemplates = [...templatesList]; // Create a copy to sort
  
  switch (sortBy) {
    case "popularity":
      sortedTemplates.sort((a, b) => b.usageCount - a.usageCount);
      break;
    case "newest":
      sortedTemplates.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      break;
    case "difficulty_asc":
      sortedTemplates.sort((a, b) => {
        // Custom sort for difficulty levels
        const difficultyRank: Record<string, number> = {
          "Beginner": 1,
          "Intermediate": 2,
          "Advanced": 3
        };
        return (difficultyRank[a.difficulty] || 99) - (difficultyRank[b.difficulty] || 99);
      });
      break;
    case "difficulty_desc":
      sortedTemplates.sort((a, b) => {
        // Custom sort for difficulty levels (reversed)
        const difficultyRank: Record<string, number> = {
          "Beginner": 1,
          "Intermediate": 2,
          "Advanced": 3
        };
        return (difficultyRank[b.difficulty] || 99) - (difficultyRank[a.difficulty] || 99);
      });
      break;
    default:
      // Default sorting - alphabetical by title
      sortedTemplates.sort((a, b) => a.title.localeCompare(b.title));
  }
  
  // Apply pagination
  const paginatedTemplates = sortedTemplates.slice((page - 1) * pageSize, page * pageSize);

  return {
    templates: paginatedTemplates,
    totalCount,
    totalPages: Math.ceil(totalCount / pageSize),
  };
}

export async function getUniqueDifficulties() {
  const result = await db
    .selectDistinct({ difficulty: practiceTemplates.difficulty })
    .from(practiceTemplates)
    .where(eq(practiceTemplates.isActive, true));

  return result.map((r) => r.difficulty);
}

export async function getUniqueIndustries() {
  const result = await db
    .selectDistinct({ industry: practiceTemplates.industry })
    .from(practiceTemplates)
    .where(eq(practiceTemplates.isActive, true));

  return result.map((r) => r.industry);
}

export async function getTranslatedFirstMessage(language: string) {
  const firstMessage = "Hello! Thank you for taking the time to speak with me today. I'm excited to learn more about the product."

    const response = await generateText({
      model: google("gemini-2.0-flash"),
      prompt: `
      You are a translator. You are given a message in English and you need to translate it to ${language}. Make it short, concise, and professional.
      Only return the translated message, no other text.
      Message: ${firstMessage}
      `
    })

    return response.text;
}

export async function createFeedback(params: CreateFeedbackParams) {
  const { pitchingId, userId, transcript, feedbackId } = params;

  try {
    const formattedTranscript = transcript
      .map(
        (sentence: { role: string; content: string }) =>
          `- ${sentence.role}: ${sentence.content}\n`
      )
      .join("");
    const { object } = await generateObject({
      model: google("gemini-2.0-flash", {
        structuredOutputs: true,
      }),
      schema: exportPitchFeedbackSchema,
      prompt: `
            You are an AI pitching analyzing a pitching exercise. Your task is to evaluate the seller not assistant based on structured categories. Be thorough and detailed in your analysis. Don't be lenient with the seller. If there are mistakes or areas for improvement, point them out.
        Transcript:
        ${formattedTranscript}

        Please score the candidate from 0 to 100 in the following areas. Do not add categories other than the ones provided:
        - **Product Knowledge**: Understanding of the product features, benefits, and cultural significance.
        - **Market Relevance**: Ability to connect the product to the target market's needs and preferences.
        - **Handling Objections**: Skill in addressing buyer concerns (such as quality, certification, cultural fit).
        - **Negotiation Skills**: Ability to negotiate terms like pricing, shipping, and payment while maintaining margins.
        - **Logistics and Payment Understanding**: Knowledge of export regulations, shipping options, and international payment methods.
        `,
      system:
        "You are a pitching analysis AI. Your task is to evaluate the seller not assistant based on structured categories. Be thorough and detailed in your analysis. Don't be lenient with the seller. If there are mistakes or areas for improvement, point them out.",
    });

    const feedbackData = {
      pitchingId: pitchingId,
      userId: userId,
      totalScore: object.totalScore,
      categoryScores: JSON.stringify(object.categoryScores),
      strengths: JSON.stringify(object.strengths),
      areasForImprovement: JSON.stringify(object.areasForImprovement),
      finalAssessment: object.finalAssessment,
      transcript: formattedTranscript,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let result;

    if (feedbackId) {
      result = await db
        .update(pitchFeedback)
        .set({
          ...feedbackData,
          totalScore: feedbackData.totalScore.toString()
        })
        .where(eq(pitchFeedback.id, parseInt(feedbackId)))
        .returning();
    } else {
      result = await db.insert(pitchFeedback).values({
        ...feedbackData,
        totalScore: feedbackData.totalScore.toString()
      }).returning();

      // Update pitching session status to completed
      await db.update(pitchingSessions)
        .set({
          status: "completed",
          completedAt: new Date()
        })
        .where(eq(pitchingSessions.id, pitchingId));
      
      // Send feedback ready notification
      try {
        // Get template name
        const sessionDetails = await db.query.pitchingSessions.findFirst({
          where: eq(pitchingSessions.id, pitchingId),
          with: {
            template: true,
          },
        });
        
        if (sessionDetails?.template) {
          // Send notification
          await notifyFeedbackReady(
            result[0].userId.toString(), 
            {
              templateName: sessionDetails.template.title,
              feedbackId: result[0].id,
              score: parseFloat(result[0].totalScore),
              strengths: JSON.parse(result[0].strengths),
              improvements: JSON.parse(result[0].areasForImprovement),
            }
          );
        }
      } catch (notificationError) {
        // Don't fail the whole operation if notification fails
        console.error("Failed to send feedback notification:", notificationError);
      }
    }

    return {
      success: true,
      feedbackId: result[0].id,
      message: "Feedback created successfully",
    }

  } catch (error) {
    console.error("Detailed error in createFeedback:", {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      errorStack: error instanceof Error ? error.stack : undefined,
      params: { pitchingId, userId, feedbackId }
    });
    throw new Error(`Failed to create feedback: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function incrementUsageCount(templateId: number) {
  try {
    await db
      .update(practiceTemplates)
      .set({
        usageCount: sql`${practiceTemplates.usageCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(practiceTemplates.id, templateId));
    
    return { success: true };
  } catch (error) {
    console.error('Error incrementing usage count:', error);
    return { success: false, error: 'Failed to increment usage count' };
  }
}

export async function getUserPitchFeedback(userId: number) {
  try {
    // Join pitchFeedback with pitchingSessions and practiceTemplates
    const result = await db.query.pitchFeedback.findMany({
      where: eq(pitchFeedback.userId, userId),
      with: {
        pitchingSession: {
          columns: {
            id: true,
            status: true,
            createdAt: true,
            completedAt: true,
          },
          with: {
            template: {
              columns: {
                id: true,
                title: true,
                difficulty: true,
                industry: true,
                targetMarket: true,
                imageUrl: true,
              }
            }
          }
        }
      },
      orderBy: (feedback, { desc }) => [desc(feedback.createdAt)]
    });

    return result;
  } catch (error) {
    console.error("Error fetching user pitch feedback:", error);
    throw new Error("Failed to fetch user pitch feedback");
  }
}

export async function getCurrentUserCredit(id: number) {
  try {
    const response = await axios.get(process.env.THIRD_PARTY_URL + `/point/get-point/${id}`, {
      headers: {
        Authorization: `Bearer ${process.env.JWT_SECRET}`
      }
    })

    const credit = response.data.data.point

    return credit;
  } catch {
    throw new Error("Failed to fetch user credit");
  }
}