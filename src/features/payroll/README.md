# payroll

Admin monthly payroll at `/employees/payroll` (linked from Employees).

- Period defaults to previous Riyadh calendar month
- Pre-calc warning, then draft from `employee_salaries` + period `employee_advances`
- First-month pro-rata from `date_of_joining`
- Upsert `monthly_payrolls` (admin RLS only)
- Mudad/WPS CSV download (Bank Code + IBAN; warns when missing)

Store salary advances live under `src/features/advances/`.
