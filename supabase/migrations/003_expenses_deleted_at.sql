ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
