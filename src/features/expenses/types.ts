export const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Utility/Service",
  "Maintenance",
  "Government Fees",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_METHODS = ["Cash", "Card", "Transfer"] as const;

export type ExpenseMethod = (typeof EXPENSE_METHODS)[number];
export type ExpensePaymentMethod = ExpenseMethod;

export type ShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type Expense = {
  id: string;
  store_id: string;
  category: ExpenseCategory;
  expense_date: string;
  payment_method: ExpenseMethod;
  amount: number;
  receipt_key: string | null;
  notes: string | null;
  created_at: string;
  store: ShopRef | null;
};

export type ExpenseInput = {
  store_id: string;
  category: ExpenseCategory;
  expense_date?: string;
  payment_method: ExpenseMethod;
  amount: number;
  notes: string;
};
