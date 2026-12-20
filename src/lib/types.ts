export type Service = { id: string; name: string; price: number };

export type Role = "admin" | "staff";

/** 15 characters: state code, PAN, entity number, "Z", check character. */
export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/;

export type Branch = { id: string; name: string; code: string; address: string; phone: string; gstin?: string };

export type User = {
  id: string;
  userId: string; // login id
  name: string;
  role: Role;
  branchId: string | null; // staff belong to one branch, admin has none
};

/** create / edit form. A blank password on edit keeps the old one. */
export type UserInput = { name: string; userId: string; password: string; branchId: string | null };

export type BillItem = { serviceId: string; name: string; price: number };

export type PaymentMode = "Cash" | "UPI" | "Card";

export type BillTemplate = {
  version: number; // layout version, used to upgrade saved designs
  salonName: string;
  tagline: string;
  title: string;
  gstin: string;
  footer: string;
  paperSize: "58mm" | "80mm" | "A4";
  fontSize: "small" | "medium" | "large";
  showLogo: boolean;
  showBranchAddress: boolean;
  showPhone: boolean;
  showCustomerAddress: boolean;
  showAttendedBy: boolean;
  showPaymentMode: boolean;
};

export type Settings = { gstRate: number; /* percent */ defaultPaymentMode: PaymentMode; template: BillTemplate };

export type Bill = {
  id: string;
  invoiceNo: string;
  branchId: string;
  date: string; // ISO
  customer: { name: string; mobile: string; whatsapp: string; address: string };
  items: BillItem[];
  subtotal: number;
  gst: number;
  /** percent used for this bill; older bills without it used 18 */
  gstRate?: number;
  total: number;
  paymentMode: PaymentMode;
  /** secret part of the customer's public bill link */
  shareToken?: string;
  /** who handled the bill. A copy, so history survives if the user is edited or deleted */
  attendedBy?: { id: string; name: string; role: Role };
};

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Salaries",
  "Products",
  "Electricity",
  "Marketing",
  "Maintenance",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type Expense = {
  id: string;
  branchId: string;
  date: string; // yyyy-mm-dd
  title: string;
  category: ExpenseCategory;
  amount: number;
};

export type AppState = {
  currentUserId: string | null;
  /** admin's branch filter: "all" or a branch id */
  activeBranchId: string;
  users: User[];
  branches: Branch[];
  services: Service[];
  bills: Bill[];
  expenses: Expense[];
  settings: Settings;
};
