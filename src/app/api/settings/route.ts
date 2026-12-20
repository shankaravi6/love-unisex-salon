import { getDb } from "@/lib/server/db";
import { body, handle, num, oneOf, requireAdmin, text } from "@/lib/server/http";

export const PUT = handle(async (req) => {
  await requireAdmin();
  const data = await body(req);
  const t = (data.template ?? {}) as Record<string, unknown>;
  const opt = (v: unknown, label: string, max = 100) => text(v, label, { required: false, max });

  const settings = {
    gstRate: num(data.gstRate, "GST percentage", 0, 100),
    defaultPaymentMode: oneOf(data.defaultPaymentMode, ["Cash", "UPI", "Card"] as const, "payment mode"),
    template: {
      version: 2,
      salonName: text(t.salonName, "Salon name", { max: 80 }),
      tagline: opt(t.tagline, "Tagline"),
      title: opt(t.title, "Bill title", 40),
      gstin: opt(t.gstin, "GSTIN", 15),
      footer: opt(t.footer, "Footer message", 300),
      paperSize: oneOf(t.paperSize, ["58mm", "80mm", "A4"] as const, "paper size"),
      fontSize: oneOf(t.fontSize, ["small", "medium", "large"] as const, "text size"),
      showLogo: !!t.showLogo,
      showBranchAddress: !!t.showBranchAddress,
      showPhone: !!t.showPhone,
      showCustomerAddress: !!t.showCustomerAddress,
      showAttendedBy: !!t.showAttendedBy,
      showPaymentMode: !!t.showPaymentMode,
    },
  };
  await (await getDb()).settings.updateOne({ _id: "app" }, { $set: settings }, { upsert: true });
});
