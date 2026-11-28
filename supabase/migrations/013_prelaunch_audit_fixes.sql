CREATE OR REPLACE FUNCTION public.approve_employee_with_salary(
  p_employee_id uuid,
  p_base_salary numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  approved_id uuid;
BEGIN
  IF auth.uid() IS NULL
     OR NOT public.is_active_user()
     OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF p_base_salary IS NULL OR p_base_salary <= 0 THEN
    RAISE EXCEPTION 'invalid_salary';
  END IF;

  UPDATE public.employees
  SET approval_status = 'approved',
      rejection_reason = NULL
  WHERE id = p_employee_id
    AND approval_status = 'pending'
    AND deleted_at IS NULL
  RETURNING id INTO approved_id;

  IF approved_id IS NULL THEN
    RAISE EXCEPTION 'employee_not_pending';
  END IF;

  INSERT INTO public.employee_salaries (
    employee_id,
    base_salary,
    effective_from
  )
  VALUES (
    approved_id,
    p_base_salary,
    public.current_sale_date()
  );

  RETURN approved_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_employee_with_salary(uuid, numeric)
  FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.approve_employee_with_salary(uuid, numeric)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.expenses_enforce_store_expense_date()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_security_definer_bypass() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.expense_date IS DISTINCT FROM public.current_sale_date() THEN
    RAISE EXCEPTION 'not_allowed: expense_date must be the current Riyadh business date';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS expenses_enforce_store_expense_date ON public.expenses;
CREATE TRIGGER expenses_enforce_store_expense_date
  BEFORE INSERT OR UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.expenses_enforce_store_expense_date();

REVOKE ALL ON FUNCTION public.expenses_enforce_store_expense_date() FROM PUBLIC;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'sales_payment_methods_commission_rate_range'
      AND conrelid = 'public.sales_payment_methods'::regclass
  ) THEN
    ALTER TABLE public.sales_payment_methods
      ADD CONSTRAINT sales_payment_methods_commission_rate_range
      CHECK (commission_rate >= 0 AND commission_rate <= 100);
  END IF;
END;
$$;
