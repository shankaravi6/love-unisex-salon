"use client";

import { useEffect, useSyncExternalStore } from "react";
import { EMPTY_STATE } from "./defaults";
import type { AppState, Bill, Branch, Expense, PaymentMode, Service, Settings, User, UserInput } from "./types";

/**
 * Browser-side copy of the data served by /api (MongoDB behind it).
 * The server enforces all permissions; this is only for rendering.
 */
const BRANCH_KEY = "salon-branch";
let state: AppState = EMPTY_STATE;
let status = { loaded: false, error: "" };
let loading = false;
const listeners = new Set<() => void>();
const serverStatus = { loaded: false, error: "" };

const emit = () => listeners.forEach((l) => l());
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function set(next: AppState) {
  state = next;
  emit();
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// identical requests already in flight are shared, so a double click cannot create two records
const inFlight = new Map<string, Promise<unknown>>();

function api<T>(method: string, url: string, data?: unknown): Promise<T> {
  const body = data === undefined ? undefined : JSON.stringify(data);
  const key = `${method} ${url} ${body ?? ""}`;
  let p = inFlight.get(key) as Promise<T> | undefined;
  if (!p) {
    p = (async () => {
      const res = await fetch(url, { method, body, headers: body ? { "Content-Type": "application/json" } : undefined, cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new ApiError(res.status, json.error ?? "Something went wrong");
      return json as T;
    })().finally(() => inFlight.delete(key));
    inFlight.set(key, p);
  }
  return p;
}

const signedOut = () => set({ ...EMPTY_STATE });

async function refresh() {
  try {
    const data = await api<Omit<AppState, "activeBranchId">>("GET", "/api/bootstrap");
    let active = "all";
    try {
      active = localStorage.getItem(BRANCH_KEY) ?? "all";
    } catch {}
    if (!data.branches.some((b) => b.id === active)) active = "all";
    state = { ...data, activeBranchId: active };
    status = { loaded: true, error: "" };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      state = EMPTY_STATE;
      status = { loaded: true, error: "" };
    } else {
      status = { loaded: status.loaded, error: e instanceof Error ? e.message : "Cannot reach the server" };
    }
  }
  emit();
}

/** Run a change, reload the data. Returns an error message, or null on success. */
async function mutate(method: string, url: string, data?: unknown): Promise<string | null> {
  try {
    await api(method, url, data);
    await refresh();
    return null;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) signedOut();
    return e instanceof Error ? e.message : "Something went wrong";
  }
}

/** For buttons without a form to show the error in */
async function remove(url: string) {
  const error = await mutate("DELETE", url);
  if (error) alert(error);
}

export function useStore() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY_STATE,
  );
}

/** Current user + the branch scope they are allowed to see. */
export function useSession() {
  const s = useStore();
  const user: User | null = s.users.find((u) => u.id === s.currentUserId) ?? null;
  const isAdmin = user?.role === "admin";
  // null = all branches (admin only)
  const branchId = !user ? null : isAdmin ? (s.activeBranchId === "all" ? null : s.activeBranchId) : user.branchId;
  const branch = s.branches.find((b) => b.id === branchId) ?? null;
  return { user, isAdmin, branchId, branch, branches: s.branches };
}

/** Loads the data once. `loaded` is false until the server has answered. */
export function useData() {
  const current = useSyncExternalStore(
    subscribe,
    () => status,
    () => serverStatus,
  );
  useEffect(() => {
    if (status.loaded || loading) return;
    loading = true;
    void refresh().finally(() => (loading = false));
  }, []);
  return current;
}

export const actions = {
  async login(userId: string, password: string): Promise<string | null> {
    return mutate("POST", "/api/auth/login", { userId, password });
  },
  async logout() {
    await api("POST", "/api/auth/logout").catch(() => {});
    signedOut();
  },
  setActiveBranch(id: string) {
    try {
      localStorage.setItem(BRANCH_KEY, id);
    } catch {}
    set({ ...state, activeBranchId: id });
  },

  addBranch: (b: Omit<Branch, "id">) => mutate("POST", "/api/branches", b),
  updateBranch: (b: Branch) => mutate("PUT", `/api/branches/${b.id}`, b),
  deleteBranch: (id: string) => remove(`/api/branches/${id}`),

  addUser: (u: UserInput) => mutate("POST", "/api/users", u),
  updateUser: (id: string, u: UserInput) => mutate("PUT", `/api/users/${id}`, u),
  deleteUser: (id: string) => remove(`/api/users/${id}`),

  addService: (name: string, price: number) => mutate("POST", "/api/services", { name, price }),
  updateService: (s: Service) => mutate("PUT", `/api/services/${s.id}`, s),
  deleteService: (id: string) => remove(`/api/services/${id}`),

  /** Throws with a readable message if the server rejects the bill */
  async addBill(input: { branchId: string; customer: Bill["customer"]; serviceIds: string[]; paymentMode: PaymentMode }): Promise<Bill> {
    try {
      const bill = await api<Bill>("POST", "/api/bills", input);
      if (!state.bills.some((b) => b.id === bill.id)) set({ ...state, bills: [bill, ...state.bills] });
      return bill;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) signedOut();
      throw e;
    }
  },
  deleteBill: (id: string) => remove(`/api/bills/${id}`),

  addExpense: (e: Omit<Expense, "id">) => mutate("POST", "/api/expenses", e),
  deleteExpense: (id: string) => remove(`/api/expenses/${id}`),

  saveSettings: (s: Settings) => mutate("PUT", "/api/settings", s),
};
