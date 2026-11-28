export type PaymentMethod = {
  id: string;
  name: string;
  commission_rate: number;
  apply_commission_vat: boolean;
};

export type SaleLine = {
  payment_method_id: string;
  gross_amount: number;
  commission_amount: number;
  commission_vat: number;
  net_amount: number;
};

export type ShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type DailySale = {
  id: string;
  store_id: string;
  sale_date: string;
  total_gross: number;
  total_commission: number;
  total_commission_vat: number;
  total_net: number;
  is_locked: boolean;
  store: ShopRef | null;
  lines: SaleLine[];
};

export type LineMath = {
  gross: number;
  commission: number;
  vat: number;
  net: number;
};
