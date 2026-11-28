export type TransferEmployee = {
  id: string;
  employee_code: string | null;
  name_en: string;
  name_ar: string | null;
  store_id: string | null;
  employment_status: "active" | "inactive" | "terminated" | string;
};

export type TransferShop = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type EmployeeTransfer = {
  id: string;
  employee_id: string;
  from_store_id: string | null;
  to_store_id: string | null;
  transferred_at: string;
  notes: string | null;
  employee: TransferEmployee | null;
  from_store: TransferShop | null;
  to_store: TransferShop | null;
};
