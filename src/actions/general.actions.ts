"use server";

import axios from "axios";
import { google } from "@ai-sdk/google";
import { and, eq, ilike, count, sql } from "drizzle-orm";
import { generateText } from "ai";
import jwt from "jsonwebtoken";

import { CreateFeedbackParams, exportPitchFeedbackSchema } from "@/types/type";
import {
  practiceTemplates,
  users,
  pitchFeedback,
  pitchingSessions,
} from "@/db/schema";
import { notifyFeedbackReady } from "@/lib/notification-manager";
import { db } from "@/db/neon";

const secret_jwt = process.env.SECRET_JWT || "";

export async function verifEEIJWT(token: string) {
  try {
    const res = await axios.get(process.env.THIRD_PARTY_URL + "/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = res.data.data;

    let user = await db.query.users.findFirst({
      where: eq(users.clerkUserId, result.id),
    });

    if (!user) {
      const [{ id: insertedId }] = await db
        .insert(users)
        .values({
          email: result.email,
          name: result.name,
          clerkUserId: result.id,
          role: result.role.role_name,
        })
        .returning({ id: users.id });

      const newUser = await db.query.users.findFirst({
        where: eq(users.id, insertedId),
      });

      user = newUser;
    }

    const tokenPitch = jwt.sign(
      {
        id: user?.id || "",
        email: user?.email,
        name: user?.name,
      },
      secret_jwt
    );

    return { user, tokenPitch };
  } catch (error) {
    console.error("Error decoding JWT Token:", error);
  }
}

export async function getCurrentUser(token: string) {
  const eeiUser = await axios.get(process.env.THIRD_PARTY_URL + "/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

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
          Beginner: 1,
          Intermediate: 2,
          Advanced: 3,
        };
        return (
          (difficultyRank[a.difficulty] || 99) -
          (difficultyRank[b.difficulty] || 99)
        );
      });
      break;
    case "difficulty_desc":
      sortedTemplates.sort((a, b) => {
        // Custom sort for difficulty levels (reversed)
        const difficultyRank: Record<string, number> = {
          Beginner: 1,
          Intermediate: 2,
          Advanced: 3,
        };
        return (
          (difficultyRank[b.difficulty] || 99) -
          (difficultyRank[a.difficulty] || 99)
        );
      });
      break;
    default:
      // Default sorting - alphabetical by title
      sortedTemplates.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Apply pagination
  const paginatedTemplates = sortedTemplates.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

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
  const fallbackMessage =
    "Hello! Thank you for taking the time to speak with me today. I'm excited to learn more about the product.";

  const targetLanguage = (language || "English").trim();

  // If language is English or empty, skip translation and return the fallback
  if (!targetLanguage || targetLanguage.toLowerCase() === "english") {
    return fallbackMessage;
  }

  try {
    const response = await generateText({
      model: google("gemini-2.0-flash"),
      prompt: `
        You are a translator. You are given a message in English and you need to translate it to ${targetLanguage}. Make it short, concise, and professional.
        Only return the translated message, no other text.
        Message: ${fallbackMessage}
        `,
    });

    return response.text || fallbackMessage;
  } catch (error) {
    console.error("Translation failed in getTranslatedFirstMessage:", error);
    return fallbackMessage;
  }
}

export async function createFeedback(params: CreateFeedbackParams) {
  const { pitchingId, userId, transcript, feedbackId } = params;

  try {
    const sessionDetails = await db.query.pitchingSessions.findFirst({
      where: eq(pitchingSessions.id, pitchingId),
      with: {
        template: {
          columns: {
            id: true,
            title: true,
            scoringCategories: true,
          },
        },
      },
    });

    if (!sessionDetails?.template) {
      throw new Error("Template not found for this pitching session");
    }

    let scoringCategories: Array<{
      id: string;
      name: string;
      description: string;
      isDefault: boolean;
    }> = [];

    try {
      if (sessionDetails.template.scoringCategories) {
        const categories = sessionDetails.template.scoringCategories;
        scoringCategories =
          typeof categories === "string"
            ? JSON.parse(categories)
            : Array.isArray(categories)
              ? categories
              : [];
      }
    } catch (parseError) {
      console.error("Error parsing scoring categories:", parseError);
      scoringCategories = [
        {
          id: "product-knowledge",
          name: "Product Knowledge",
          description:
            "Understanding of the product features, benefits, and cultural significance.",
          isDefault: true,
        },
        {
          id: "market-relevance",
          name: "Market Relevance",
          description:
            "Ability to connect the product to the target market's needs and preferences.",
          isDefault: true,
        },
        {
          id: "handling-objections",
          name: "Handling Objections",
          description:
            "Skill in addressing buyer concerns (such as quality, certification, cultural fit).",
          isDefault: true,
        },
        {
          id: "negotiation-skills",
          name: "Negotiation Skills",
          description:
            "Ability to negotiate terms like pricing, shipping, and payment while maintaining margins.",
          isDefault: true,
        },
        {
          id: "logistics-payment",
          name: "Logistics and Payment Understanding",
          description:
            "Knowledge of export regulations, shipping options, and international payment methods.",
          isDefault: true,
        },
      ];
    }

    const categoriesPrompt = scoringCategories
      .map((category) => `- **${category.name}**: ${category.description}`)
      .join("\n        ");

    const categoryNames = scoringCategories.map((cat) => cat.name).join(", ");

    // Clean and filter transcript - remove empty content and non-text content
    const cleanedTranscript = transcript
      .filter((sentence: { role: string; content: string }) => {
        if (!sentence.content || sentence.content.trim().length === 0)
          return false;

        // Filter out very short or meaningless responses
        const content = sentence.content.trim();
        if (content.length < 3) return false;

        // Filter out obvious non-text content
        if (/^[^\w\s가-힣]+$/.test(content)) return false;

        return true;
      })
      .map((sentence: { role: string; content: string }) => {
        const cleanContent = sentence.content.trim();
        // Clean up the content but keep meaningful text
        return `- ${sentence.role}: ${cleanContent}`;
      })
      .join("\n");

    // Validate transcript quality
    const userMessages = transcript.filter(
      (msg: { role: string; content: string }) =>
        msg.role === "user" && msg.content.trim().length > 2
    );

    if (userMessages.length < 3) {
      throw new Error(
        "Transcript too short - need at least 3 meaningful user responses to generate feedback"
      );
    }

    // Enhanced prompt with better handling for mixed content
    // Switch from generateObject to generateText with JSON-only enforcement and robust parsing
    const systemMessage = `You are a pitching analysis API. Return ONLY a valid JSON object that matches the provided schema.
No comments, no markdown, no code fences, no extra keys. Numbers must be numbers (not strings).
Use the exact category names: ${categoryNames}.`;

    const userMessage = `
Analyze the SELLER'S performance (user role) based on their responses.

IMPORTANT CONTEXT:
- This conversation may contain mixed languages or incomplete responses
- Focus on what the seller actually communicated, even if limited
- If responses are unclear or mixed language, note this in your assessment
- Provide constructive feedback based on available evidence

Transcript:
${cleanedTranscript}

SCORING CATEGORIES (use EXACTLY these names):
${categoriesPrompt}

REQUIRED OUTPUT (JSON only):
{
  "totalScore": number (0-100, average of category scores),
  "categoryScores": {
    "${scoringCategories.map((c) => c.name).join('": number, "')}": number
  },
  "strengths": string[],
  "areasForImprovement": string[],
  "finalAssessment": string
}

SCORING GUIDELINES:
- Score 0-30: Poor/No evidence of skill
- Score 31-60: Basic/Limited demonstration
- Score 61-80: Good demonstration with room for improvement
- Score 81-100: Excellent demonstration

Return JSON only, no extra text.`;

    // Helper to safely extract a JSON object from arbitrary text
    const extractJson = (text: string) => {
      if (!text) return null;
      // Strip common code fences if present
      const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
      // Find first {...} block
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) return null;
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    };

    let feedbackResult:
      | {
          totalScore: number;
          categoryScores: Record<string, number>;
          strengths: string[];
          areasForImprovement: string[];
          finalAssessment: string;
        }
      | null = null;

    try {
      const aiRes = await generateText({
        model: google("gemini-2.0-flash"),
        temperature: 0.1,
        prompt: `${systemMessage}\n\n${userMessage}`,
      });

      const parsed = extractJson(aiRes.text);
      const validated = parsed
        ? exportPitchFeedbackSchema.safeParse(parsed)
        : { success: false as const };

      if (validated.success) {
        feedbackResult = validated.data;
      } else {
        console.warn("AI JSON did not match schema; will use fallback defaults");
      }
    } catch (err) {
      console.warn("AI generateText failed; will use fallback defaults", err);
    }

    // If still no result, use a safe default object
    if (!feedbackResult) {
      feedbackResult = {
        totalScore: 25,
        categoryScores: Object.fromEntries(
          scoringCategories.map((cat) => [cat.name, 25])
        ),
        strengths: ["Participated in the pitching exercise"],
        areasForImprovement: [
          "Provide more detailed and complete responses",
          "Maintain consistent language throughout the presentation",
          "Elaborate more on product features and benefits",
        ],
        finalAssessment:
          "The pitching session was completed but would benefit from more detailed and coherent responses.",
      };
    }

    const feedbackResultTyped = feedbackResult as {
      totalScore: number;
      categoryScores: Record<string, number>;
      strengths: string[];
      areasForImprovement: string[];
      finalAssessment: string;
    };

    // Validate the response and provide fallbacks
    if (
      !feedbackResultTyped.categoryScores ||
      Object.keys(feedbackResultTyped.categoryScores).length === 0
    ) {
      // Provide default scores if none generated
      feedbackResultTyped.categoryScores = {};
      scoringCategories.forEach((cat) => {
        feedbackResultTyped.categoryScores[cat.name] = 25; // Low score for incomplete session
      });
    }

    // Ensure all required categories are present and clamp scores
    scoringCategories.forEach((cat) => {
      const raw = feedbackResultTyped.categoryScores[cat.name];
      const num =
        typeof raw === "number"
          ? Math.max(0, Math.min(100, raw))
          : 25;
      feedbackResultTyped.categoryScores[cat.name] = num;
    });

    // Calculate totalScore if not provided or invalid
    const categoryScores = Object.values(feedbackResultTyped.categoryScores);
    const calculatedTotal = Math.round(
      categoryScores.reduce((a, b) => a + b, 0) / categoryScores.length
    );
    const totalScore =
      feedbackResultTyped.totalScore && feedbackResultTyped.totalScore > 0
        ? Math.max(0, Math.min(100, feedbackResultTyped.totalScore))
        : calculatedTotal;

    // Provide defaults for missing fields
    const strengths = feedbackResultTyped.strengths || [
      "Participated in the pitching exercise",
    ];
    const areasForImprovement = feedbackResultTyped.areasForImprovement || [
      "Provide more detailed and complete responses",
      "Maintain consistent language throughout the presentation",
      "Elaborate more on product features and benefits",
    ];
    const finalAssessment =
      feedbackResultTyped.finalAssessment ||
      "The pitching session was completed but would benefit from more detailed and coherent responses.";

    const feedbackData = {
      pitchingId: pitchingId,
      userId: userId,
      totalScore: totalScore,
      categoryScores: JSON.stringify(feedbackResult.categoryScores),
      strengths: JSON.stringify(strengths),
      areasForImprovement: JSON.stringify(areasForImprovement),
      finalAssessment: finalAssessment,
      transcript: cleanedTranscript,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let result;

    if (feedbackId) {
      result = await db
        .update(pitchFeedback)
        .set({
          ...feedbackData,
          totalScore: feedbackData.totalScore.toString(),
        })
        .where(eq(pitchFeedback.id, parseInt(feedbackId)))
        .returning();
    } else {
      result = await db
        .insert(pitchFeedback)
        .values({
          ...feedbackData,
          totalScore: feedbackData.totalScore.toString(),
        })
        .returning();

      await db
        .update(pitchingSessions)
        .set({
          status: "completed",
          completedAt: new Date(),
        })
        .where(eq(pitchingSessions.id, pitchingId));

      try {
        if (sessionDetails?.template && result[0]) {
          const strengths = JSON.parse(
            result[0].strengths as string
          ) as string[];
          const improvements = JSON.parse(
            result[0].areasForImprovement as string
          ) as string[];

          await notifyFeedbackReady(result[0].userId.toString(), {
            templateName: sessionDetails.template.title,
            feedbackId: result[0].id,
            score: parseFloat(result[0].totalScore as string),
            strengths: strengths,
            improvements: improvements,
          });
        }
      } catch (notificationError) {
        console.error(
          "Failed to send feedback notification:",
          notificationError
        );
      }
    }

    return {
      success: true,
      feedbackId: result[0].id,
      message: "Feedback created successfully",
      scoringCategories: scoringCategories,
    };
  } catch (error) {
    console.error("Detailed error in createFeedback:", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      errorStack: error instanceof Error ? error.stack : undefined,
      params: { pitchingId, userId, feedbackId },
    });
    throw new Error(
      `Failed to create feedback: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

export async function incrementUsageCount(templateId: number) {
  try {
    await db
      .update(practiceTemplates)
      .set({
        usageCount: sql`${practiceTemplates.usageCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(practiceTemplates.id, templateId));

    return { success: true };
  } catch (error) {
    console.error("Error incrementing usage count:", error);
    return { success: false, error: "Failed to increment usage count" };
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
              },
            },
          },
        },
      },
      orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
    });

    return result;
  } catch (error) {
    console.error("Error fetching user pitch feedback:", error);
    throw new Error("Failed to fetch user pitch feedback");
  }
}

export async function getCurrentUserCredit(id: number) {
  try {
    const response = await axios.get(
      process.env.THIRD_PARTY_URL + `/point/get-point/${id}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.JWT_SECRET}`,
        },
      }
    );

    const credit = response.data.data.point;

    return credit;
  } catch {
    throw new Error("Failed to fetch user credit");
  }
}
