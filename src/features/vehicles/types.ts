export type VehicleStatus = "active" | "inactive";

export type ShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type DriverRef = {
  id: string;
  employee_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type Vehicle = {
  id: string;
  plate_en: string | null;
  plate_ar: string | null;
  model: string | null;
  chassis_no: string | null;
  photo_key: string | null;
  store_id: string | null;
  assigned_employee_id: string | null;
  istimara_key: string | null;
  istimara_expiry: string | null;
  insurance_key: string | null;
  insurance_expiry: string | null;
  fahas_key: string | null;
  fahas_expiry: string | null;
  operating_card_key: string | null;
  operating_card_expiry: string | null;
  status: VehicleStatus;
  created_at: string;
  store: ShopRef | null;
  driver: DriverRef | null;
};

export type VehicleInput = {
  plate_en: string;
  plate_ar: string;
  model: string;
  chassis_no: string;
  store_id: string;
  assigned_employee_id: string;
  status: VehicleStatus;
  istimara_expiry: string;
  insurance_expiry: string;
  fahas_expiry: string;
  operating_card_expiry: string;
};

export type DocKind = "istimara" | "insurance" | "fahas" | "operating_card";

export type ExpiryTone = "red" | "orange" | "yellow" | "green" | "none";
