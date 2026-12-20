"use client";

import { useState } from "react";
import { Card, Input, PageHeader } from "@/components/ui";
import { DateRangeFilter, ICON_DELETE, ICON_VIEW, IconButton, Pagination, dayKey, inRange, todayRange } from "@/components/filters";
import { InvoiceModal } from "@/components/Invoice";
import { actions, useSession, useStore } from "@/lib/store";
import { fmtDateTime, inr } from "@/lib/format";
import type { Bill } from "@/lib/types";

export default function BillsPage() {
  const { bills: allBills } = useStore();
  const { isAdmin, branchId, branches } = useSession();
  const [q, setQ] = useState("");
  const [range, setRange] = useState(todayRange);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [view, setView] = useState<Bill | null>(null);

  const showBranch = isAdmin && !branchId;
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "—";

  const t = q.trim().toLowerCase();
  const list = allBills
    .filter(
      (b) =>
        (!branchId || b.branchId === branchId) &&
        inRange(dayKey(b.date), range) &&
        (!t || b.customer.name.toLowerCase().includes(t) || b.customer.mobile.includes(t) || b.customer.whatsapp.includes(t) || b.invoiceNo.toLowerCase().includes(t)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const current = Math.min(page, Math.max(1, Math.ceil(list.length / size)));
  const rows = list.slice((current - 1) * size, current * size);
  const total = list.reduce((a, b) => a + b.total, 0);

  return (
    <>
      <PageHeader title="Bill History" subtitle={`${list.length} bills · ${inr(total)}`} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Search"
            placeholder="Name, mobile or invoice no."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <DateRangeFilter
          value={range}
          onChange={(r) => {
            setRange(r);
            setPage(1);
          }}
        />
      </div>

      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
                <th className="px-3 py-2.5">Invoice</th>
                <th className="px-3 py-2.5">Date</th>
                {showBranch && <th className="px-3 py-2.5">Branch</th>}
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Services</th>
                <th className="px-3 py-2.5">Attended by</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-line/50 hover:bg-surface-2">
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-gold-light">{b.invoiceNo}</td>
                  <td className="px-3 py-2 text-muted">{fmtDateTime(b.date)}</td>
                  {showBranch && <td className="px-3 py-2 text-muted">{branchName(b.branchId)}</td>}
                  <td className="px-3 py-2">
                    {b.customer.name}
                    <span className="block text-[11px] text-muted">{b.customer.mobile || b.customer.whatsapp}</span>
                  </td>
                  <td className="max-w-40 truncate px-3 py-2 text-muted" title={b.items.map((i) => i.name).join(", ")}>
                    {b.items.map((i) => i.name).join(", ")}
                  </td>
                  <td className="px-3 py-2">
                    {b.attendedBy ? (
                      <>
                        {b.attendedBy.name}
                        <span className="block text-[11px] capitalize text-muted">{b.attendedBy.role}</span>
                      </>
                    ) : (
                      <span className="text-muted">Not recorded</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium">{inr(b.total)}</td>
                  <td className="px-2 py-2">
                    <div className="flex justify-end">
                      <IconButton label={`View ${b.invoiceNo}`} d={ICON_VIEW} onClick={() => setView(b)} />
                      {isAdmin && (
                        <IconButton
                          label={`Delete ${b.invoiceNo}`}
                          d={ICON_DELETE}
                          danger
                          onClick={() => confirm(`Delete ${b.invoiceNo}?`) && actions.deleteBill(b.id)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-muted">
                    No bills for this date. Change the dates or press All.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          total={list.length}
          page={current}
          size={size}
          onPage={setPage}
          onSize={(s) => {
            setSize(s);
            setPage(1);
          }}
        />
      </Card>
      {view && <InvoiceModal bill={view} onClose={() => setView(null)} />}
    </>
  );
}
