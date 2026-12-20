import { branchFields } from "@/lib/server/branch";
import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, isDuplicate, requireAdmin } from "@/lib/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle<Ctx>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const fields = branchFields(await body(req));
  const db = await getDb();
  const res = await db.branches.updateOne({ _id: id }, { $set: fields }).catch((e) => {
    throw isDuplicate(e) ? new HttpError(409, "Branch code already exists") : e;
  });
  if (!res.matchedCount) throw new HttpError(404, "Branch not found");
});

export const DELETE = handle<Ctx>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  if ((await db.bills.findOne({ branchId: id })) || (await db.expenses.findOne({ branchId: id })))
    throw new HttpError(409, "This branch has bills or expenses and cannot be deleted");
  if (await db.users.findOne({ branchId: id })) throw new HttpError(409, "Reassign or remove this branch's staff first");
  await db.branches.deleteOne({ _id: id });
});
