ALTER TABLE public.employee_advances
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
