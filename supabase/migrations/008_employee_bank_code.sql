-- Mudad / WPS bank code on employees (SAMA-style short codes).
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS bank_code text;
