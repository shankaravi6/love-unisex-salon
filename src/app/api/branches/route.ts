import { randomUUID } from "node:crypto";
import { branchFields } from "@/lib/server/branch";
import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, isDuplicate, requireAdmin } from "@/lib/server/http";

export const POST = handle(async (req) => {
  await requireAdmin();
  const fields = branchFields(await body(req));
  const db = await getDb();
  await db.branches.insertOne({ _id: randomUUID(), ...fields }).catch((e) => {
    throw isDuplicate(e) ? new HttpError(409, "Branch code already exists") : e;
  });
});
