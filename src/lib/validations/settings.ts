import * as z from "zod";

export const nameUpdateSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters"),
});

export type NameUpdateFormValues = z.infer<typeof nameUpdateSchema>;

export const notificationPreferencesSchema = z.object({
  emailNotifications: z.boolean(),
  feedbackAlerts: z.boolean(),
});

export type NotificationPreferencesFormValues = {
  emailNotifications: boolean;
  feedbackAlerts: boolean;
};

export const userProfileUpdateSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
});

export type UserProfileUpdateFormValues = z.infer<typeof userProfileUpdateSchema>;

export const emailUpdateSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email address"),
});

export type EmailUpdateFormValues = z.infer<typeof emailUpdateSchema>; 

export const scoringCategorySchema = z.object({
  id: z.string().min(1, "ID is required"),
  name: z.string().min(1, "Category name is required").max(100, "Category name must be less than 100 characters"),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  isDefault: z.boolean(),
}).refine((data) => {
  if (!data.isDefault && (!data.description || data.description.trim().length < 10)) {
    return false;
  }
  return true;
}, {
  message: "Description is required for custom categories and must be at least 10 characters",
  path: ["description"]
})

export const scoringCategoriesArraySchema = z.array(scoringCategorySchema).min(1, "At least one scoring category is required");

export const newCustomCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Category name must be less than 100 characters"),
  description: z.string().min(10, "Description must be at least 10 characters").max(500, "Description must be less than 500 characters"),
});

export const editDefaultCategoryDescriptionSchema = z.object({
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
})

export const editCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Category name is must be less than 100 characters"),
  description: z.string().min(10, "Description must be at least 10 characters").max(500, "Description must be less than 500 characters"),
});

export type ScoringCategory = z.infer<typeof scoringCategorySchema>;
export type NewCustomCategory = z.infer<typeof newCustomCategorySchema>;
export type EditDefaultCategoryDescription = z.infer<typeof editDefaultCategoryDescriptionSchema>;
export type EditCategory = z.infer<typeof editCategorySchema>;