import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  city: z.string().trim().max(60).optional().or(z.literal("")),
  occupation: z.string().trim().max(80).optional().or(z.literal("")),
  accountType: z.enum(["USER", "HOST"]).optional().default("USER"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  city: z.string().trim().max(60).optional().or(z.literal("")),
  occupation: z.string().trim().max(80).optional().or(z.literal("")),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  gender: z.enum(["Any", "Male", "Female", "Other", ""]).optional(),
  foodPreference: z.enum(["Any", "Veg", "Non-veg", ""]).optional(),
  avatarUrl: z.string().trim().max(500).optional().or(z.literal("")),
});

export const photoInputSchema = z.object({
  url: z.string().trim().min(1).max(500),
  alt: z.string().trim().max(150).optional().default(""),
  sortOrder: z.number().int().min(0).max(20).optional().default(0),
  isCover: z.boolean().optional().default(false),
});

export const propertySchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(120),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(2500),
  city: z.string().trim().min(2, "Select or enter a city").max(60),
  locality: z.string().trim().min(2, "Enter a locality").max(100),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  addressVisibility: z
    .enum(["HIDDEN", "AFTER_ACCEPTED", "PUBLIC"])
    .default("AFTER_ACCEPTED"),
  homeType: z.string().trim().min(2).max(40),
  roomType: z.enum(["Single", "Shared"]),
  totalBedrooms: z.coerce.number().int().min(1).max(12),
  bathrooms: z.coerce.number().int().min(1).max(10).default(1),
  currentOccupants: z.coerce.number().int().min(0).max(20),
  roomsAvailable: z.coerce.number().int().min(1).max(10),
  monthlyRent: z.coerce
    .number()
    .int()
    .min(500, "Enter a valid monthly rent")
    .max(200000),
  securityDeposit: z.coerce
    .number()
    .int()
    .min(0, "Enter a deposit amount. Use 0 if none.")
    .max(1000000),
  utilitiesCharges: z.string().trim().max(120).optional().or(z.literal("")),
  availableFrom: z.string().min(4, "Select an available date"),
  genderPreference: z.enum(["Any", "Male", "Female"]).default("Any"),
  occupantType: z.enum(["Any", "Students", "Professionals"]).default("Any"),
  preferredRoommate: z.string().trim().max(300).optional().or(z.literal("")),
  furnishing: z
    .enum(["Furnished", "Semi-furnished", "Unfurnished"])
    .default("Furnished"),
  foodPreference: z.enum(["Any", "Veg", "Non-veg"]).default("Any"),
  amenities: z.array(z.string().trim().max(40)).max(20).default([]),
  houseRules: z.string().trim().max(1000).optional().or(z.literal("")),
  whoLivesHere: z.string().trim().max(500).optional().or(z.literal("")),
  photos: z.array(photoInputSchema).max(10).default([]),
});

export const propertyStatusSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "FILLED", "REMOVED"]),
});

export const roommateProfileSchema = z.object({
  headline: z.string().trim().min(5).max(100),
  bio: z.string().trim().min(15).max(1000),
  city: z.string().trim().min(2).max(60),
  localities: z.string().trim().max(200).optional().or(z.literal("")),
  budgetMin: z.coerce.number().int().min(500).max(200000),
  budgetMax: z.coerce.number().int().min(500).max(200000),
  moveInDate: z.string().optional().or(z.literal("")),
  roomPreference: z.enum(["Single", "Shared", "Any"]).default("Any"),
  genderPreference: z.enum(["Any", "Male", "Female"]).default("Any"),
  foodPreference: z.enum(["Any", "Veg", "Non-veg"]).default("Any"),
  occupationType: z.enum(["Students", "Professionals"]).default("Professionals"),
  habits: z.array(z.string().trim().max(40)).max(12).default([]),
  isActive: z.boolean().default(true),
});

export const joinRequestSchema = z.object({
  propertyId: z.string().min(1),
  message: z
    .string()
    .trim()
    .min(10, "Write a short introduction (at least 10 characters)")
    .max(1000),
  moveInDate: z.string().optional().or(z.literal("")),
});

export const joinRequestUpdateSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "WITHDRAWN"]),
});

export const conversationSchema = z.object({
  recipientId: z.string().min(1),
  propertyId: z.string().optional().nullable(),
  initialMessage: z.string().trim().max(2000).optional(),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export const reviewSchema = z.object({
  propertyId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(8, "Write at least a short review").max(1000),
});

export const reportSchema = z.object({
  targetType: z.enum(["LISTING", "USER", "REVIEW"]),
  propertyId: z.string().optional().nullable(),
  reportedUserId: z.string().optional().nullable(),
  reviewId: z.string().optional().nullable(),
  reason: z.string().trim().min(3, "Select a reason").max(120),
  details: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const complaintSchema = z.object({
  category: z.enum(["GENERAL", "LISTING", "SAFETY", "ACCOUNT", "BILLING"]).default("GENERAL"),
  subject: z.string().trim().min(5, "Enter a brief subject").max(120),
  message: z.string().trim().min(15, "Please describe the issue").max(2000),
});

export const createAdminAccountSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(10, "Admin password must be at least 10 characters").max(128),
  role: z.enum(["MODERATOR", "ADMIN", "SUPER_ADMIN"]),
});
