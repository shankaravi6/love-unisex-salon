import { fmtDateTime, inr, splitGst } from "./format";
import type { Bill, BillTemplate, Branch } from "./types";

/**
 * A wa.me link that opens a chat with the customer, the bill already typed in.
 * It is sent from whichever WhatsApp account is signed in on this device,
 * so keep the branch number signed in on the branch computer.
 */
export function whatsappBillLink(bill: Bill, template: BillTemplate, branch?: Branch) {
  const gstin = branch?.gstin || template.gstin;
  const lines = [
    `*${template.salonName}*${branch ? ` - ${branch.name}` : ""}`,
    branch?.address || undefined,
    branch?.phone ? `Phone: ${branch.phone}` : undefined,
    gstin ? `GSTIN: ${gstin}` : undefined,
    "",
    `*${template.title || "Invoice"} ${bill.invoiceNo}*`,
    fmtDateTime(bill.date),
    `Customer: ${bill.customer.name}`,
    "",
    ...bill.items.map((i) => `${i.name} - ${inr(i.price)}`),
    "",
    `Subtotal: ${inr(bill.subtotal)}`,
    ...splitGst(bill.gst, bill.gstRate ?? 18).map((g) => `${g.name} ${g.rate}%: ${inr(g.amount)}`),
    `*Total: ${inr(bill.total)}*`,
    `Paid by: ${bill.paymentMode}`,
    template.footer ? `\n${template.footer}` : undefined,
  ];
  // unset details are undefined; blank lines are kept as spacing
  const text = lines.filter((l) => l !== undefined).join("\n");
  const number = bill.customer.whatsapp || bill.customer.mobile;
  return `https://wa.me/91${number}?text=${encodeURIComponent(text)}`;
}
