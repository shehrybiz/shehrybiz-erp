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

  UPDATE public.employees
  SET store_id = p_to_store_id
  WHERE id = p_employee_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.transfer_employee(uuid, uuid, text) TO authenticated;
