import { z } from "zod";
import { handle, readJson } from "@/server/http";
import { growthCoachService } from "@/server/services";
import { requireRole } from "@/server/session";
import { focusStatusSchema } from "@/server/validation";

const retrySchema = z.object({ employeeId: z.uuid() });

// Retry the AI plan. Employees retry their own (ID from the session); managers pass a team member's ID.
export function POST(request: Request) {
  return handle(async () => {
    const session = await requireRole();
    if (session.role === "employee") return growthCoachService.generateFor(session.userId);

    const { employeeId } = retrySchema.parse(await readJson(request));
    return growthCoachService.regenerateForTeamMember(session.userId, employeeId);
  });
}

// Mark a focus-area action as done / pending (employee's own areas only).
export function PATCH(request: Request) {
  return handle(async () => {
    const { userId } = await requireRole("employee");
    const { id, status } = focusStatusSchema.parse(await readJson(request));
    await growthCoachService.setStatus(userId, id, status);
    return { ok: true };
  });
}