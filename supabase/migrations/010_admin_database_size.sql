-- Admin-only database size for the Health storage bar.

CREATE OR REPLACE FUNCTION public.admin_database_bytes()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.is_admin() THEN pg_database_size(current_database())
    ELSE NULL
  END;
$$;

REVOKE ALL ON FUNCTION public.admin_database_bytes() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_database_bytes() TO authenticated;
