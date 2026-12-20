import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDb, type UserDoc } from "./db";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Wrap a route handler: returns JSON and turns errors into { error } responses. */
export function handle<C>(fn: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      return Response.json((await fn(req, ctx)) ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      // let Next.js handle its own control-flow errors (prerendering)
      if (e && typeof e === "object" && "digest" in e) throw e;
      console.error(e);
      return Response.json({ error: "Server error. Check the database connection." }, { status: 500 });
    }
  };
}

// ---------- sessions (random token in an httpOnly cookie, only its hash is stored)
const COOKIE = "salon_session";
const MAX_AGE = 60 * 60 * 12; // 12 hours
const sha = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const db = await getDb();
  const token = randomBytes(32).toString("hex");
  await db.sessions.insertOne({ _id: sha(token), userId, expiresAt: new Date(Date.now() + MAX_AGE * 1000) });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).sessions.deleteOne({ _id: sha(token) });
  jar.delete(COOKIE);
}

export async function requireUser(): Promise<UserDoc> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const session = await db.sessions.findOne({ _id: sha(token), expiresAt: { $gt: new Date() } });
    const user = session && (await db.users.findOne({ _id: session.userId }));
    if (user) return user;
  }
  throw new HttpError(401, "Please sign in again");
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new HttpError(403, "Only admin can do this");
  return user;
}

// ---------- input validation
export async function body(req: Request): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") throw new HttpError(400, "Invalid request");
  return data as Record<string, unknown>;
}

export function text(value: unknown, label: string, { required = true, max = 200 } = {}) {
  const s = typeof value === "string" ? value.trim() : "";
  if (required && !s) throw new HttpError(400, `${label} is required`);
  if (s.length > max) throw new HttpError(400, `${label} is too long`);
  return s;
}

export function num(value: unknown, label: string, min: number, max = 1e9) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
    throw new HttpError(400, `Enter a valid ${label}`);
  return value;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (!allowed.includes(value as T)) throw new HttpError(400, `Invalid ${label}`);
  return value as T;
}

export const isDuplicate = (e: unknown) => (e as { code?: number }).code === 11000;
