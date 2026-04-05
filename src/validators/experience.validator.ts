import { z } from "zod";

export const createExperienceSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  location: z.string().min(1, "Location is required"),
  price: z.number().int().min(0, "Price must be 0 or more"),
  start_time: z.string().datetime({
    message: "start_time must be a valid ISO datetime",
  }),
});

export const listExperiencesSchema = z.object({
  location: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type ListExperiencesInput = z.infer<typeof listExperiencesSchema>;
