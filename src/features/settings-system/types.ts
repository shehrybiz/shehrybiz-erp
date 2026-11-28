import type { AppRole } from "@/lib/auth/roles";

export type SettingsShopRef = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
};

export type InstitutionSettings = {
  id: string;
  company_name_ar: string | null;
  company_name_en: string | null;
  logo_key: string | null;
  cr_number: string | null;
  tax_id: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  admin_whatsapp: string | null;
  letterhead_top_mm: number;
  letterhead_bottom_mm: number;
  watermark_opacity: number;
};

export type InstitutionInput = {
  company_name_en: string;
  company_name_ar: string;
  cr_number: string;
  tax_id: string;
  address: string;
  phone: string;
  email: string;
  admin_whatsapp: string;
  letterhead_top_mm: number;
  letterhead_bottom_mm: number;
  watermark_opacity: number;
  logo_key?: string | null;
};

export type SalesMethodSettings = {
  id: string;
  name: string;
  commission_rate: number;
  apply_commission_vat: boolean;
  is_active: boolean;
};

export type LabelPrintMode = "a4_33" | "thermal";

export type LabelPrintSettings = {
  id: string;
  mode: LabelPrintMode;
  width_mm: number;
  height_mm: number;
  name_highlight_style: string;
};

export type LabelPrintInput = {
  mode: LabelPrintMode;
  width_mm: number;
  height_mm: number;
  name_highlight_style: string;
};

export type AppUser = {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  assigned_store_id: string | null;
  is_active: boolean;
  preferred_lang: "en" | "ar";
  deleted_at: string | null;
  store: SettingsShopRef | null;
};

export type CreateUserInput = {
  email: string;
  password: string;
  full_name: string;
  role: AppRole;
  assigned_store_id: string | null;
  preferred_lang: "en" | "ar";
  is_active: boolean;
};

export type UpdateUserInput = {
  id: string;
  full_name: string;
  role: AppRole;
  assigned_store_id: string | null;
  preferred_lang: "en" | "ar";
  is_active: boolean;
  password?: string;
};

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_table: string;
  entity_id: string | null;
  before_data: unknown;
  after_data: unknown;
  created_at: string;
};

export type AuditLogFilters = {
  entityTable?: string;
  action?: string;
  entityId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
};

export type AuditLogPage = {
  rows: AuditLogRow[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export type TrashEntityTable =
  | "employees"
  | "stores"
  | "vehicles"
  | "expenses"
  | "stakeholders"
  | "tax_companies"
  | "user_profiles";

export type TrashItem = {
  id: string;
  table: TrashEntityTable;
  label: string;
  deleted_at: string;
};

export type SystemAutomationLog = {
  id: string;
  job_name: string;
  ran_at: string;
  status: string;
  detail: string | null;
};

export type GovernanceHealth = {
  trashTotal: number;
  employeesArchived: number;
  shopsArchived: number;
  vehiclesArchived: number;
  expensesArchived: number;
  companiesArchived: number;
  usersArchived: number;
  stakeholdersArchived: number;
  auditLast7d: number;
  keepAliveAt: string | null;
  keepAliveStatus: string | null;
  note: "cron_ready";
};

export type IdCardLayout = {
  show_job: boolean;
  show_shop: boolean;
  show_phone: boolean;
  show_email: boolean;
  show_iqama: boolean;
  company_override: string;
};

export type IdCardTemplate = {
  id: string;
  name: string;
  front_background_key: string | null;
  back_background_key: string | null;
  layout: IdCardLayout;
};

export type IdCardTemplateInput = {
  name: string;
  layout: IdCardLayout;
  front_background_key?: string | null;
  back_background_key?: string | null;
};
