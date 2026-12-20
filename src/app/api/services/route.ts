import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/server/db";
import { body, handle, num, requireAdmin, text } from "@/lib/server/http";

export const POST = handle(async (req) => {
  await requireAdmin();
  const data = await body(req);
  const service = { name: text(data.name, "Service name", { max: 80 }), price: num(data.price, "amount", 1) };
  await (await getDb()).services.insertOne({ _id: randomUUID(), ...service });
});
