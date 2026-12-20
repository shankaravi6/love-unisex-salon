"use client";

import { useMemo, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { BarChart, DonutChart, LineChart } from "@/components/charts";
import { useSession, useStore } from "@/lib/store";
import { inr } from "@/lib/format";

const RANGES = [
  { key: 7, label: "7 days" },
  { key: 30, label: "30 days" },
  { key: 90, label: "90 days" },
] as const;

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

export default function AnalyticsPage() {
  const { bills: allBills, expenses: allExpenses } = useStore();
  const { branchId, branch, branches } = useSession();
  const bills = useMemo(() => allBills.filter((b) => !branchId || b.branchId === branchId), [allBills, branchId]);
  const expenses = useMemo(() => allExpenses.filter((e) => !branchId || e.branchId === branchId), [allExpenses, branchId]);
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const m = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (range - 1));
    const startKey = dayKey(start);

    const bs = bills.filter((b) => dayKey(new Date(b.date)) >= startKey);
    const es = expenses.filter((e) => e.date >= startKey);
    const revenue = bs.reduce((a, b) => a + b.total, 0);
    const gst = bs.reduce((a, b) => a + b.gst, 0);
    const spent = es.reduce((a, b) => a + b.amount, 0);

    // bucket by day (7d) or by week (30d/90d)
    const step = range === 7 ? 1 : 7;
    const nb = Math.ceil(range / step);
    const buckets = Array.from({ length: nb }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i * step);
      return {
        from: dayKey(d),
        to: dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + step - 1)),
        label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        a: 0,
        b: 0,
      };
    });
    const put = (k: string, field: "a" | "b", v: number) => {
      const bk = buckets.find((x) => k >= x.from && k <= x.to);
      if (bk) bk[field] += v;
    };
    bs.forEach((b) => put(dayKey(new Date(b.date)), "a", b.total));
    es.forEach((e) => put(e.date, "b", e.amount));

    const bySvc = new Map<string, number>();
    bs.forEach((b) => b.items.forEach((i) => bySvc.set(i.name, (bySvc.get(i.name) ?? 0) + i.price)));
    const svcSorted = [...bySvc].sort((a, b) => b[1] - a[1]);
    const top = svcSorted.slice(0, 6).map(([label, value]) => ({ label, value }));
    const rest = svcSorted.slice(6).reduce((a, [, v]) => a + v, 0);
    if (rest) top.push({ label: "Others", value: rest });

    const byCat = new Map<string, number>();
    es.forEach((e) => byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount));
    const cats = [...byCat].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));

    // per-branch comparison (all branches, same date range)
    const perBranch = branches.map((br) => {
      const rev = allBills.filter((b) => b.branchId === br.id && dayKey(new Date(b.date)) >= startKey);
      const exp = allExpenses.filter((e) => e.branchId === br.id && e.date >= startKey);
      const r = rev.reduce((a, b) => a + b.total, 0);
      const g = rev.reduce((a, b) => a + b.gst, 0);
      const x = exp.reduce((a, b) => a + b.amount, 0);
      return { id: br.id, name: br.name, code: br.code, bills: rev.length, revenue: r, spent: x, profit: r - g - x };
    });

    return { revenue, gst, spent, profit: revenue - gst - spent, count: bs.length, buckets, top, cats, perBranch };
  }, [bills, expenses, allBills, allExpenses, branches, range]);

  const kpis = [
    { label: "Revenue (incl. GST)", value: inr(m.revenue) },
    { label: "Expenses", value: inr(m.spent) },
    { label: "Net profit", value: inr(m.profit), note: "Revenue − GST − expenses", good: m.profit >= 0 },
    { label: "Bills", value: String(m.count) },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle={`Revenue, expenses and service performance · ${branch ? branch.name : "All branches"}`}
        action={
          <div className="flex rounded-xl border border-line p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`rounded-lg px-3.5 py-1.5 text-sm transition ${
                  range === r.key ? "bg-gold text-on-accent font-semibold" : "text-muted hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <p className="text-xs uppercase tracking-wider text-muted">{k.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${k.good === false ? "text-red-400" : "text-gold-light"}`}>{k.value}</p>
            {k.note && <p className="mt-1 text-xs text-muted">{k.note}</p>}
          </Card>
        ))}
      </div>

      {!branchId && (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Card>
            <h2 className="mb-3 font-medium">Branch comparison</h2>
            <BarChart data={m.perBranch.map((b) => ({ label: b.code, a: b.revenue, b: b.spent }))} />
          </Card>
          <Card className="overflow-x-auto">
            <h2 className="mb-3 font-medium">Branch-wise summary</h2>
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="py-2">Branch</th>
                  <th className="py-2 text-right">Bills</th>
                  <th className="py-2 text-right">Revenue</th>
                  <th className="py-2 text-right">Expenses</th>
                  <th className="py-2 text-right">Profit</th>
                </tr>
              </thead>
              <tbody>
                {m.perBranch.map((b) => (
                  <tr key={b.id} className="border-b border-line/50">
                    <td className="py-2.5">{b.name}</td>
                    <td className="py-2.5 text-right text-muted">{b.bills}</td>
                    <td className="py-2.5 text-right">{inr(b.revenue)}</td>
                    <td className="py-2.5 text-right">{inr(b.spent)}</td>
                    <td className={`py-2.5 text-right ${b.profit < 0 ? "text-red-400" : "text-gold-light"}`}>{inr(b.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Revenue vs Expenses</h2>
            <div className="flex gap-3 text-xs text-muted">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#c2a583]" />Revenue</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#c47f6a]" />Expenses</span>
            </div>
          </div>
          <BarChart data={m.buckets} />
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Revenue trend</h2>
          <LineChart data={m.buckets.map((b) => ({ label: b.label, value: b.a }))} />
        </Card>
        <Card>
          <h2 className="mb-4 font-medium">Revenue by service</h2>
          <DonutChart data={m.top} />
        </Card>
        <Card>
          <h2 className="mb-4 font-medium">Expenses by category</h2>
          <DonutChart data={m.cats} />
        </Card>
      </div>
    </>
  );
}
