export type HandoverType = "bank_deposit" | "admin_handover";

export type ShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type CashHandover = {
  id: string;
  store_id: string;
  handover_date: string;
  handover_type: HandoverType;
  amount: number;
  slip_key: string | null;
  notes: string | null;
  verified_by_admin: boolean;
  created_at: string;
  store: ShopRef | null;
};

export type CashReconParts = {
  openingBalance: number;
  cashSales: number;
  cashExpenses: number;
  cashAdvances: number;
  cashBills: number;
};

export type CashRecon = CashReconParts & {
  storeId: string;
  date: string;
  expected: number;
  handedOver: number;
  variance: number;
  handovers: CashHandover[];
};
