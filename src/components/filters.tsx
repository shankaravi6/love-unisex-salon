"use client";

import { useEffect, useRef, useState } from "react";
import { fmtDate } from "@/lib/format";
import { Select } from "./ui";

/** local yyyy-mm-dd */
export const dayKey = (d: Date | string = new Date()) => new Date(d).toLocaleDateString("en-CA");

const parse = (k: string) => new Date(`${k}T12:00:00`);
const Chevron = ({ d }: { d: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/** Themed calendar popover (instead of the browser's native date input). */
export function DatePicker({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: string; // yyyy-mm-dd, "" = not set
  onChange: (v: string) => void;
  max?: string;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parse(value || dayKey()));
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const y = view.getFullYear();
  const m = view.getMonth();
  const blanks = new Date(y, m, 1).getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const move = (n: number) => setView(new Date(y, m + n, 1));
  const nav = "flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-gold/15 hover:text-gold-light";

  return (
    <div className="relative" ref={root} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <button
        type="button"
        onClick={() => {
          setView(parse(value || dayKey()));
          setOpen((o) => !o);
        }}
        className={`flex w-full min-w-36 items-center justify-between gap-3 rounded-xl border bg-surface-2 px-3.5 py-2 text-sm outline-none focus:border-gold ${
          open ? "border-gold" : "border-line"
        }`}
      >
        <span className={value ? "text-ink" : "text-muted"}>{value ? fmtDate(`${value}T12:00:00`) : "Any date"}</span>
        <span className="text-gold-light">
          <Chevron d="M4 6h16v15H4zM4 10h16M9 3v5M15 3v5" />
        </span>
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-64 rounded-xl border border-gold/30 bg-surface p-3 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)]">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" className={nav} onClick={() => move(-1)}>
              <Chevron d="M15 6l-6 6 6 6" />
            </button>
            <span className="text-sm font-semibold text-gold-light">{view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
            <button type="button" aria-label="Next month" className={nav} onClick={() => move(1)}>
              <Chevron d="M9 6l6 6-6 6" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <span key={d} className="py-1 text-muted">
                {d}
              </span>
            ))}
            {Array.from({ length: blanks }, (_, i) => (
              <span key={`b${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const k = dayKey(new Date(y, m, i + 1, 12));
              const sel = k === value;
              return (
                <button
                  key={k}
                  type="button"
                  disabled={!!max && k > max}
                  onClick={() => {
                    onChange(k);
                    setOpen(false);
                  }}
                  className={`h-8 rounded-lg transition disabled:opacity-30 ${
                    sel ? "btn-primary font-semibold" : k === dayKey() ? "border border-gold text-gold-light" : "text-ink hover:bg-gold/15"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export type Range = { from: string; to: string };
export const todayRange = (): Range => ({ from: dayKey(), to: dayKey() });
export const inRange = (key: string, r: Range) => (!r.from || key >= r.from) && (!r.to || key <= r.to);

export function DateRangeFilter({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const today = dayKey();
  const chip = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-sm transition ${active ? "border-gold bg-gold/15 text-gold-light" : "border-line text-muted hover:border-gold"}`;
  return (
    <div className="flex flex-wrap items-end gap-2">
      <DatePicker label="From" value={value.from} max={today} onChange={(from) => onChange({ from, to: value.to && value.to < from ? from : value.to })} />
      <DatePicker label="To" value={value.to} max={today} onChange={(to) => onChange({ to, from: value.from > to ? to : value.from })} />
      <button type="button" className={chip(value.from === today && value.to === today)} onClick={() => onChange(todayRange())}>
        Today
      </button>
      <button type="button" className={chip(!value.from && !value.to)} onClick={() => onChange({ from: "", to: "" })}>
        All
      </button>
    </div>
  );
}

export function Pagination({
  total,
  page,
  size,
  onPage,
  onSize,
}: {
  total: number;
  page: number;
  size: number;
  onPage: (p: number) => void;
  onSize: (s: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const btn = "rounded-lg border border-line px-3 py-1.5 transition hover:border-gold disabled:opacity-40 disabled:hover:border-line";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
      <span>{total ? `Showing ${(page - 1) * size + 1}–${Math.min(page * size, total)} of ${total}` : "0 records"}</span>
      <div className="flex items-center gap-2">
        <span>Rows</span>
        <Select compact up className="w-20" value={String(size)} onChange={(e) => onSize(Number(e.target.value))}>
          {[10, 25, 50, 100].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Prev
        </button>
        <span className="text-ink">
          {page} / {pages}
        </span>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

/** Small icon-only row action, keeps tables narrow */
export function IconButton({ label, d, danger, onClick }: { label: string; d: string; danger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-lg text-muted transition ${
        danger ? "hover:bg-red-500/10 hover:text-red-400" : "hover:bg-gold/15 hover:text-gold-light"
      }`}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </button>
  );
}

export const ICON_VIEW = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z";
export const ICON_DELETE = "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5";
