export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

export const inrShort = (n: number) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${Math.round(n)}`;

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Time of day in Indian time, so the server render, the browser and the PDF always show the same time. */
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

/** GST is charged as two equal halves, CGST and SGST. An odd paisa goes to CGST so both still add up to the GST. */
export function splitGst(gst: number, rate: number) {
  const paise = Math.round(gst * 100);
  const cgst = Math.round(paise / 2);
  return [
    { name: "CGST", rate: rate / 2, amount: cgst / 100 },
    { name: "SGST", rate: rate / 2, amount: (paise - cgst) / 100 },
  ];
}
