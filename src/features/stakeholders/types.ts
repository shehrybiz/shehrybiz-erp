export const TXN_TYPES = ["Capital", "Investment", "Drawing", "Payout"] as const;

export type TxnType = (typeof TXN_TYPES)[number];

export type ShopOption = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type Stakeholder = {
  id: string;
  name_en: string;
  name_ar: string | null;
  role: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  id_details: string | null;
  associated_store_ids: string[];
  created_at: string;
};

export type StakeholderInput = {
  name_en: string;
  name_ar: string;
  role: string;
  contact_phone: string;
  contact_email: string;
  id_details: string;
  associated_store_ids: string[];
};

export type StakeholderTxn = {
  id: string;
  stakeholder_id: string;
  txn_type: TxnType;
  amount: number;
  txn_date: string;
  notes: string | null;
  created_at: string;
};

export type StakeholderTxnInput = {
  stakeholder_id: string;
  txn_type: TxnType;
  amount: number;
  txn_date: string;
  notes: string;
};
