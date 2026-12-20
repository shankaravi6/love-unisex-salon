import { inr } from "./format";
import type { Bill, BillTemplate } from "./types";

/** Where customers open their bill. Must be the online address, even when billing from localhost. */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://love-unisex-salon.vercel.app";

/**
 * A wa.me link that opens a chat with the customer, the message already typed in.
 * It is sent from whichever WhatsApp account is signed in on this device,
 * so keep the branch number signed in on the branch computer.
 */
export function whatsappBillLink(bill: Bill, template: BillTemplate) {
  const lines = [
    `Hi ${bill.customer.name}, thank you for visiting ${template.salonName}.`,
    `Bill ${bill.invoiceNo}, total ${inr(bill.total)}.`,
    ...(bill.shareToken ? ["", "View and download your bill:", `${SITE_URL}/bill/${bill.shareToken}`] : []),
  ];
  const number = bill.customer.whatsapp || bill.customer.mobile;
  return `https://wa.me/91${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}
