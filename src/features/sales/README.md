# sales

Admin Daily Sales (`AdminSales`) and store Daily Sales tile (`StoreDailySales`).

- Payment methods from `sales_payment_methods` (Cash, Mada, Visa, Mastercard, Amex, Transfer)
- Commission + 15% VAT on commission when `apply_commission_vat` is true
- Business date uses Asia/Riyadh
- Store submit sets `is_locked`; admin can still edit via RLS
