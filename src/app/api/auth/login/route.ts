import { getDb } from "@/lib/server/db";
import { HttpError, body, createSession, handle, text } from "@/lib/server/http";
import { verifyPassword } from "@/lib/server/password";

// simple brute-force guard: 10 wrong tries per user id in 15 minutes (per server process)
const failures = new Map<string, { count: number; until: number }>();

export const POST = handle(async (req) => {
  const data = await body(req);
  const userId = text(data.userId, "User ID", { max: 50 }).toLowerCase();
  const password = typeof data.password === "string" ? data.password.slice(0, 200) : "";

  const entry = failures.get(userId);
  if (entry && entry.until > Date.now() && entry.count >= 10)
    throw new HttpError(429, "Too many wrong attempts. Try again in 15 minutes.");

  const db = await getDb();
  const user = await db.users.findOne({ userIdLower: userId });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    const live = entry && entry.until > Date.now() ? entry.count : 0;
    failures.set(userId, { count: live + 1, until: Date.now() + 15 * 60 * 1000 });
    throw new HttpError(401, "Invalid user ID or password");
  }
  failures.delete(userId);
  await createSession(user._id);
});
