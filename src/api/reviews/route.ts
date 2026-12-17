import { handle, readJson } from "@/server/http";
import { reviewService } from "@/server/services";
import { requireRole } from "@/server/session";
import { reviewSchema } from "@/server/validation";

export function POST(request: Request) {
  return handle(async () => {
    const { userId } = await requireRole("manager");
    return reviewService.submit(userId, reviewSchema.parse(await readJson(request)));
  }, 201);
}