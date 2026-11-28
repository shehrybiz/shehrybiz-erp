-- Expand audit triggers for governance surfaces (admin-only audit_logs already).
DROP TRIGGER IF EXISTS audit_expenses ON public.expenses;
CREATE TRIGGER audit_expenses
  AFTER INSERT OR UPDATE OR DELETE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_vehicles ON public.vehicles;
CREATE TRIGGER audit_vehicles
  AFTER INSERT OR UPDATE OR DELETE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_stakeholders ON public.stakeholders;
CREATE TRIGGER audit_stakeholders
  AFTER INSERT OR UPDATE OR DELETE ON public.stakeholders
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_tax_companies ON public.tax_companies;
CREATE TRIGGER audit_tax_companies
  AFTER INSERT OR UPDATE OR DELETE ON public.tax_companies
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_cash_handovers ON public.cash_handovers;
CREATE TRIGGER audit_cash_handovers
  AFTER INSERT OR UPDATE OR DELETE ON public.cash_handovers
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();

DROP TRIGGER IF EXISTS audit_employee_advances ON public.employee_advances;
CREATE TRIGGER audit_employee_advances
  AFTER INSERT OR UPDATE OR DELETE ON public.employee_advances
  FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
