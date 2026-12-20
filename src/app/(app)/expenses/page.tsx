"use client";

import { useState } from "react";
import { Button, Card, Input, Modal, PageHeader, Select } from "@/components/ui";
import { DatePicker, DateRangeFilter, ICON_DELETE, IconButton, Pagination, dayKey, inRange, todayRange } from "@/components/filters";
import { actions, useSession, useStore } from "@/lib/store";
import { fmtDate, inr } from "@/lib/format";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/types";

export default function ExpensesPage() {
  const { expenses } = useStore();
  const { branchId, branches } = useSession();
  const [q, setQ] = useState("");
  const [range, setRange] = useState(todayRange);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [adding, setAdding] = useState(false);

  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "—";
  const t = q.trim().toLowerCase();
  const list = expenses
    .filter(
      (e) =>
        (!branchId || e.branchId === branchId) &&
        inRange(e.date, range) &&
        (!t || e.title.toLowerCase().includes(t) || e.category.toLowerCase().includes(t)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const current = Math.min(page, Math.max(1, Math.ceil(list.length / size)));
  const rows = list.slice((current - 1) * size, current * size);
  const total = list.reduce((a, b) => a + b.amount, 0);

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle={`${branchId ? branchName(branchId) : "All branches"} · ${list.length} entries · ${inr(total)}`}
        action={<Button onClick={() => setAdding(true)}>+ Add expense</Button>}
      />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Search"
            placeholder="Title or category"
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
                <th className="px-3 py-2.5">Date</th>
                {!branchId && <th className="px-3 py-2.5">Branch</th>}
                <th className="px-3 py-2.5">Title</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id} className="border-b border-line/50 hover:bg-surface-2">
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{fmtDate(x.date)}</td>
                  {!branchId && <td className="px-3 py-2 text-muted">{branchName(x.branchId)}</td>}
                  <td className="px-3 py-2">{x.title}</td>
                  <td className="px-3 py-2">
                    <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] text-gold-light">{x.category}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium">{inr(x.amount)}</td>
                  <td className="px-2 py-2">
                    <div className="flex justify-end">
                      <IconButton
                        label={`Delete ${x.title}`}
                        d={ICON_DELETE}
                        danger
                        onClick={() => confirm(`Delete "${x.title}"?`) && actions.deleteExpense(x.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-muted">
                    No expenses for this date. Change the dates or press All.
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
      {adding && <AddExpense onClose={() => setAdding(false)} />}
    </>
  );
}

function AddExpense({ onClose }: { onClose: () => void }) {
  const { branchId, branches } = useSession();
  const [branch, setBranch] = useState(branchId ?? branches[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Other");
  const [date, setDate] = useState(() => dayKey());
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!branch) return setError("Choose a branch");
    if (!title.trim()) return setError("Enter a title");
    if (!Number.isFinite(amt) || amt <= 0) return setError("Enter a valid amount");
    const err = await actions.addExpense({ branchId: branch, title: title.trim(), amount: amt, category, date });
    if (err) return setError(err);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <h2 className="text-lg font-semibold text-gold-light">Add expense</h2>
        <Select label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Input label="Title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Shop rent" />
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input label="Amount (₹)" type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <DatePicker label="Date" value={date} max={dayKey()} onChange={setDate} />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
