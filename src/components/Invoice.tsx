"use client";

import { useRef, useState } from "react";
import { downloadBillPdf } from "@/lib/pdf";
import { fmtDate, fmtDateTime, fmtTime, inr, splitGst } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Bill, BillTemplate, Branch } from "@/lib/types";
import { Crown } from "./Crown";
import { Button, Modal } from "./ui";
import { whatsappBillLink } from "@/lib/whatsapp";

const THERMAL_WIDTH = { "58mm": "58mm", "80mm": "80mm" } as const;
const FONT_SIZE = { small: 11, medium: 12.5, large: 14 } as const;

type Props = { bill: Bill; branch?: Branch; template: BillTemplate };

/**
 * The printed bill, used by the invoice popup and the Settings live preview.
 * Colours are fixed (brand brown on white) so it looks the same in both app themes.
 */
export function BillReceipt(props: Props) {
  return props.template.paperSize === "A4" ? <A4Invoice {...props} /> : <ThermalReceipt {...props} />;
}

function A4Invoice({ bill, branch, template: t }: Props) {
  const rate = bill.gstRate ?? 18;
  const gstin = branch?.gstin || t.gstin;
  const label = "text-[0.8em] font-bold uppercase tracking-wider text-[#8a6a45]";
  const meta = [
    ["Issue date", fmtDate(bill.date)],
    ["Issue time", fmtTime(bill.date)],
    ...(t.showPaymentMode ? [["Payment mode", bill.paymentMode]] : []),
    ...(t.showAttendedBy && bill.attendedBy ? [["Attended by", bill.attendedBy.name]] : []),
  ];

  return (
    <div
      className="print-area mx-auto flex aspect-[210/297] w-full max-w-[210mm] flex-col print:aspect-auto print:min-h-[296mm] bg-white p-[2.6em] text-[#2a201a] shadow-md"
      style={{ fontSize: FONT_SIZE[t.fontSize] }}
    >
      <header className="flex items-start justify-between gap-6 border-b-4 border-[#6b4a2b] pb-5">
        <div>
          <p className="font-display text-[2.3em] font-semibold uppercase leading-none text-[#6b4a2b]">{t.title || "Invoice"}</p>
          <p className="mt-2 text-[#7b6b5b]">No. {bill.invoiceNo}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            {t.showLogo && <Crown color="#8a6a45" className="h-9 w-9" />}
            <p className="font-display text-[1.6em] font-semibold uppercase text-[#6b4a2b]">{t.salonName}</p>
          </div>
          {t.tagline && <p className="font-serif text-[1.1em] italic text-[#8a6a45]">{t.tagline}</p>}
          <div className="mt-2 leading-relaxed text-[#5c4a3a]">
            {branch && <p className="font-semibold text-[#2a201a]">{branch.name}</p>}
            {branch && t.showBranchAddress && <p>{branch.address}</p>}
            {branch && t.showPhone && branch.phone && <p>Phone: {branch.phone}</p>}
            {gstin && <p className="text-[#7b6b5b]">GSTIN: {gstin}</p>}
          </div>
        </div>
      </header>

      <section className="mt-5 grid grid-cols-2 gap-8 rounded-xl bg-[#f6efe4] p-4">
        <div>
          <p className={label}>Bill to</p>
          <p className="mt-1.5 text-[1.15em] font-semibold">{bill.customer.name}</p>
          <p className="text-[#5c4a3a]">{bill.customer.mobile || bill.customer.whatsapp}</p>
          {t.showCustomerAddress && bill.customer.address && <p className="text-[#5c4a3a]">{bill.customer.address}</p>}
        </div>
        <dl>
          {meta.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-[#e3d6c4] py-1.5 last:border-0">
              <dt className="text-[#7b6b5b]">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <table className="mt-6 w-full">
        <thead>
          <tr className="border-b-2 border-[#6b4a2b] text-left text-[0.85em] font-bold text-[#6b4a2b]">
            <th className="w-8 py-2">#</th>
            <th className="py-2">Service</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Price</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, i) => (
            <tr key={i} className="border-b border-[#ece2d4]">
              <td className="py-2.5 text-[#a08d79]">{i + 1}</td>
              <td className="py-2.5">{it.name}</td>
              <td className="py-2.5 text-right">1</td>
              <td className="py-2.5 text-right">{inr(it.price)}</td>
              <td className="py-2.5 text-right font-semibold">{inr(it.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-5 flex break-inside-avoid justify-end">
        <div className="w-1/2">
          <div className="flex justify-between px-3 py-1.5">
            <span className="text-[#7b6b5b]">Subtotal</span>
            <span>{inr(bill.subtotal)}</span>
          </div>
          {splitGst(bill.gst, rate).map((g) => (
            <div key={g.name} className="flex justify-between px-3 py-1.5">
              <span className="text-[#7b6b5b]">
                {g.name} {g.rate}%
              </span>
              <span>{inr(g.amount)}</span>
            </div>
          ))}
          <div className="mt-2 flex items-center justify-between rounded-lg bg-[#4a3220] px-4 py-3 text-[#fffaf3]">
            <div className="whitespace-nowrap">
              <p className="font-semibold">Total amount</p>
              <p className="text-[0.8em] text-[#d9c3a4]">Inclusive of GST</p>
            </div>
            <p className="text-[1.7em] font-bold">{inr(bill.total)}</p>
          </div>
        </div>
      </section>

      {/* mt-auto pushes the closing block to the bottom of the page */}
      <div className="mt-auto break-inside-avoid pt-12">
        {t.footer && <p className="mb-4 whitespace-pre-line text-center font-serif text-[1.5em] italic text-[#6b4a2b]">{t.footer}</p>}
        <footer className="flex justify-between border-t border-[#ece2d4] pt-3 text-[0.8em] text-[#a08d79]">
          <span>{t.salonName}</span>
          <span>
            {t.title} {bill.invoiceNo}
          </span>
        </footer>
      </div>
    </div>
  );
}

function ThermalReceipt({ bill, branch, template: t }: Props) {
  const rate = bill.gstRate ?? 18;
  const gstin = branch?.gstin || t.gstin;
  const line = "border-t border-dashed border-[#8a6a45]";
  return (
    <div
      className="print-area mx-auto max-w-full bg-white p-4 text-[#2a201a] shadow-md"
      style={{ width: THERMAL_WIDTH[t.paperSize as "58mm" | "80mm"], fontSize: FONT_SIZE[t.fontSize] }}
    >
      <div className="text-center">
        {t.showLogo && <Crown color="#8a6a45" className="mx-auto mb-1 h-8 w-8" />}
        <p className="font-display text-[1.35em] font-semibold uppercase">{t.salonName}</p>
        {t.tagline && <p className="italic">{t.tagline}</p>}
        {branch && (
          <div>
            <p className="font-semibold">{branch.name}</p>
            {t.showBranchAddress && branch.address && <p>{branch.address}</p>}
            {t.showPhone && branch.phone && <p>Ph: {branch.phone}</p>}
          </div>
        )}
        {gstin && <p>GSTIN: {gstin}</p>}
        {t.title && <p className="mt-1 font-semibold uppercase tracking-widest">{t.title}</p>}
      </div>

      <div className={`mt-2 flex flex-wrap justify-between gap-x-3 pt-2 ${line}`}>
        <span className="font-semibold">{bill.invoiceNo}</span>
        <span>{fmtDateTime(bill.date)}</span>
      </div>
      <p>
        {bill.customer.name} · {bill.customer.mobile || bill.customer.whatsapp}
      </p>
      {t.showCustomerAddress && bill.customer.address && <p>{bill.customer.address}</p>}
      {t.showAttendedBy && bill.attendedBy && <p>Attended by: {bill.attendedBy.name}</p>}
      {t.showPaymentMode && <p>Paid by: {bill.paymentMode}</p>}

      <div className={`mt-2 space-y-0.5 pt-1 ${line}`}>
        {bill.items.map((it, i) => (
          <div key={i} className="flex justify-between gap-2">
            <span>{it.name}</span>
            <span>{inr(it.price)}</span>
          </div>
        ))}
      </div>
      <div className={`mt-1 space-y-0.5 pt-1 ${line}`}>
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{inr(bill.subtotal)}</span>
        </div>
        {splitGst(bill.gst, rate).map((g) => (
          <div key={g.name} className="flex justify-between">
            <span>
              {g.name} ({g.rate}%)
            </span>
            <span>{inr(g.amount)}</span>
          </div>
        ))}
        <div className={`flex justify-between pt-1 text-[1.2em] font-bold ${line}`}>
          <span>Total</span>
          <span>{inr(bill.total)}</span>
        </div>
      </div>
      {t.footer && <p className={`mt-3 whitespace-pre-line pt-2 text-center ${line}`}>{t.footer}</p>}
    </div>
  );
}

export function InvoiceModal({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { branches, settings } = useStore();
  const branch = branches.find((b) => b.id === bill.branchId);
  const sheet = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      await downloadBillPdf(sheet.current!, bill.invoiceNo, settings.template.paperSize);
    } catch {
      setError("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} wide>
      <div ref={sheet}>
        <BillReceipt bill={bill} branch={branch} template={settings.template} />
      </div>
      {error && <p className="no-print mt-3 text-right text-xs text-red-500">{error}</p>}
      <div className="no-print mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <WhatsAppButton bill={bill} />
        <Button variant="ghost" onClick={download} disabled={busy}>
          {busy ? "Preparing…" : "Download PDF"}
        </Button>
        <Button onClick={() => window.print()}>Print</Button>
      </div>
    </Modal>
  );
}

export function WhatsAppButton({ bill, className = "" }: { bill: Bill; className?: string }) {
  const { settings } = useStore();
  return (
    <a
      href={whatsappBillLink(bill, settings.template)}
      target="_blank"
      rel="noopener noreferrer"
      className={`rounded-xl bg-[#1f7a4d] px-5 py-2.5 text-center text-sm font-semibold text-white transition hover:brightness-110 ${className}`}
    >
      Send on WhatsApp
    </a>
  );
}

/** Shown right after a bill is generated. The bill itself opens only if asked for. */
export function BillSuccess({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const [view, setView] = useState(false);
  if (view) return <InvoiceModal bill={bill} onClose={onClose} />;
  return (
    <Modal onClose={onClose}>
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold/15 text-2xl text-gold-light">✓</div>
        <h2 className="text-lg font-semibold text-gold-light">Bill generated</h2>
        <p className="mt-1 text-sm text-muted">
          {bill.invoiceNo} · {bill.customer.name}
        </p>
        <p className="mt-3 text-3xl font-semibold">{inr(bill.total)}</p>
      </div>
      <div className="mt-6 flex flex-col gap-3">
        <WhatsAppButton bill={bill} />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => setView(true)}>
            View / Print
          </Button>
          <Button onClick={onClose}>New bill</Button>
        </div>
      </div>
    </Modal>
  );
}
