import { getDb } from "@/lib/server/db";
import { handle, requireAdmin } from "@/lib/server/http";

export const DELETE = handle<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  await (await getDb()).expenses.deleteOne({ _id: id });
});
