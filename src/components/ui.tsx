"use client";

import { Children, isValidElement, useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";

export function Card({ className = "", ...p }: ComponentProps<"div">) {
  return <div className={`rounded-2xl border border-line bg-surface p-5 shadow-[var(--card-shadow)] ${className}`} {...p} />;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-gold-gradient text-3xl font-semibold uppercase">{title}</h1>
        {subtitle && <p className="mt-1 font-serif text-lg italic text-muted">{subtitle}</p>}
        <div className="mt-2 h-px w-24 bg-gradient-to-r from-gold to-transparent" />
      </div>
      {action}
    </div>
  );
}

const field =
  "w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25";

export function Input({ label, error, ...p }: ComponentProps<"input"> & { label: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <input className={field} {...p} />
      {error && <span className="mt-1 block text-xs text-red-400">{error}</span>}
    </label>
  );
}

type SelectEvent = { target: { value: string } };

/**
 * Themed dropdown (replaces the native <select> popup so it follows the light/dark theme).
 * Same API as before: pass <option> children and read e.target.value in onChange.
 */
export function Select({
  label,
  value,
  onChange,
  children,
  compact,
  up,
  className = "",
}: {
  label?: string;
  value: string;
  onChange: (e: SelectEvent) => void;
  children: ReactNode;
  compact?: boolean;
  up?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  const options = Children.toArray(children)
    .filter((c): c is ReactElement<{ value?: string; children?: ReactNode }> => isValidElement(c))
    .map((c) => {
      const text = Children.toArray(c.props.children).join("");
      return { value: c.props.value !== undefined ? String(c.props.value) : text, text };
    });
  const selectedIdx = options.findIndex((o) => o.value === value);
  const selected = options[selectedIdx];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pick = (v: string) => {
    onChange({ target: { value: v } });
    setOpen(false);
  };

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setHi(Math.max(0, selectedIdx));
        return setOpen(true);
      }
      setHi((h) => (e.key === "ArrowDown" ? Math.min(options.length - 1, h + 1) : Math.max(0, h - 1)));
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      if (options[hi]) pick(options[hi].value);
    }
  }

  return (
    <div className={className} ref={root}>
      {label && <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">{label}</span>}
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => {
            setHi(Math.max(0, selectedIdx));
            setOpen((o) => !o);
          }}
          onKeyDown={onKey}
          className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-surface-2 text-left text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25 ${
            open ? "border-gold ring-2 ring-gold/25" : "border-line"
          } ${compact ? "px-3 py-1.5 text-sm" : "px-3.5 py-2.5 text-sm"}`}
        >
          <span className="truncate">{selected?.text ?? "Select…"}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`shrink-0 text-gold-light transition ${open ? "rotate-180" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {open && (
          <ul
            role="listbox"
            className={`absolute left-0 right-0 z-50 ${up ? "bottom-full mb-1.5" : "mt-1.5"} max-h-60 min-w-40 overflow-y-auto rounded-xl border border-gold/30 bg-surface p-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]`}
          >
            {options.map((o, i) => {
              const isSel = o.value === value;
              return (
                <li
                  key={o.value}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setHi(i)}
                  onClick={() => pick(o.value)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition ${
                    hi === i ? "bg-gold/15 text-gold-light" : "text-ink"
                  } ${isSel ? "font-medium" : ""}`}
                >
                  <span className="truncate">{o.text}</span>
                  {isSel && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Textarea({ label, ...p }: ComponentProps<"textarea"> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <textarea className={field} rows={2} {...p} />
    </label>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...p
}: ComponentProps<"button"> & { variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "btn-primary font-semibold uppercase tracking-wider hover:brightness-110",
    ghost: "border border-line text-ink hover:border-gold hover:text-gold-light",
    danger: "border border-red-500/30 text-red-400 hover:bg-red-500/10",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
      {...p}
    />
  );
}

export function Modal({ children, onClose, wide }: { children: ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`my-8 w-full ${wide ? "max-w-3xl" : "max-w-md"} rounded-2xl border border-gold/30 bg-surface p-6 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
