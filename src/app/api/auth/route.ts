import { handle, readJson } from "@/server/http";
import { authService } from "@/server/services";
import { createSession, destroySession } from "@/server/session";
import { loginSchema } from "@/server/validation";

export function POST(request: Request) {
  return handle(async () => {
    const { username, password } = loginSchema.parse(await readJson(request));
    const user = await authService.login(username, password);
    await createSession({ userId: user.id, role: user.role });
    return { role: user.role };
  });
}

export function DELETE() {
  return handle(async () => {
    await destroySession();
    return { ok: true };
  });
}