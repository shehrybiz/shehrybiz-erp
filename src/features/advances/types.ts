export const ADVANCE_METHODS = ["Cash", "Card", "Transfer"] as const;

export type AdvanceMethod = (typeof ADVANCE_METHODS)[number];

export type AdvanceEmployee = {
  id: string;
  employee_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type Advance = {
  id: string;
  employee_id: string;
  store_id: string | null;
  amount: number;
  advance_date: string;
  payment_method: AdvanceMethod;
  notes: string | null;
  employee: AdvanceEmployee | null;
};
