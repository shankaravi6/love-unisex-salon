"use client";

import { useEffect, useRef, useState } from "react";
import { BillReceipt } from "@/components/Invoice";
import type { Bill, BillTemplate, Branch } from "@/lib/types";

/** A4 width in CSS pixels. The bill is always laid out at this size, then scaled to the screen. */
const PAGE_WIDTH = 794;

export function BillView({ bill, branch, template }: { bill: Bill; branch?: Branch; template: BillTemplate }) {
  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const resize = () => {
      const scale = Math.min(1, frame.current!.clientWidth / PAGE_WIDTH);
      setFit({ scale, height: sheet.current!.offsetHeight * scale });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(frame.current!);
    observer.observe(sheet.current!);
    return () => observer.disconnect();
  }, []);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const node = sheet.current!.querySelector<HTMLElement>(".print-area")!;
      const options = { pixelRatio: 2, quality: 0.95, backgroundColor: "#ffffff", style: { boxShadow: "none", margin: "0" } };
      await toJpeg(node, options); // Safari can miss fonts on the first pass
      const image = await toJpeg(node, options);

      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const height = (node.offsetHeight / node.offsetWidth) * 210;
      // a long bill continues on the next page; 1mm tolerance avoids a blank one from rounding
      for (let top = 0; top < height - 1; top += 297) {
        if (top) pdf.addPage();
        pdf.addImage(image, "JPEG", 0, -top, 210, height);
      }
      pdf.save(`${bill.invoiceNo}.pdf`);
    } catch {
      setError("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto" style={{ maxWidth: PAGE_WIDTH }}>
      <div className="no-print mb-4 flex flex-col items-center gap-2">
        <button
          onClick={download}
          disabled={busy}
          className="w-full max-w-xs rounded-xl bg-[#4a3220] px-5 py-3 text-sm font-semibold text-[#fffaf3] disabled:opacity-60"
        >
          {busy ? "Preparing…" : "Download PDF"}
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <div ref={frame} className="overflow-hidden" style={{ height: fit.height || undefined }}>
        <div ref={sheet} className="origin-top-left" style={{ width: PAGE_WIDTH, transform: `scale(${fit.scale})` }}>
          <BillReceipt bill={bill} branch={branch} template={template} />
        </div>
      </div>
    </div>
  );
}
