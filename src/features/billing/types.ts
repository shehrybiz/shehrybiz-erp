export type BillPaymentMethod = "Card" | "Cash" | "Transfer" | "Credit";
export type BillPaymentStatus = "unpaid" | "partial" | "paid";

export type ShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

/** Limited company fields returned by search / quick-add RPCs. */
export type TaxCompanyHit = {
  id: string;
  company_code: string | null;
  name_en: string;
  name_ar: string | null;
  tax_id: string | null;
};

/** Full company row — Admin only. */
export type TaxCompany = TaxCompanyHit & {
  cr_number: string | null;
  address: string | null;
  phone: string | null;
  phone_alt: string | null;
  email: string | null;
  salesperson_phone: string | null;
  deleted_at: string | null;
  created_at: string;
};

export type TaxCompanyInput = {
  name_en: string;
  name_ar: string;
  tax_id: string;
  cr_number: string;
  address: string;
  phone: string;
  phone_alt: string;
  email: string;
  salesperson_phone: string;
};

export type BillCompanyRef = {
  id: string;
  company_code: string | null;
  name_en: string;
  name_ar: string | null;
  tax_id: string | null;
};

export type Bill = {
  id: string;
  bill_code: string | null;
  store_id: string;
  company_id: string | null;
  bill_number: string | null;
  bill_date: string;
  payment_method: BillPaymentMethod;
  payment_status: BillPaymentStatus;
  paid_amount: number;
  amount_excl_tax: number;
  tax_amount: number;
  total_amount: number;
  zatca_qr_raw: string | null;
  created_at: string;
  store: ShopRef | null;
  company: BillCompanyRef | null;
};

export type BillInput = {
  storeId: string;
  companyId: string | null;
  billNumber: string;
  billDate: string;
  paymentMethod: BillPaymentMethod;
  paymentStatus: BillPaymentStatus;
  paidAmount: number;
  amountExclTax: number;
  taxAmount: number;
  totalAmount: number;
  zatcaQrRaw: string | null;
};

export type ZatcaDecoded = {
  sellerName: string | null;
  vatNumber: string | null;
  invoiceDate: string | null;
  totalAmount: number | null;
  taxAmount: number | null;
  raw: string;
};

export type VatQuarter = 1 | 2 | 3 | 4;

export type VatSummary = {
  year: number;
  quarter: VatQuarter;
  storeId: string | null;
  outputVat: number;
  inputVatBills: number;
  inputVatCommission: number;
  inputVat: number;
  netVat: number;
};
