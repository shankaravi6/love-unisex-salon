import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, num, oneOf, requireAdmin, text } from "@/lib/server/http";
import { EXPENSE_CATEGORIES } from "@/lib/types";

export const POST = handle(async (req) => {
  await requireAdmin();
  const data = await body(req);
  const date = text(data.date, "Date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Invalid date");
  const db = await getDb();
  const branchId = text(data.branchId, "Branch");
  if (!(await db.branches.findOne({ _id: branchId }))) throw new HttpError(400, "Choose a branch");

  await db.expenses.insertOne({
    _id: randomUUID(),
    branchId,
    date,
    title: text(data.title, "Title", { max: 120 }),
    category: oneOf(data.category, EXPENSE_CATEGORIES, "category"),
    amount: num(data.amount, "amount", 1),
  });
});
