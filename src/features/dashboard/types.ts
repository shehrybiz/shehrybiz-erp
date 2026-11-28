export type ShopOption = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type SalesTotals = {
  gross: number;
  commission: number;
  commissionVat: number;
  net: number;
};

export type CreditCounts = {
  unpaid: number;
  partial: number;
  paid: number;
  unpaidAmount: number;
};

export type PeopleCounts = {
  active: number;
  inactive: number;
  external: number;
  pendingApprovals: number;
};

export type ExpiryCounts = {
  red: number;
  orange: number;
  yellow: number;
  green: number;
};

export type PaymentMethodKey =
  | "Cash"
  | "Mada"
  | "Visa"
  | "Mastercard"
  | "Amex"
  | "Transfer";

export type PaymentMethodTotal = {
  key: PaymentMethodKey;
  gross: number;
  commission: number;
  commissionVat: number;
  net: number;
};

export type CashShopRow = {
  storeId: string;
  storeLabel: string;
  storeCode: string | null;
  sales: number;
  expenses: number;
  expected: number;
  handed: number;
  variance: number;
  locked: boolean;
};

export type ShopCompareRow = {
  storeId: string;
  storeLabel: string;
  sales: number;
  expenses: number;
};

export type ExpiryPreviewItem = {
  id: string;
  tone: "red" | "orange" | "yellow" | "green";
  label: string;
  daysLabel: string;
  href: string;
};

export type PendingPreviewItem = {
  id: string;
  name: string;
  detail: string;
};

export type VatBreakdown = {
  outputVat: number;
  inputVat: number;
  netVat: number;
};

export type DashboardSummary = {
  today: string;
  fromDate: string;
  toDate: string;
  storeId: string | null;
  todaySales: SalesTotals;
  periodSales: SalesTotals;
  expensesTotal: number;
  billsTotal: number;
  billsTaxTotal: number;
  credit: CreditCounts;
  paymentMethods: PaymentMethodTotal[];
  cashRows: CashShopRow[];
  people: PeopleCounts;
  expiry: ExpiryCounts;
  expiryPreview: ExpiryPreviewItem[];
  pendingPreview: PendingPreviewItem[];
  shopCompare: ShopCompareRow[];
  vat: VatBreakdown;
  expectedCashTotal: number;
  handedCashTotal: number;
  cashVarianceTotal: number;
  netOperatingPosition: number;
};

export type DashboardPeriodPreset = "today" | "week" | "month";
