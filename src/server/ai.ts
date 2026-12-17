import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { FocusAreaDraft, GrowthProvider, Review } from "./interfaces";
import { growthPlanSchema } from "./validation";

const TIMEOUT_MS = 20_000;
const MAX_REVIEWS = 6;

const responseJsonSchema = z.toJSONSchema(growthPlanSchema);

const systemInstruction = `You are a growth coach for an internal team. Turn a manager's monthly feedback about ONE employee into 2-3 focus areas for next month. Scores are 1-5.
Rules:
- Use only the feedback provided. Never invent events, projects, people or details.
- "evidence" must be copied word-for-word from one manager comment (a verbatim excerpt, no paraphrasing), under 300 characters.
- "action" is ONE concrete, observable step for next month (what to do and how often or by when), under 240 characters. Never give generic advice such as "communicate better".
- "title" names the focus area in under 8 words.
- Prioritise recurring themes and low scores. Most important first.
- If the feedback is too thin or vague to support a concrete focus area, return fewer items, or an empty array [].`;

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/["“”‘’']/g, "")
    .replace(/\s+/g, " ")
    .trim();

export class GeminiProvider implements GrowthProvider {
  private readonly client: GoogleGenAI;

  constructor(
    apiKey: string,
    private readonly model: string,
  ) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async suggest(history: Review[]): Promise<FocusAreaDraft[]> {
    const recent = history.slice(0, MAX_REVIEWS);
    if (recent.length === 0) return [];

    const response = await this.client.models.generateContent({
      model: this.model,
      contents: this.describe(recent),
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });

    const drafts = growthPlanSchema.parse(JSON.parse(response.text ?? ""));

    // Guard against invented evidence: keep only quotes that really appear in a manager comment.
    const grounded = drafts.filter(({ evidence }) =>
      recent.some((review) => normalize(review.comment).includes(normalize(evidence))),
    );
    if (drafts.length > 0 && grounded.length === 0) {
      throw new Error("Gemini evidence did not match any manager comment");
    }
    return grounded;
  }

  private describe(reviews: Review[]): string {
    const entries = reviews.map(
      (review) =>
        `${review.reviewMonth.slice(0, 7)} | Output Quality ${review.outputQuality}/5, Attendance ${review.attendance}/5, Teamwork ${review.teamwork}/5\nManager comment: ${review.comment}`,
    );
    return `Feedback history, newest first:\n\n${entries.join("\n\n")}`;
  }
}