import { randomUUID } from "node:crypto";
import { newShareToken } from "@/lib/server/share";
import { getDb, out } from "@/lib/server/db";
import { HttpError, body, handle, oneOf, requireUser, text } from "@/lib/server/http";

/**
 * Create a bill. Prices, GST, invoice number, branch (for staff) and "attended by"
 * are all decided here; nothing about money is trusted from the browser.
 */
export const POST = handle(async (req) => {
  const me = await requireUser();
  const data = await body(req);
  const db = await getDb();

  const branchId = me.role === "admin" ? text(data.branchId, "Branch") : (me.branchId ?? "");
  const branch = await db.branches.findOne({ _id: branchId });
  if (!branch) throw new HttpError(400, "Branch not found");

  const c = (data.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: text(c.name, "Customer name", { max: 80 }),
    mobile: text(c.mobile, "Mobile or WhatsApp number"),
    whatsapp: text(c.whatsapp, "WhatsApp number", { required: false }),
    address: text(c.address, "Address", { required: false, max: 300 }),
  };
  if (!/^\d{10}$/.test(customer.mobile)) throw new HttpError(400, "Enter a 10-digit mobile or WhatsApp number");
  if (customer.whatsapp && !/^\d{10}$/.test(customer.whatsapp))
    throw new HttpError(400, "Enter a 10-digit WhatsApp number");

  const ids = Array.isArray(data.serviceIds) ? [...new Set(data.serviceIds.map(String))] : [];
  const found = await db.services.find({ _id: { $in: ids } }).toArray();
  if (!ids.length || found.length !== ids.length)
    throw new HttpError(400, "Select at least one service. Refresh if the service list changed.");
  const items = ids.map((id) => {
    const s = found.find((x) => x._id === id)!;
    return { serviceId: s._id, name: s.name, price: s.price };
  });

  const paymentMode = oneOf(data.paymentMode, ["Cash", "UPI", "Card"] as const, "payment mode");
  const gstRate = (await db.settings.findOne({ _id: "app" }))?.gstRate ?? 0;
  const subtotal = items.reduce((a, b) => a + b.price, 0);
  const gst = Math.round(subtotal * gstRate) / 100;

  // atomic per-branch counter, so two counters billing at once never share a number
  const counter = await db.counters.findOneAndUpdate(
    { _id: `invoice:${branchId}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );

  const bill = {
    _id: randomUUID(),
    invoiceNo: `${branch.code}-${String(counter!.seq).padStart(4, "0")}`,
    branchId,
    date: new Date().toISOString(),
    customer,
    items,
    subtotal,
    gst,
    gstRate,
    total: subtotal + gst,
    paymentMode,
    attendedBy: { id: me._id, name: me.name, role: me.role },
    shareToken: newShareToken(),
  };
  await db.bills.insertOne(bill);
  return out(bill);
});
