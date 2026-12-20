import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, isDuplicate, requireAdmin, text } from "@/lib/server/http";
import { hashPassword } from "@/lib/server/password";

export const POST = handle(async (req) => {
  await requireAdmin();
  const data = await body(req);
  const name = text(data.name, "Name", { max: 80 });
  const userId = text(data.userId, "User ID", { max: 50 });
  const password = typeof data.password === "string" ? data.password : "";
  if (userId.length < 3) throw new HttpError(400, "User ID must be at least 3 characters");
  if (password.length < 6 || password.length > 200) throw new HttpError(400, "Password must be at least 6 characters");

  const db = await getDb();
  const branchId = text(data.branchId, "Branch");
  if (!(await db.branches.findOne({ _id: branchId }))) throw new HttpError(400, "Assign a branch");

  await db.users
    .insertOne({
      _id: randomUUID(),
      userId,
      userIdLower: userId.toLowerCase(),
      passwordHash: await hashPassword(password),
      name,
      role: "staff",
      branchId,
    })
    .catch((e) => {
      throw isDuplicate(e) ? new HttpError(409, "User ID already taken") : e;
    });
});
