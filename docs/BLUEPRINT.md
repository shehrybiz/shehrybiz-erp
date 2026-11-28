# Master Project Blueprint
**Multi-Store Employee, Sales, Billing, Vehicles, Payroll & Business ERP System (Saudi Arabia)**

---

## 1. System Architecture & Tech Stack (Zero/Low-Cost Hybrid)

| Layer | Technology | Role & Free-Tier Protection |
| :--- | :--- | :--- |
| **Frontend (Windows + Mobile)** | Next.js (App Router, TypeScript) + Tailwind CSS + shadcn/ui | Mobile-first PWA (8-Icon Home for Store Users); Windows Desktop PWA or Tauri `.exe` (Direct Printer Support for Admin). |
| **Database, Auth & RLS** | Supabase (Free Tier — 500 MB PostgreSQL) | Text & relational data only, strict Row Level Security (RLS), `pg_cron` automation, and Custom SMTP. |
| **File & Image Storage** | Cloudflare R2 (Private Bucket — 10 GB Free Standard) | Zero egress fees. Private access ONLY via Supabase Edge Function presigned URLs (never public `r2.dev`, never Base64 in PostgreSQL). |
| **Email & System Mail** | Google Workspace Gmail SMTP (`payroll@` / `hr@` App Password) | Up to 2,000 emails/day. Used for 5th-of-month auto salary slips, nightly admin digest, and Supabase Custom SMTP. |
| **Long-Term Backups** | Google Workspace Drive (`ERP_Storage/Backups/YYYY/`) | Automated monthly full JSON/Excel backups on the 1st of every month (6–10 year Saudi commercial/ZATCA record retention). |
| **Printing, PDF & Excel** | Client-Side (`@react-pdf/renderer`, `react-to-print`, SheetJS `xlsx`) | 100% browser-side generation (0 server CPU/bandwidth cost). |
| **Hosting** | Cloudflare Pages (or Vercel Free) | Fast global CDN delivery for Windows and mobile devices. |
| **Bilingual & Dates** | Arabic / English (`عربي` / `EN`) + Hijri ↔ Gregorian Converter | Full RTL/LTR mirroring (`Inter` for EN with `tabular-nums`, `Cairo` / `IBM Plex Sans Arabic` for AR). |

---

## 2. Design System, Free-Limit Protection & Anti-Fraud Integrity

### UI & Visual Standards
- **Brand:** ShehryBiz (`شهري بزنس`); tagline *Master your business and team in one simple app*. App icon + full brand mark in `public/brand/`.
- **Palette:** Primary Navy (`#152C5B`), Emerald (`#0F9D58`), Gold (`#D4AF37`), Silver (`#C0C7D1`), Ink (`#141820` login), Canvas (`#F8FAFC`), Card Surface (`#FFFFFF`), Subtle Border (`#E2E8F0`), Rounded Cards (`rounded-xl`).
- **1-Click Language Switch (`عربي` / `EN`):** Always visible in the top header. Switching to Arabic flips the entire layout to RTL and saves user preference.
- **Mobile Ergonomics:** Touch targets at least `44px` tall; `localStorage` auto-draft hook (`useAutoDraft`) prevents data loss if mobile internet drops mid-form.

### Storage, Bandwidth & Database Protection
- **Client-Side WebP Compression:** Compress all images in the browser before uploading to Cloudflare R2:
  - Passport photos & shop card photos: max `500px`, `< 60 KB`.
  - Iqama, Baladiya, vehicle docs, expense receipts & handover slips: max `1200px`, `< 150 KB`.
- **Auto-Clean Old Files:** Uploading a renewed Iqama, Baladiya, Istimara, Insurance, or photo automatically deletes the previous R2 `object_key`.
- **R2 Operation Protection:** Store only R2 `object_key` strings in Postgres. Use `<PrivateR2Image />` with lazy loading, thumbnails on card views, pagination (20–25 items/page), and React Query caching (`staleTime: 45 min`) to prevent Class B request loops.
- **Database Health:** Yearly auto-archive of old `audit_logs` to Google Drive; twice-weekly Keep-Alive ping to prevent Supabase Free Tier 7-day auto-pause.

### Security & Anti-Fraud Controls
- **Soft Delete (`deleted_at`):** Deleting employees, shops, or vehicles archives them instead of hard-deleting (recoverable by Admin via Settings -> Trash; preserves historical reports).
- **Audit Logs:** Background logging of who created, edited, or archived records (Admin-only read).
- **Duplicate & Edit Lock Protection:** Warn on duplicate `bill_number` per company or duplicate `daily_sales` per store/date. Once a store user submits `daily_sales`, set `is_locked = true` (only Admin can edit afterward).

---

## 3. Authentication & Strict Role Separation

- **Login Page:** Dark ink panel with full ShehryBiz brand mark + tagline; Email/Password login on light canvas. **NO public sign-up.** Admin creates, assigns stores to, resets passwords for, and deactivates user accounts from **Settings -> Users** via a server/Edge Function (without logging the Admin out).
- **Administrator (Central Windows):** Auto-redirects to the **Comprehensive Dashboard** with a collapsible sidebar (11 Core Pages) and the **Universal Output Toolbar** (Direct Print / Export PDF / Export Excel / CSV) on every page.
- **Store User / Manager (Mobile):** **NEVER sees a dashboard, charts, alerts/notifications, or print/export buttons.** Auto-redirects to a clean **8-Icon Mobile Home Screen** (2x4 grid):
  1. Daily Sales
  2. Add Bill
  3. Expenses
  4. Cash Handover
  5. Add Employee
  6. Update Cards
  7. Salary Advance
  8. Transfer / Status

| Module / Capability | Store User (Mobile) | Administrator (Windows) |
| :--- | :--- | :--- |
| **Home Screen & Alerts** | 8-Icon Home ONLY (No Dashboard, No Alerts) | Comprehensive Dashboard + 4-Color Expiry Alerts |
| **Employees & Cards** | Add Employee (no salary -> Pending), Update Cards (Iqama/Baladiya), Salary Advance, Store Transfer, Active/Inactive | Full CRUD + Approvals + Salaries + Auto Payroll + Mudad/WPS |
| **Sales, Cash, Bills & Expenses** | Daily Sales (Auto Date, locked after submit), Cash Handover, Add Bill (ZATCA QR + Company ID/Name search only), Expenses | All stores full view, Edit, Commission + 15% VAT, Tax Company Directory, Quarterly VAT Return |
| **Vehicles, Stakeholders, Settings** | Hidden / No Access | Full Access |
| **Printing / PDF / Excel** | Disabled / Hidden | Universal Print/PDF/Excel + Letterhead Watermark + CR80 + Label Printer |

---

## 4. Complete Page Architecture (11 Core Pages)

### Page 1: Comprehensive Dashboard (Admin Only)
- Daily and monthly sales breakdown by payment method (Gross, Commission, 15% Commission VAT, Net Bank Receivable).
- Total expenses, bills & **Credit Payables** (`Unpaid` / `Partial` / `Paid`), net profit indicators.
- Store-wise **Cash-in-Hand & Handover Variance** summary.
- Active vs. Inactive employee counts, Pending Approvals count, and 4-Color Master Expiry Alert summary (Employees + Shops + Vehicles).
- Store-wise Sales vs. Expenses charts with date and store filters.
- **1-Click WhatsApp Daily Summary Digest** button (opens formatted daily summary in Arabic or English via `wa.me`).

### Page 2: Employees Page — Card View, Full Profile & Payroll
- **Universal Search Bar:** Search across any field (Arabic/English name, Employee ID, phone, email, joining date, store, job position, address, Iqama number, external employer) + status/store filters + pagination.
- **Employee Card Layout:**
  - Active/Inactive status badge
  - Passport-sized photo (R2 Thumbnail + Lazy Load)
  - **Full Name in BIG bold font**
  - Auto-generated Employee ID (e.g., `EMP-0001`) & Mobile Number
  - **Exactly 6 Icon Action Buttons:**
    1. **WhatsApp** (opens `wa.me` chat)
    2. **Email** (`mailto:`)
    3. **Edit**
    4. **Full Details** (print-formatted profile page)
    5. **ID Card** (CR80 preview & print — *Admin Only*)
    6. **Delete with Warning** (confirmation modal -> Soft Delete — *Admin Only*)
- **Employee Data Entry Fields:**
  - Auto Employee ID, Full Name (Arabic & English), Email ID, Date of Joining, Iqama / National ID Number, Bank Name & IBAN (`SA` + 22 digits validation).
  - Passport Photo (Camera/Gallery + Passport Crop + WebP `<60KB`), Assigned Store, Job Position, Mobile Number (with Country Code), Full Address.
  - **Saudi ID (Iqama) & Medical (Baladiya) Cards:** Image upload with **Selectable Crop Dimensions** (Standard ID / Landscape / Portrait / Free Crop) + WebP `<150KB` + **Hijri/Gregorian Expiry Date**.
  - **Company Employee vs. External Person Toggle:** If `External`, display **Employer Name, Employer Contact Number, Care Of (`C/O`)**.
- **Print-Formatted Employee Full Details Page:** Clean letterhead-ready profile + **1-Click Mandoob (PRO) Document Pack PDF** (combines Passport Photo + Iqama + Baladiya into a single PDF).
- **Store User Employee Actions:** Add Employee (salary excluded -> `pending` approval), Update Cards (renews Iqama/Baladiya & auto-deletes old R2 file), Salary Advance, Store Transfer (logged in `employee_transfers`), Active/Inactive status toggle.
- **Monthly Automatic Payroll (Admin Only):**
  - Salary stored in isolated `employee_salaries` table (STRICT Admin-only RLS).
  - **Pre-Calculation Warning Modal:** Before calculating salaries, show confirmation popup: *"Are there any pending Bonuses or Advance Payments left to add before calculating?"*
  - **Pro-rata First-Month Suggestion:** Auto-suggests pro-rata salary based on `date_of_joining` (editable by Admin).
  - **Formula:** `Net Salary = Base Salary + Bonus - Advances - Other Adjustments/Deductions (with Notes)`.
  - **Mudad / WPS Export:** 1-Click download of Mudad/Saudi bank compliant CSV/Excel file (`Employee ID, Iqama/ID, Bank Code, IBAN, Basic Salary, Bonus/Allowances, Deductions, Net Salary`).
  - **5th-of-Month Auto Notification:** Automatic salary slip email via Google Workspace SMTP on the 5th of every month + **1-Click Free WhatsApp Send** button for employees without email.

### Page 3: Shops Page — Card View
- **Universal Search Bar:** Search by any shop detail.
- **Shop Card Layout:** Shop Photo (R2), **Shop Name (BIG bold font)**, Auto Shop ID (`SHP-001`), Shop Category badge, clickable **Google Maps** location button, plus Edit, Print-Formatted Full Details (assigned staff, CR/Municipality License/Rent Contract expiries, sales, expenses, bills), and Soft-Delete with Warning.

### Page 4: Company Vehicles Page (Admin Only)
- Vehicle photo, Plate Number (Arabic & English), Model, Chassis Number, Assigned Store, Assigned Driver (linked to Employee), Status.
- **Vehicle Documents (Crop + WebP + Hijri/Gregorian Expiry):** Istimara, Insurance, Fahas, Operating Card.
- **Dedicated Vehicle Expiry Alert Screen** built into the module (4-Color status indicators).

### Page 5: Sales Page & Daily Cash Reconciliation
- **Daily Sales Entry:** Auto-recorded server date (users cannot backdate), duplicate store/date warning, auto-lock (`is_locked = true`) after user submission (Admin-only edit).
- **Separate Payment Method Display:** Display Cash, Mada, Visa, Mastercard, American Express (Amex), and Bank Transfer separately in summary cards and tables.
- **Commission & 15% VAT Engine:** Pulls configurable `commission_rate` (%) and `apply_commission_vat` (boolean) from Settings to auto-calculate **Gross Amount, Commission, 15% Commission VAT, and Net Bank Receivable**.
- **Daily Cash Reconciliation & Cash Handover:**
  - Formula per store: `Expected Cash in Hand = Opening Balance + Cash Sales - Cash Expenses - Cash Salary Advances - Cash Bills`.
  - Store users log **Cash Handover** (`bank_deposit` or `admin_handover`) with amount, optional compressed slip photo, and notes. Admin tracks Expected Cash vs. Handover Variance (Shortage/Excess).

### Page 6: Billing Page, ZATCA QR Scanner & Tax-Registered Companies
- **ZATCA QR Camera Scanner (100% Client-Side):** Mobile/browser camera scans Saudi supplier invoice TLV Base64 QR codes to auto-fill Supplier Name, Tax ID (VAT Number), Bill Date, Tax Amount, Total Amount, and calculated Amount Excl. Tax.
- **Tax-Registered Companies Privacy Rule:**
  - Full fields (Admin Only View): Auto Company ID, Company Name (Ar/En), Tax ID, CR Number, Address, Company Phone, Email, Salesperson Phone.
  - Store users on Add Bill can ONLY search/select by Company ID or Name (via a secure Postgres RPC returning only `id, company_code, name_en, name_ar, tax_id`) or Quick Add a new company.
- **Bill Entry Fields:** Auto Bill ID (`BILL-00001`), Company selection, Bill Number (duplicate warning per company), Bill Date, **STRICTLY 4 Payment Options Only (`Card`, `Cash`, `Transfer`, `Credit`)**, Amount Excl. Tax, Tax Amount (auto 15%, editable), Total Amount, raw `zatca_qr_raw`.
- **Credit Payables Tracking:** Bills with `Credit` payment track `payment_status` (`unpaid` / `partial` / `paid`) and paid amounts.
- **ZATCA Quarterly VAT Return Summary (Admin Only):** Select Q1–Q4 and Store to compute:
  - `Output VAT` (15% VAT from sales: `Sales * 15 / 115` for VAT-inclusive sales)
  - `Input VAT` (Purchase bills `tax_amount` + 15% VAT paid on card commissions)
  - `Net VAT Payable / Refundable = Output VAT - Input VAT`
  - Exportable as Letterhead PDF (with watermark) and Excel.

### Page 7: Expenses Page
- Track store expenses by category (**Rent, Electricity Bills, Utility/Service Charges**, Maintenance, Government Fees, Other), date, payment method, compressed receipt upload to R2, notes, and monthly analytics.

### Page 8: Stakeholders / Partners Page (Admin Only — NO Percentages)
- Strictly **NO ownership percentages** anywhere.
- Fields: Name (Ar/En), Role, Contact Info, ID details, Associated Stores, and a **Fixed Amount Ledger** (Capital Contributions / Investments / Drawings / Payouts).

### Page 9: Master Expiry Alert Page (Admin Only)
Unified dashboard tracking Employee docs (Saudi ID, Baladiya), Shop docs (CR, Municipality License, Rent Contract), and Vehicle docs (Istimara, Insurance, Fahas, Operating Card):
- **Red:** Expired (`< 0 days`)
- **Orange:** Critical (`0 – 3 days`)
- **Yellow:** Upcoming (`4 – 15 days`)
- **Green:** Safe (`> 15 days`)

### Page 10: Approvals Page (Admin Only)
- Centralized queue with `Pending`, `Approved`, and `Rejected` tabs for user-submitted employees.
- Admin reviews details, enters **Base Salary**, and clicks Approve (or Reject with a mandatory reason).

### Page 11: Settings Page (Admin Only)
- **Institutional Info, Letterhead & Watermark:** Company Name (Ar/En), Logo (R2), CR, Tax ID, Address, Phone, Email; pre-printed letterhead Top/Bottom margins (mm) or digital letterhead; **Large Centered Low-Opacity Background Logo Watermark** with opacity control across all reports and printable profiles.
- **ID Card Background Designer:** Standard **CR80 ONLY (`85.6 × 54 mm`)** Front & Back background designer with live preview (NO A4 sheet layout).
- **Address & Label Printing Designer:**
  - **Mode 1:** A4 33-Label Sheet (`70 × 25.4 mm`, 3 × 11 grid, selectable start label position).
  - **Mode 2:** Direct Thermal/Roll Label Printer (Zebra/Brother/Dymo/Xprinter — custom mm dimensions).
  - **Content & Design Choices:** **Highlighted English Full Name** (Bold / Shaded Box / Accent Bar choices) + Employee ID, Store Name, Job Position.
- **Printer Assignment:** Configure Default A4/Report Printer, CR80 ID Card Printer, and Label Printer.
- **Sales Payment Methods & Commission:** Manage methods, commission %, and `Apply 15% VAT on Commission` toggle.
- **User Management:** Add, assign store, reset password, and deactivate users.
- **System Health, Backups & Recovery:** Real-time **Storage Health Monitor** (Cloudflare R2 + Supabase DB usage bars + **75% Warning Alert**), Audit Log Viewer, Soft-Delete Trash/Archive Recovery, 1-Click Manual Full Backup, and Cron Automation Logs.

---

## 5. Master Database Schema (PostgreSQL + RLS)

### Core Tables
1. **System & Settings:** `institution_settings`, `id_card_templates`, `label_print_settings`, `user_profiles` (`id, role, assigned_store_id, is_active, preferred_lang`), `audit_logs`, `system_automation_logs`.
2. **Shops & Vehicles:** `stores` (`store_code, name_en, name_ar, category, photo_key, google_map_url, cr_expiry, license_expiry, rent_expiry, deleted_at`), `vehicles` (`plate_en, plate_ar, model, chassis_no, photo_key, store_id, assigned_employee_id, istimara_key, istimara_expiry, insurance_key, insurance_expiry, fahas_key, fahas_expiry, operating_card_key, operating_card_expiry, status, deleted_at`).
3. **Employees & Payroll:** `employees` (`employee_code, name_en, name_ar, email, date_of_joining, iqama_number, bank_name, iban, photo_key, store_id, job_position, phone, address, saudi_id_key, saudi_id_expiry, baladiya_key, baladiya_expiry, is_external, external_employer_name, external_employer_phone, care_of_details, approval_status, rejection_reason, employment_status, deleted_at`), `employee_salaries` *(Admin-only)*, `employee_advances`, `employee_transfers`, `monthly_payrolls` *(Admin-only)*, `salary_notification_logs`.
4. **Sales, Cash, Billing & Finance:** `sales_payment_methods` (`name, commission_rate, apply_commission_vat, is_active`), `daily_sales` (`store_id, sale_date, total_gross, total_commission, total_commission_vat, total_net, is_locked, created_by`), `daily_sale_breakdowns` (`daily_sale_id, payment_method_id, gross_amount, commission_amount, commission_vat, net_amount`), `cash_handovers` (`store_id, handover_date, handover_type, amount, slip_key, notes, created_by, verified_by_admin`), `tax_companies` *(Admin-only full read; RPC for user search)*, `bills` (`bill_code, store_id, company_id, bill_number, bill_date, payment_method, payment_status, paid_amount, amount_excl_tax, tax_amount, total_amount, zatca_qr_raw, created_by`), `expenses`, `stakeholders` *(Admin-only, no %)*, `stakeholder_transactions` *(Admin-only)*.

### Automated Cron Jobs (`pg_cron` + Google Workspace)
| Job | Schedule (KSA Time) | Action |
| :--- | :--- | :--- |
| **1. Anti-Pause Keep-Alive** | Twice weekly (Sun & Wed) | Lightweight DB ping to prevent Supabase Free Tier 7-day pause. |
| **2. Nightly Admin Digest** | Daily at **11:30 PM** | Emails Admin daily sales, expenses, cash-in-hand, pending approvals, and Red/Orange expiry alerts. |
| **3. Monthly Drive Backup** | 1st of month at **2:00 AM** | Exports full DB snapshot to Google Workspace Drive (`ERP_Storage/Backups/YYYY/`). |
| **4. Monthly Salary Slips** | 5th of month at **9:00 AM** | Emails finalized previous-month salary slips to employees via Google Workspace SMTP. |

---

## 6. Modular Folder Structure & 8-Phase Cursor Build Sequence

```text
src/
├── app/                   # Next.js App Router (Login, Admin Layout, Mobile User Layout, API Routes)
├── features/
│   ├── auth/              # Login, Role Redirect, Admin User Management
│   ├── employees/         # Card View (6 Icons), Universal Search, Cropper, Hijri, PRO PDF Pack
│   ├── shops/             # Card View (Photo/Category/ID/Map), Universal Search
│   ├── vehicles/          # Vehicles CRUD & Dedicated Vehicle Expiry Alert Screen
│   ├── sales/             # Daily Sales, Method Commission + 15% VAT, Lock, Cash Reconciliation
│   ├── billing/           # ZATCA QR Scanner, 4-Option Bills, Credit Payables, Tax Companies, VAT Return
│   ├── expenses/          # Rent, Electricity, Utility/Service, Receipts
│   ├── stakeholders/      # Fixed Amount Ledger (No Percentages)
│   ├── payroll/           # Warning Modal, Pro-rata, Auto Payroll, Mudad/WPS Export, Email/WA
│   ├── alerts-approvals/  # 4-Color Master Expiry Alerts & Approvals Queue
│   ├── printing/          # Letterhead + Faint Watermark, CR80 Designer, 33-Label/Thermal Designer
│   └── settings-system/   # Printers, Storage Health Monitor, Audit Logs, Trash, 1-Click Backup
└── lib/                   # Supabase Clients, R2 Presigned Utils, WebP Compressor, Hijri Utils, Auto-Draft Hook