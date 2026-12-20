import { getDb } from "@/lib/server/db";
import { HttpError, body, handle, num, requireAdmin, text } from "@/lib/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle<Ctx>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const data = await body(req);
  const service = { name: text(data.name, "Service name", { max: 80 }), price: num(data.price, "amount", 1) };
  const res = await (await getDb()).services.updateOne({ _id: id }, { $set: service });
  if (!res.matchedCount) throw new HttpError(404, "Service not found");
});

export const DELETE = handle<Ctx>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  await (await getDb()).services.deleteOne({ _id: id });
});
