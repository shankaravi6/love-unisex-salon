"use client";

import { actions, useSession, useStore } from "@/lib/store";
import { Select } from "./ui";
import { ThemeToggle } from "./ThemeToggle";

/** Top nav: staff see their (locked) branch, admin gets a branch filter. */
export function TopBar() {
  const { user, isAdmin, branch } = useSession();
  const { activeBranchId, branches } = useStore();

  return (
    <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 py-3 backdrop-blur md:px-8">
      <div className="flex items-center gap-3">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-gold-light">
          <path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        {isAdmin ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">Branch</span>
            <Select compact className="min-w-48" value={activeBranchId} onChange={(e) => actions.setActiveBranch(e.target.value)}>
              <option value="all">All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <div>
            <p className="font-display text-base font-semibold uppercase leading-tight text-gold-gradient">{branch?.name ?? "No branch assigned"}</p>
            {branch && <p className="text-xs text-muted">{branch.address}</p>}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 text-sm">
        <ThemeToggle />
        <div className="text-right">
          <span className="font-medium">{user?.name}</span>
          <span className="ml-2 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs capitalize text-gold-light">{user?.role}</span>
        </div>
      </div>
    </header>
  );
}
