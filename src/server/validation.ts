import { z } from "zod";
import type { FocusAreaDraft, FocusStatus, ReviewInput, Score } from "./interfaces";

const score: z.ZodType<Score> = z.literal([1, 2, 3, 4, 5]);

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export const reviewSchema: z.ZodType<ReviewInput> = z.object({
  employeeId: z.uuid(),
  reviewMonth: z.iso.date().endsWith("-01"),
  outputQuality: score,
  attendance: score,
  teamwork: score,
  comment: z.string().trim().min(20, "Write at least 20 characters").max(1000),
});

export const focusStatusSchema: z.ZodType<{ id: string; status: FocusStatus }> = z.object({
  id: z.uuid(),
  status: z.enum(["pending", "done"]),
});

export const growthPlanSchema: z.ZodType<FocusAreaDraft[]> = z
  .array(
    z.object({
      title: z.string().min(1).max(80),
      action: z.string().min(1).max(240),
      evidence: z.string().min(1).max(300),
    }),
  )
  .max(3);
