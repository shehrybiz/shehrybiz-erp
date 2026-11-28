-- Store users may quick-add a tax company with limited fields only.
-- Full tax_companies rows remain admin-only via RLS.

CREATE OR REPLACE FUNCTION public.quick_add_tax_company(
  p_name_en text,
  p_name_ar text DEFAULT NULL,
  p_tax_id text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  company_code text,
  name_en text,
  name_ar text,
  tax_id text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'not allowed';
  END IF;

  IF p_name_en IS NULL OR btrim(p_name_en) = '' THEN
    RAISE EXCEPTION 'name_en required';
  END IF;

  INSERT INTO public.tax_companies (name_en, name_ar, tax_id)
  VALUES (
    btrim(p_name_en),
    NULLIF(btrim(coalesce(p_name_ar, '')), ''),
    NULLIF(btrim(coalesce(p_tax_id, '')), '')
  )
  RETURNING tax_companies.id INTO new_id;

  RETURN QUERY
  SELECT tc.id, tc.company_code, tc.name_en, tc.name_ar, tc.tax_id
  FROM public.tax_companies tc
  WHERE tc.id = new_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.quick_add_tax_company(text, text, text) TO authenticated;
