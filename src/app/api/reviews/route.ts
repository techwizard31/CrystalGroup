import { HttpError, handle, readJson } from "@/server/http";
import { reviewService } from "@/server/services";
import { requireRole } from "@/server/session";
import { reviewSchema } from "@/server/validation";

export async function POST(request: Request) {
  return handle(async () => {
    const { userId } = await requireRole("manager");
    const body = await readJson(request);
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Invalid review input";
      throw new HttpError(400, message);
    }

    return reviewService.submit(userId, parsed.data);
  });
}