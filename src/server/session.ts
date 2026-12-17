import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "./config";
import { HttpError } from "./http";
import type { Role } from "./interfaces";

const COOKIE_NAME = "crystal_session";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export interface Session {
  userId: string;
  role: Role;
}

const payloadSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["manager", "employee"]),
  expires: z.number(),
});

const sign = (payload: string) => createHmac("sha256", env.SESSION_SECRET).update(payload).digest("base64url");

export async function createSession(session: Session): Promise<void> {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ ...session, expires })).toString("base64url");

  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const [payload, signature] = token?.split(".") ?? [];
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString()));
  if (!parsed.success || parsed.data.expires < Date.now()) return null;

  return { userId: parsed.data.userId, role: parsed.data.role };
}

// For API routes: throws 401/403, which `handle()` turns into a JSON response.
export async function requireRole(role?: Role): Promise<Session> {
  const session = await getSession();
  if (!session) throw new HttpError(401, "Please log in");
  if (role && session.role !== role) throw new HttpError(403, "You are not allowed to do this");
  return session;
}

// For pages: redirects instead of throwing.
export async function requirePageRole(role: Role): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== role) redirect("/");
  return session;
}