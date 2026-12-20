import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, isDuplicate, requireAdmin, text } from "@/lib/server/http";
import { hashPassword } from "@/lib/server/password";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle<Ctx>(async (req, { params }) => {
  const me = await requireAdmin();
  const { id } = await params;
  const data = await body(req);
  const db = await getDb();
  const user = await db.users.findOne({ _id: id });
  if (!user) throw new HttpError(404, "User not found");

  const userId = text(data.userId, "User ID", { max: 50 });
  if (userId.length < 3) throw new HttpError(400, "User ID must be at least 3 characters");
  const password = typeof data.password === "string" ? data.password : ""; // blank = keep
  if (password && (password.length < 6 || password.length > 200))
    throw new HttpError(400, "Password must be at least 6 characters");

  let branchId = user.branchId;
  if (user.role === "staff") {
    branchId = text(data.branchId, "Branch");
    if (!(await db.branches.findOne({ _id: branchId }))) throw new HttpError(400, "Assign a branch");
  }

  await db.users
    .updateOne(
      { _id: id },
      {
        $set: {
          name: text(data.name, "Name", { max: 80 }),
          userId,
          userIdLower: userId.toLowerCase(),
          branchId,
          ...(password ? { passwordHash: await hashPassword(password) } : {}),
        },
      },
    )
    .catch((e) => {
      throw isDuplicate(e) ? new HttpError(409, "User ID already taken") : e;
    });
  // a new password signs that person out everywhere (except yourself right now)
  if (password && id !== me._id) await db.sessions.deleteMany({ userId: id });
});

export const DELETE = handle<Ctx>(async (_req, { params }) => {
  const me = await requireAdmin();
  const { id } = await params;
  if (id === me._id) throw new HttpError(400, "You cannot delete your own account");
  const db = await getDb();
  await db.users.deleteOne({ _id: id });
  await db.sessions.deleteMany({ userId: id });
});
