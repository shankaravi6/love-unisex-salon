import type { AppState, Settings } from "./types";

export const DEFAULT_SETTINGS: Settings = {
  gstRate: 5,
  defaultPaymentMode: "Cash",
  template: {
    version: 2,
    salonName: "Love Unisex Salon",
    tagline: "Style. Care. Confidence.",
    title: "Tax Invoice",
    gstin: "",
    footer: "Thank you, visit again!",
    paperSize: "A4",
    fontSize: "medium",
    showLogo: true,
    showBranchAddress: true,
    showPhone: true,
    showCustomerAddress: true,
    showAttendedBy: true,
    showPaymentMode: true,
  },
};

/** What the browser holds before the server data arrives (or when signed out). */
export const EMPTY_STATE: AppState = {
  currentUserId: null,
  activeBranchId: "all",
  users: [],
  branches: [],
  services: [],
  bills: [],
  expenses: [],
  settings: DEFAULT_SETTINGS,
};
