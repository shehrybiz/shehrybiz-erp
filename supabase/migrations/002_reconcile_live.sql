-- Reconcile a database that already has public.user_profiles
-- (created so the first admin could sign in) with 001_initial_schema.sql.
-- Safe to re-run: tables, triggers, policies, and constraints are guarded.

-- SehryBiz ERP — Phase 1 initial schema
-- Soft-delete, auto-codes, STRICT RLS, tax search RPC, audit helpers

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers: updated_at
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Sequences & auto-code triggers
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.seq_store_code START 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_employee_code START 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_bill_code START 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_tax_company_code START 1;

CREATE OR REPLACE FUNCTION public.trg_set_store_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.store_code IS NULL OR btrim(NEW.store_code) = '' THEN
    NEW.store_code := 'SHP-' || lpad(nextval('public.seq_store_code')::text, 3, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_set_employee_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.employee_code IS NULL OR btrim(NEW.employee_code) = '' THEN
    NEW.employee_code := 'EMP-' || lpad(nextval('public.seq_employee_code')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_set_bill_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.bill_code IS NULL OR btrim(NEW.bill_code) = '' THEN
    NEW.bill_code := 'BILL-' || lpad(nextval('public.seq_bill_code')::text, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_set_tax_company_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.company_code IS NULL OR btrim(NEW.company_code) = '' THEN
    NEW.company_code := 'TAX-' || lpad(nextval('public.seq_tax_company_code')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- System & Settings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.institution_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name_ar text,
  company_name_en text,
  logo_key text,
  cr_number text,
  tax_id text,
  address text,
  phone text,
  email text,
  letterhead_top_mm numeric(8,2) DEFAULT 0,
  letterhead_bottom_mm numeric(8,2) DEFAULT 0,
  watermark_opacity numeric(4,3) DEFAULT 0.08,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.id_card_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'default',
  front_background_key text,
  back_background_key text,
  layout_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.label_print_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL DEFAULT 'a4_33'
    CHECK (mode IN ('a4_33', 'thermal')),
  width_mm numeric(8,2),
  height_mm numeric(8,2),
  name_highlight_style text,
  printer_name_a4 text,
  printer_name_thermal text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_code text UNIQUE,
  name_en text NOT NULL,
  name_ar text,
  category text,
  photo_key text,
  google_map_url text,
  cr_expiry date,
  license_expiry date,
  rent_expiry date,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS stores_set_code ON public.stores;
CREATE TRIGGER stores_set_code
  BEFORE INSERT ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_store_code();

DROP TRIGGER IF EXISTS stores_set_updated_at ON public.stores;
CREATE TRIGGER stores_set_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- user_profiles already exists for the first admin.
-- Attach the store foreign key without recreating the table or its row.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_assigned_store_id_fkey'
  ) THEN
    ALTER TABLE public.user_profiles
      ADD CONSTRAINT user_profiles_assigned_store_id_fkey
      FOREIGN KEY (assigned_store_id) REFERENCES public.stores (id);
  END IF;
END $$;

DROP TRIGGER IF EXISTS user_profiles_set_updated_at ON public.user_profiles;
CREATE TRIGGER user_profiles_set_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users (id),
  action text NOT NULL,
  entity_table text NOT NULL,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.system_automation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name text NOT NULL,
  ran_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL,
  detail text
);

-- ---------------------------------------------------------------------------
-- Auth helpers (security definer)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles up
    WHERE up.id = auth.uid()
      AND up.is_active = true
      AND up.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles up
    WHERE up.id = auth.uid()
      AND up.role = 'admin'
      AND up.is_active = true
      AND up.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.current_store_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT up.assigned_store_id
  FROM public.user_profiles up
  WHERE up.id = auth.uid()
    AND up.is_active = true
    AND up.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.write_audit_log(
  p_action text,
  p_entity_table text,
  p_entity_id uuid,
  p_before jsonb DEFAULT NULL,
  p_after jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, before_data, after_data)
  VALUES (auth.uid(), p_action, p_entity_table, p_entity_id, p_before, p_after);
END;
$$;

-- ---------------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_en text,
  plate_ar text,
  model text,
  chassis_no text,
  photo_key text,
  store_id uuid REFERENCES public.stores (id),
  assigned_employee_id uuid,
  istimara_key text,
  istimara_expiry date,
  insurance_key text,
  insurance_expiry date,
  fahas_key text,
  fahas_expiry date,
  operating_card_key text,
  operating_card_expiry date,
  status text DEFAULT 'active',
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS vehicles_set_updated_at ON public.vehicles;
CREATE TRIGGER vehicles_set_updated_at
  BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Employees & Payroll
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code text UNIQUE,
  name_en text NOT NULL,
  name_ar text,
  email text,
  date_of_joining date,
  iqama_number text,
  bank_name text,
  iban text,
  photo_key text,
  store_id uuid REFERENCES public.stores (id),
  job_position text,
  phone text,
  address text,
  saudi_id_key text,
  saudi_id_expiry date,
  baladiya_key text,
  baladiya_expiry date,
  is_external boolean NOT NULL DEFAULT false,
  external_employer_name text,
  external_employer_phone text,
  care_of_details text,
  approval_status text NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  employment_status text NOT NULL DEFAULT 'active'
    CHECK (employment_status IN ('active', 'inactive', 'terminated')),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS employees_set_code ON public.employees;
CREATE TRIGGER employees_set_code
  BEFORE INSERT ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_employee_code();

DROP TRIGGER IF EXISTS employees_set_updated_at ON public.employees;
CREATE TRIGGER employees_set_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicles_assigned_employee_fk') THEN
    ALTER TABLE public.vehicles
      ADD CONSTRAINT vehicles_assigned_employee_fk
      FOREIGN KEY (assigned_employee_id) REFERENCES public.employees (id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.employee_salaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE CASCADE,
  base_salary numeric(14,2) NOT NULL DEFAULT 0,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS employee_salaries_set_updated_at ON public.employee_salaries;
CREATE TRIGGER employee_salaries_set_updated_at
  BEFORE UPDATE ON public.employee_salaries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.employee_advances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id),
  store_id uuid REFERENCES public.stores (id),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  advance_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text,
  notes text,
  created_by uuid REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employee_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id),
  from_store_id uuid REFERENCES public.stores (id),
  to_store_id uuid REFERENCES public.stores (id),
  transferred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users (id),
  notes text
);

CREATE TABLE IF NOT EXISTS public.monthly_payrolls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id),
  period_year int NOT NULL,
  period_month int NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  base_salary numeric(14,2) NOT NULL DEFAULT 0,
  bonus numeric(14,2) NOT NULL DEFAULT 0,
  advances numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  net_salary numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, period_year, period_month)
);

DROP TRIGGER IF EXISTS monthly_payrolls_set_updated_at ON public.monthly_payrolls;
CREATE TRIGGER monthly_payrolls_set_updated_at
  BEFORE UPDATE ON public.monthly_payrolls
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.salary_notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_id uuid REFERENCES public.monthly_payrolls (id),
  employee_id uuid REFERENCES public.employees (id),
  channel text NOT NULL DEFAULT 'email',
  sent_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL,
  detail text
);

-- ---------------------------------------------------------------------------
-- Sales, Cash, Billing & Finance
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sales_payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  commission_rate numeric(8,4) NOT NULL DEFAULT 0,
  apply_commission_vat boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS sales_payment_methods_set_updated_at ON public.sales_payment_methods;
CREATE TRIGGER sales_payment_methods_set_updated_at
  BEFORE UPDATE ON public.sales_payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.daily_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores (id),
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  total_gross numeric(14,2) NOT NULL DEFAULT 0,
  total_commission numeric(14,2) NOT NULL DEFAULT 0,
  total_commission_vat numeric(14,2) NOT NULL DEFAULT 0,
  total_net numeric(14,2) NOT NULL DEFAULT 0,
  is_locked boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, sale_date)
);

DROP TRIGGER IF EXISTS daily_sales_set_updated_at ON public.daily_sales;
CREATE TRIGGER daily_sales_set_updated_at
  BEFORE UPDATE ON public.daily_sales
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.daily_sale_breakdowns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_sale_id uuid NOT NULL REFERENCES public.daily_sales (id) ON DELETE CASCADE,
  payment_method_id uuid NOT NULL REFERENCES public.sales_payment_methods (id),
  gross_amount numeric(14,2) NOT NULL DEFAULT 0,
  commission_amount numeric(14,2) NOT NULL DEFAULT 0,
  commission_vat numeric(14,2) NOT NULL DEFAULT 0,
  net_amount numeric(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.cash_handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores (id),
  handover_date date NOT NULL DEFAULT CURRENT_DATE,
  handover_type text NOT NULL CHECK (handover_type IN ('bank_deposit', 'admin_handover')),
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  slip_key text,
  notes text,
  created_by uuid REFERENCES auth.users (id),
  verified_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tax_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_code text UNIQUE,
  name_en text NOT NULL,
  name_ar text,
  tax_id text,
  cr_number text,
  address text,
  phone text,
  phone_alt text,
  email text,
  salesperson_phone text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS tax_companies_set_code ON public.tax_companies;
CREATE TRIGGER tax_companies_set_code
  BEFORE INSERT ON public.tax_companies
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_tax_company_code();

DROP TRIGGER IF EXISTS tax_companies_set_updated_at ON public.tax_companies;
CREATE TRIGGER tax_companies_set_updated_at
  BEFORE UPDATE ON public.tax_companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_code text UNIQUE,
  store_id uuid NOT NULL REFERENCES public.stores (id),
  company_id uuid REFERENCES public.tax_companies (id),
  bill_number text,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text NOT NULL
    CHECK (payment_method IN ('Card', 'Cash', 'Transfer', 'Credit')),
  payment_status text NOT NULL DEFAULT 'paid'
    CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  amount_excl_tax numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  zatca_qr_raw text,
  created_by uuid REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS bills_set_code ON public.bills;
CREATE TRIGGER bills_set_code
  BEFORE INSERT ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.trg_set_bill_code();

DROP TRIGGER IF EXISTS bills_set_updated_at ON public.bills;
CREATE TRIGGER bills_set_updated_at
  BEFORE UPDATE ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores (id),
  category text NOT NULL
    CHECK (category IN (
      'Rent', 'Electricity', 'Utility/Service', 'Maintenance', 'Government Fees', 'Other'
    )),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text,
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  receipt_key text,
  notes text,
  created_by uuid REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS expenses_set_updated_at ON public.expenses;
CREATE TRIGGER expenses_set_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stakeholders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_ar text,
  role text,
  contact_phone text,
  contact_email text,
  id_details text,
  associated_store_ids uuid[] DEFAULT '{}',
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS stakeholders_set_updated_at ON public.stakeholders;
CREATE TRIGGER stakeholders_set_updated_at
  BEFORE UPDATE ON public.stakeholders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stakeholder_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stakeholder_id uuid NOT NULL REFERENCES public.stakeholders (id) ON DELETE CASCADE,
  txn_type text NOT NULL
    CHECK (txn_type IN ('Capital', 'Investment', 'Drawing', 'Payout')),
  amount numeric(14,2) NOT NULL,
  txn_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Audit triggers (Phase 1 minimum set)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.audit_row_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.write_audit_log('INSERT', TG_TABLE_NAME, NEW.id, NULL, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    PERFORM public.write_audit_log('UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.write_audit_log('DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD), NULL);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS audit_employees ON public.employees;
CREATE TRIGGER audit_employees
  AFTER INSERT OR UPDATE OR DELETE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_stores ON public.stores;
CREATE TRIGGER audit_stores
  AFTER INSERT OR UPDATE OR DELETE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_bills ON public.bills;
CREATE TRIGGER audit_bills
  AFTER INSERT OR UPDATE OR DELETE ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_daily_sales ON public.daily_sales;
CREATE TRIGGER audit_daily_sales
  AFTER INSERT OR UPDATE OR DELETE ON public.daily_sales
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.search_tax_companies(q text)
RETURNS TABLE (
  id uuid,
  company_code text,
  name_en text,
  name_ar text,
  tax_id text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tc.id, tc.company_code, tc.name_en, tc.name_ar, tc.tax_id
  FROM public.tax_companies tc
  WHERE public.is_active_user()
    AND tc.deleted_at IS NULL
    AND (
      q IS NULL OR btrim(q) = ''
      OR tc.company_code ILIKE '%' || q || '%'
      OR tc.name_en ILIKE '%' || q || '%'
      OR coalesce(tc.name_ar, '') ILIKE '%' || q || '%'
      OR coalesce(tc.tax_id, '') ILIKE '%' || q || '%'
    )
  ORDER BY tc.company_code
  LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.set_preferred_lang(lang text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lang NOT IN ('en', 'ar') THEN
    RAISE EXCEPTION 'invalid lang';
  END IF;
  UPDATE public.user_profiles
  SET preferred_lang = lang, updated_at = now()
  WHERE id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_tax_companies(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_preferred_lang(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_store_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.write_audit_log(text, text, uuid, jsonb, jsonb) TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.institution_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.id_card_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.label_print_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_salaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_advances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_payrolls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_sale_breakdowns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholder_transactions ENABLE ROW LEVEL SECURITY;

-- Admin-only tables
DROP POLICY IF EXISTS institution_settings_admin_all ON public.institution_settings;
CREATE POLICY institution_settings_admin_all ON public.institution_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS id_card_templates_admin_all ON public.id_card_templates;
CREATE POLICY id_card_templates_admin_all ON public.id_card_templates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS label_print_settings_admin_all ON public.label_print_settings;
CREATE POLICY label_print_settings_admin_all ON public.label_print_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS system_automation_logs_admin_all ON public.system_automation_logs;
CREATE POLICY system_automation_logs_admin_all ON public.system_automation_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS vehicles_admin_all ON public.vehicles;
CREATE POLICY vehicles_admin_all ON public.vehicles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS employee_salaries_admin_all ON public.employee_salaries;
CREATE POLICY employee_salaries_admin_all ON public.employee_salaries
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS monthly_payrolls_admin_all ON public.monthly_payrolls;
CREATE POLICY monthly_payrolls_admin_all ON public.monthly_payrolls
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS salary_notification_logs_admin_all ON public.salary_notification_logs;
CREATE POLICY salary_notification_logs_admin_all ON public.salary_notification_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS tax_companies_admin_all ON public.tax_companies;
CREATE POLICY tax_companies_admin_all ON public.tax_companies
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS stakeholders_admin_all ON public.stakeholders;
CREATE POLICY stakeholders_admin_all ON public.stakeholders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS stakeholder_transactions_admin_all ON public.stakeholder_transactions;
CREATE POLICY stakeholder_transactions_admin_all ON public.stakeholder_transactions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Drop the temporary own-row policy created before this migration.
DROP POLICY IF EXISTS user_profiles_select_own ON public.user_profiles;

-- user_profiles
DROP POLICY IF EXISTS user_profiles_select_own_or_admin ON public.user_profiles;
CREATE POLICY user_profiles_select_own_or_admin ON public.user_profiles
  FOR SELECT USING (public.is_admin() OR id = auth.uid());

DROP POLICY IF EXISTS user_profiles_update_own ON public.user_profiles;
CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS user_profiles_admin_insert ON public.user_profiles;
CREATE POLICY user_profiles_admin_insert ON public.user_profiles
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_profiles_admin_delete ON public.user_profiles;
CREATE POLICY user_profiles_admin_delete ON public.user_profiles
  FOR DELETE USING (public.is_admin());

-- stores
DROP POLICY IF EXISTS stores_admin_all ON public.stores;
CREATE POLICY stores_admin_all ON public.stores
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS stores_store_select ON public.stores;
CREATE POLICY stores_store_select ON public.stores
  FOR SELECT USING (
    public.is_active_user()
    AND deleted_at IS NULL
    AND (public.is_admin() OR id = public.current_store_id() OR true)
  );

-- employees
DROP POLICY IF EXISTS employees_admin_all ON public.employees;
CREATE POLICY employees_admin_all ON public.employees
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS employees_store_select ON public.employees;
CREATE POLICY employees_store_select ON public.employees
  FOR SELECT USING (
    public.is_active_user()
    AND deleted_at IS NULL
    AND (public.is_admin() OR store_id = public.current_store_id())
  );

DROP POLICY IF EXISTS employees_store_insert ON public.employees;
CREATE POLICY employees_store_insert ON public.employees
  FOR INSERT WITH CHECK (
    public.is_active_user()
    AND NOT public.is_admin()
    AND store_id = public.current_store_id()
    AND approval_status = 'pending'
  );

DROP POLICY IF EXISTS employees_store_update ON public.employees;
CREATE POLICY employees_store_update ON public.employees
  FOR UPDATE USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  )
  WITH CHECK (
    public.is_admin() OR store_id = public.current_store_id()
  );

-- employee_advances / transfers
DROP POLICY IF EXISTS employee_advances_admin_all ON public.employee_advances;
CREATE POLICY employee_advances_admin_all ON public.employee_advances
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS employee_advances_store ON public.employee_advances;
CREATE POLICY employee_advances_store ON public.employee_advances
  FOR ALL USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  )
  WITH CHECK (
    public.is_admin() OR store_id = public.current_store_id()
  );

DROP POLICY IF EXISTS employee_transfers_admin_all ON public.employee_transfers;
CREATE POLICY employee_transfers_admin_all ON public.employee_transfers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS employee_transfers_store ON public.employee_transfers;
CREATE POLICY employee_transfers_store ON public.employee_transfers
  FOR ALL USING (
    public.is_active_user()
    AND (
      public.is_admin()
      OR from_store_id = public.current_store_id()
      OR to_store_id = public.current_store_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR from_store_id = public.current_store_id()
  );

-- sales payment methods
DROP POLICY IF EXISTS sales_payment_methods_admin_all ON public.sales_payment_methods;
CREATE POLICY sales_payment_methods_admin_all ON public.sales_payment_methods
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS sales_payment_methods_auth_select ON public.sales_payment_methods;
CREATE POLICY sales_payment_methods_auth_select ON public.sales_payment_methods
  FOR SELECT USING (public.is_active_user() AND is_active = true);

-- daily sales
DROP POLICY IF EXISTS daily_sales_admin_all ON public.daily_sales;
CREATE POLICY daily_sales_admin_all ON public.daily_sales
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS daily_sales_store_select ON public.daily_sales;
CREATE POLICY daily_sales_store_select ON public.daily_sales
  FOR SELECT USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  );

DROP POLICY IF EXISTS daily_sales_store_insert ON public.daily_sales;
CREATE POLICY daily_sales_store_insert ON public.daily_sales
  FOR INSERT WITH CHECK (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  );

DROP POLICY IF EXISTS daily_sales_store_update ON public.daily_sales;
CREATE POLICY daily_sales_store_update ON public.daily_sales
  FOR UPDATE USING (
    public.is_admin()
    OR (store_id = public.current_store_id() AND is_locked = false)
  )
  WITH CHECK (
    public.is_admin()
    OR store_id = public.current_store_id()
  );

DROP POLICY IF EXISTS daily_sale_breakdowns_admin_all ON public.daily_sale_breakdowns;
CREATE POLICY daily_sale_breakdowns_admin_all ON public.daily_sale_breakdowns
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS daily_sale_breakdowns_store ON public.daily_sale_breakdowns;
CREATE POLICY daily_sale_breakdowns_store ON public.daily_sale_breakdowns
  FOR ALL USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND (public.is_admin() OR ds.store_id = public.current_store_id())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND (public.is_admin() OR (ds.store_id = public.current_store_id() AND ds.is_locked = false))
    )
  );

-- cash handovers
DROP POLICY IF EXISTS cash_handovers_admin_all ON public.cash_handovers;
CREATE POLICY cash_handovers_admin_all ON public.cash_handovers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS cash_handovers_store ON public.cash_handovers;
CREATE POLICY cash_handovers_store ON public.cash_handovers
  FOR ALL USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  )
  WITH CHECK (
    public.is_admin() OR store_id = public.current_store_id()
  );

-- bills / expenses
DROP POLICY IF EXISTS bills_admin_all ON public.bills;
CREATE POLICY bills_admin_all ON public.bills
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS bills_store ON public.bills;
CREATE POLICY bills_store ON public.bills
  FOR ALL USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  )
  WITH CHECK (
    public.is_admin() OR store_id = public.current_store_id()
  );

DROP POLICY IF EXISTS expenses_admin_all ON public.expenses;
CREATE POLICY expenses_admin_all ON public.expenses
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS expenses_store ON public.expenses;
CREATE POLICY expenses_store ON public.expenses
  FOR ALL USING (
    public.is_active_user()
    AND (public.is_admin() OR store_id = public.current_store_id())
  )
  WITH CHECK (
    public.is_admin() OR store_id = public.current_store_id()
  );

-- Seed default sales payment methods
INSERT INTO public.sales_payment_methods (name, commission_rate, apply_commission_vat, is_active)
VALUES
  ('Cash', 0, false, true),
  ('Mada', 0, true, true),
  ('Visa', 0, true, true),
  ('Mastercard', 0, true, true),
  ('Amex', 0, true, true),
  ('Transfer', 0, false, true)
ON CONFLICT (name) DO NOTHING;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
