"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { actions, useSession } from "@/lib/store";
import { Crown } from "./Crown";
import { TopBar } from "./TopBar";

const LINKS = [
  { href: "/billing", label: "Billing", icon: "M9 14l6-6M9.5 8.5h.01M14.5 13.5h.01M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16l-3-2-2 2-2-2-2 2-2-2-3 2z" },
  { href: "/bills", label: "Bill History", icon: "M12 8v4l3 3M3 12a9 9 0 1018 0 9 9 0 00-18 0z" },
  { href: "/services", label: "Services", icon: "M6 3a3 3 0 100 6 3 3 0 000-6zM6 15a3 3 0 100 6 3 3 0 000-6zM8.1 8.1L20 20M20 4L8.1 15.9" },
  { href: "/expenses", label: "Expenses", icon: "M3 7h18v12H3zM3 11h18M7 15h3" },
  { href: "/analytics", label: "Analytics", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/branches", label: "Branches", icon: "M3 21h18M6 21V8l6-4 6 4v13M10 21v-5h4v5M10 11h4" },
  { href: "/staff", label: "Staff", icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" },
  { href: "/settings", label: "Settings", icon: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4" },
];

/** Pages staff may open; admin sees everything. */
export const STAFF_PATHS = ["/billing", "/bills"];

/** `menuOpen` is for phones only, where everything but the brand row lives in a side drawer. */
export function Sidebar({ menuOpen, onMenu }: { menuOpen: boolean; onMenu: (open: boolean) => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin } = useSession();
  const links = isAdmin ? LINKS : LINKS.filter((l) => STAFF_PATHS.includes(l.href));

  // only rendered after hydration (see the app layout), so reading localStorage here is safe
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("salon-sidebar") === "collapsed";
    } catch {
      return false;
    }
  });
  // while the drawer is open: Escape closes it, the page behind stays put, and widening the window drops it
  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(width >= 48rem)");
    const onResize = () => desktop.matches && onMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onMenu(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    desktop.addEventListener("change", onResize);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      desktop.removeEventListener("change", onResize);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, onMenu]);

  function toggle() {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem("salon-sidebar", collapsed ? "open" : "collapsed");
    } catch {}
  }

  return (
    <aside className={`no-print flex shrink-0 flex-col border-b border-line bg-hex bg-surface transition-[width] duration-200 md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r ${collapsed ? "md:w-[4.75rem]" : "md:w-64"}`}>
      <div className={`flex items-center justify-between gap-2 px-5 py-4 md:py-6 ${collapsed ? "md:flex-col md:px-2" : ""}`}>
        <div className="flex items-center gap-3">
          <Crown className="h-9 w-9 shrink-0 text-gold-light" />
          <div className={collapsed ? "md:hidden" : ""}>
            <p className="font-display text-sm font-semibold uppercase leading-tight tracking-widest text-gold-gradient">
              Love Unisex
              <br />
              Salon
            </p>
            <p className="font-serif text-xs italic text-muted">Billing &amp; Management</p>
          </div>
        </div>
        <button
          onClick={() => onMenu(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition hover:border-gold hover:text-gold-light md:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <button
          onClick={toggle}
          aria-label={collapsed ? "Open sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Open sidebar" : "Collapse sidebar"}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition hover:border-gold hover:text-gold-light md:flex"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={collapsed ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
          </svg>
        </button>
      </div>
      {menuOpen && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => onMenu(false)} />}
      {/* a slide-in drawer on phones; from md up the wrapper disappears (md:contents) and these sit in the sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85%] flex-col border-r border-line bg-surface duration-200 max-md:transition-[translate,visibility] md:contents ${
          menuOpen ? "" : "max-md:invisible max-md:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-5 py-3 md:hidden">
          <p className="font-display text-sm font-semibold uppercase tracking-widest text-gold-gradient">Menu</p>
          <button
            onClick={() => onMenu(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition hover:border-gold hover:text-gold-light"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="md:hidden">
          <TopBar drawer />
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-3 md:overflow-x-auto md:py-0">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                title={l.label}
                onClick={() => onMenu(false)}
                className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm transition ${collapsed ? "md:justify-center md:px-0" : ""} ${
                  active
                    ? "bg-gold/15 font-medium text-gold-light ring-1 ring-gold/40"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <path d={l.icon} />
                </svg>
                <span className={collapsed ? "md:hidden" : ""}>{l.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className={`flex items-center justify-between gap-2 border-t border-line p-4 ${collapsed ? "md:justify-center md:p-2" : ""}`}>
          <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="text-xs capitalize text-muted">{user?.role}</p>
          </div>
          <button
            onClick={async () => {
              await actions.logout();
              router.replace("/login");
            }}
            title="Logout"
            aria-label="Logout"
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:border-gold hover:text-gold-light"
          >
            <span className={collapsed ? "md:hidden" : ""}>Logout</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={collapsed ? "hidden md:block" : "hidden"}>
              <path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
