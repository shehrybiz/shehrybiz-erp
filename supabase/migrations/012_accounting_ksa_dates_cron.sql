-- KSA business date (Asia/Riyadh), column defaults, daily_sales date guard.

CREATE OR REPLACE FUNCTION public.current_sale_date()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (timezone('Asia/Riyadh', now()))::date;
$$;

REVOKE ALL ON FUNCTION public.current_sale_date() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_sale_date() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_sale_date() TO service_role;

ALTER TABLE public.daily_sales
  ALTER COLUMN sale_date SET DEFAULT public.current_sale_date();
ALTER TABLE public.expenses
  ALTER COLUMN expense_date SET DEFAULT public.current_sale_date();
ALTER TABLE public.employee_advances
  ALTER COLUMN advance_date SET DEFAULT public.current_sale_date();
ALTER TABLE public.cash_handovers
  ALTER COLUMN handover_date SET DEFAULT public.current_sale_date();
ALTER TABLE public.bills
  ALTER COLUMN bill_date SET DEFAULT public.current_sale_date();

CREATE OR REPLACE FUNCTION public.daily_sales_enforce_sale_date()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_security_definer_bypass() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.sale_date := public.current_sale_date();
    RETURN NEW;
  END IF;

  -- store_user: cannot change sale_date on UPDATE
  IF NEW.sale_date IS DISTINCT FROM OLD.sale_date THEN
    RAISE EXCEPTION 'not_allowed: sale_date is server-controlled';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS daily_sales_enforce_sale_date ON public.daily_sales;
CREATE TRIGGER daily_sales_enforce_sale_date
  BEFORE INSERT OR UPDATE ON public.daily_sales
  FOR EACH ROW
  EXECUTE FUNCTION public.daily_sales_enforce_sale_date();

REVOKE ALL ON FUNCTION public.daily_sales_enforce_sale_date() FROM PUBLIC;
