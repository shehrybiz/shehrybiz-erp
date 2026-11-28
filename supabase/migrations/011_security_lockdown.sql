-- Security lockdown: privilege columns, stores OR true, employee store writes,
-- locked daily_sale_breakdowns, transfer shop RPC.

-- ---------------------------------------------------------------------------
-- Helpers: bypass for service_role / DB owners
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_security_definer_bypass()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT
    coalesce(auth.role(), '') = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin');
$$;

REVOKE ALL ON FUNCTION public.is_security_definer_bypass() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_security_definer_bypass() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_security_definer_bypass() TO service_role;

-- ---------------------------------------------------------------------------
-- 1. user_profiles privilege lock
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS user_profiles_update_own ON public.user_profiles;
CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE
  USING (public.is_admin() OR id = auth.uid() OR public.is_security_definer_bypass())
  WITH CHECK (public.is_admin() OR id = auth.uid() OR public.is_security_definer_bypass());

CREATE OR REPLACE FUNCTION public.user_profiles_protect_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_security_definer_bypass() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.assigned_store_id IS DISTINCT FROM OLD.assigned_store_id
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
  THEN
    RAISE EXCEPTION 'not_allowed: privilege columns are admin-only';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'not_allowed: cannot change profile id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_profiles_protect_privileges ON public.user_profiles;
CREATE TRIGGER user_profiles_protect_privileges
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.user_profiles_protect_privileges();

REVOKE ALL ON FUNCTION public.user_profiles_protect_privileges() FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 2. stores SELECT — remove OR true
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS stores_store_select ON public.stores;
CREATE POLICY stores_store_select ON public.stores
  FOR SELECT USING (
    public.is_active_user()
    AND deleted_at IS NULL
    AND (public.is_admin() OR id = public.current_store_id())
  );

-- Transfer destinations (narrow RPC; no full store row access via RLS)
CREATE OR REPLACE FUNCTION public.list_transfer_shop_options()
RETURNS TABLE (
  id uuid,
  store_code text,
  name_en text,
  name_ar text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  RETURN QUERY
  SELECT s.id, s.store_code, s.name_en, s.name_ar
  FROM public.stores s
  WHERE s.deleted_at IS NULL
  ORDER BY s.store_code ASC NULLS LAST, s.name_en ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_transfer_shop_options() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_transfer_shop_options() TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. employees INSERT + UPDATE lockdown for store_user
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS employees_store_insert ON public.employees;
CREATE POLICY employees_store_insert ON public.employees
  FOR INSERT WITH CHECK (
    public.is_active_user()
    AND NOT public.is_admin()
    AND store_id = public.current_store_id()
    AND approval_status = 'pending'
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS employees_store_update ON public.employees;
CREATE POLICY employees_store_update ON public.employees
  FOR UPDATE
  USING (
    public.is_active_user()
    AND (
      public.is_admin()
      OR (store_id = public.current_store_id() AND deleted_at IS NULL)
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (store_id = public.current_store_id() AND deleted_at IS NULL)
  );

CREATE OR REPLACE FUNCTION public.employees_protect_store_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  allow_transfer boolean := coalesce(current_setting('app.allow_employee_transfer', true), '') = 'on';
  photo_fill boolean;
BEGIN
  IF public.is_security_definer_bypass() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
     OR NEW.employee_code IS DISTINCT FROM OLD.employee_code
  THEN
    RAISE EXCEPTION 'not_allowed: restricted employee columns';
  END IF;

  IF NEW.store_id IS DISTINCT FROM OLD.store_id AND NOT allow_transfer THEN
    RAISE EXCEPTION 'not_allowed: store transfer requires transfer_employee';
  END IF;

  -- First passport photo on pending add (insert-then-upload)
  photo_fill :=
    OLD.photo_key IS NULL
    AND NEW.photo_key IS NOT NULL
    AND OLD.approval_status = 'pending'
    AND NEW.approval_status = 'pending';

  IF NEW.name_en IS DISTINCT FROM OLD.name_en
     OR NEW.name_ar IS DISTINCT FROM OLD.name_ar
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.date_of_joining IS DISTINCT FROM OLD.date_of_joining
     OR NEW.iqama_number IS DISTINCT FROM OLD.iqama_number
     OR NEW.bank_name IS DISTINCT FROM OLD.bank_name
     OR NEW.bank_code IS DISTINCT FROM OLD.bank_code
     OR NEW.iban IS DISTINCT FROM OLD.iban
     OR NEW.phone IS DISTINCT FROM OLD.phone
     OR NEW.address IS DISTINCT FROM OLD.address
     OR NEW.job_position IS DISTINCT FROM OLD.job_position
     OR NEW.is_external IS DISTINCT FROM OLD.is_external
     OR NEW.external_employer_name IS DISTINCT FROM OLD.external_employer_name
     OR NEW.external_employer_phone IS DISTINCT FROM OLD.external_employer_phone
     OR NEW.care_of_details IS DISTINCT FROM OLD.care_of_details
     OR (NEW.photo_key IS DISTINCT FROM OLD.photo_key AND NOT photo_fill)
  THEN
    RAISE EXCEPTION 'not_allowed: store_user cannot edit this employee field';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS employees_protect_store_columns ON public.employees;
CREATE TRIGGER employees_protect_store_columns
  BEFORE UPDATE ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.employees_protect_store_columns();

REVOKE ALL ON FUNCTION public.employees_protect_store_columns() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.employees_protect_store_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_security_definer_bypass() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.store_id IS DISTINCT FROM public.current_store_id()
     OR NEW.approval_status IS DISTINCT FROM 'pending'
     OR NEW.deleted_at IS NOT NULL
  THEN
    RAISE EXCEPTION 'not_allowed: store insert must be pending in assigned store';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS employees_protect_store_insert ON public.employees;
CREATE TRIGGER employees_protect_store_insert
  BEFORE INSERT ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.employees_protect_store_insert();

REVOKE ALL ON FUNCTION public.employees_protect_store_insert() FROM PUBLIC;

-- transfer_employee: allow store_id change past the protect trigger
CREATE OR REPLACE FUNCTION public.transfer_employee(
  p_employee_id uuid,
  p_to_store_id uuid,
  p_notes text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from uuid;
  v_status text;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT e.store_id, e.employment_status
    INTO v_from, v_status
  FROM public.employees e
  WHERE e.id = p_employee_id
    AND e.deleted_at IS NULL;

  IF v_from IS NULL THEN
    RAISE EXCEPTION 'employee_not_found';
  END IF;

  IF NOT public.is_admin() AND v_from IS DISTINCT FROM public.current_store_id() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF v_status NOT IN ('active', 'inactive') THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF p_to_store_id IS NULL OR p_to_store_id = v_from THEN
    RAISE EXCEPTION 'same_store';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = p_to_store_id AND s.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'shop_not_found';
  END IF;

  INSERT INTO public.employee_transfers (
    employee_id, from_store_id, to_store_id, created_by, notes
  ) VALUES (
    p_employee_id, v_from, p_to_store_id, auth.uid(), NULLIF(btrim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_id;

  PERFORM set_config('app.allow_employee_transfer', 'on', true);

  UPDATE public.employees
  SET store_id = p_to_store_id
  WHERE id = p_employee_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_employee(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transfer_employee(uuid, uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. daily_sale_breakdowns — SELECT when locked; writes only unlocked
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS daily_sale_breakdowns_store ON public.daily_sale_breakdowns;
DROP POLICY IF EXISTS daily_sale_breakdowns_store_select ON public.daily_sale_breakdowns;
DROP POLICY IF EXISTS daily_sale_breakdowns_store_write ON public.daily_sale_breakdowns;
DROP POLICY IF EXISTS daily_sale_breakdowns_store_insert ON public.daily_sale_breakdowns;
DROP POLICY IF EXISTS daily_sale_breakdowns_store_update ON public.daily_sale_breakdowns;
DROP POLICY IF EXISTS daily_sale_breakdowns_store_delete ON public.daily_sale_breakdowns;

CREATE POLICY daily_sale_breakdowns_store_select ON public.daily_sale_breakdowns
  FOR SELECT USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND ds.store_id = public.current_store_id()
    )
  );

CREATE POLICY daily_sale_breakdowns_store_insert ON public.daily_sale_breakdowns
  FOR INSERT WITH CHECK (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND ds.store_id = public.current_store_id()
        AND ds.is_locked = false
    )
  );

CREATE POLICY daily_sale_breakdowns_store_update ON public.daily_sale_breakdowns
  FOR UPDATE
  USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND ds.store_id = public.current_store_id()
        AND ds.is_locked = false
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND ds.store_id = public.current_store_id()
        AND ds.is_locked = false
    )
  );

CREATE POLICY daily_sale_breakdowns_store_delete ON public.daily_sale_breakdowns
  FOR DELETE USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.daily_sales ds
      WHERE ds.id = daily_sale_id
        AND ds.store_id = public.current_store_id()
        AND ds.is_locked = false
    )
  );

DROP POLICY IF EXISTS daily_sales_store_update ON public.daily_sales;
CREATE POLICY daily_sales_store_update ON public.daily_sales
  FOR UPDATE
  USING (
    public.is_admin()
    OR (store_id = public.current_store_id() AND is_locked = false)
  )
  WITH CHECK (
    public.is_admin()
    OR store_id = public.current_store_id()
  );
