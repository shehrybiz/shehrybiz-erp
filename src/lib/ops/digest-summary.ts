import "server-only";

import type { DigestMetrics } from "@/features/dashboard/calc";
import { emptySales, periodRange, round2 } from "@/features/dashboard/calc";
import { daysUntil, expiryTone, riyadhToday } from "@/lib/expiry";
import { createAdminClient } from "@/lib/supabase/admin";

function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function countTone(dates: Array<string | null | undefined>, today: string): {
  red: number;
  orange: number;
} {
  let red = 0;
  let orange = 0;
  for (const raw of dates) {
    if (!raw) continue;
    const tone = expiryTone(daysUntil(String(raw).slice(0, 10), today));
    if (tone === "red") red += 1;
    else if (tone === "orange") orange += 1;
  }
  return { red, orange };
}

/** Load today-scoped KPIs for the nightly admin digest (service role). */
export async function loadDigestSummary(): Promise<DigestMetrics> {
  const today = riyadhToday();
  const { fromDate, toDate } = periodRange("today", today);
  const admin = createAdminClient();

  const [salesRes, expensesRes, billsRes, peopleRes, employeesRes, shopsRes, vehiclesRes] =
    await Promise.all([
      admin
        .from("daily_sales")
        .select("total_gross, total_commission, total_commission_vat, total_net")
        .gte("sale_date", fromDate)
        .lte("sale_date", toDate),
      admin
        .from("expenses")
        .select("amount")
        .is("deleted_at", null)
        .gte("expense_date", fromDate)
        .lte("expense_date", toDate),
      admin
        .from("bills")
        .select("total_amount, tax_amount, payment_method, payment_status, paid_amount")
        .gte("bill_date", fromDate)
        .lte("bill_date", toDate),
      admin
        .from("employees")
        .select("id", { count: "exact", head: true })
        .eq("approval_status", "pending")
        .is("deleted_at", null),
      admin
        .from("employees")
        .select("saudi_id_expiry, baladiya_expiry")
        .is("deleted_at", null),
      admin
        .from("stores")
        .select("cr_expiry, license_expiry, rent_expiry")
        .is("deleted_at", null),
      admin
        .from("vehicles")
        .select("istimara_expiry, insurance_expiry, fahas_expiry, operating_card_expiry")
        .is("deleted_at", null),
    ]);

  if (salesRes.error) throw new Error(salesRes.error.message);
  if (expensesRes.error) throw new Error(expensesRes.error.message);
  if (billsRes.error) throw new Error(billsRes.error.message);
  if (peopleRes.error) throw new Error(peopleRes.error.message);
  if (employeesRes.error) throw new Error(employeesRes.error.message);
  if (shopsRes.error) throw new Error(shopsRes.error.message);
  if (vehiclesRes.error) throw new Error(vehiclesRes.error.message);

  const periodSales = (salesRes.data ?? []).reduce(
    (acc, row) => ({
      gross: round2(acc.gross + num(row.total_gross)),
      commission: round2(acc.commission + num(row.total_commission)),
      commissionVat: round2(acc.commissionVat + num(row.total_commission_vat)),
      net: round2(acc.net + num(row.total_net)),
    }),
    emptySales(),
  );

  const expensesTotal = round2(
    (expensesRes.data ?? []).reduce((sum, row) => sum + num(row.amount), 0),
  );

  let billsTotal = 0;
  let unpaid = 0;
  let unpaidAmount = 0;
  for (const row of billsRes.data ?? []) {
    billsTotal = round2(billsTotal + num(row.total_amount));
    if (row.payment_method !== "Credit") continue;
    const status = String(row.payment_status);
    const remaining = round2(num(row.total_amount) - num(row.paid_amount));
    if (status === "unpaid") {
      unpaid += 1;
      unpaidAmount = round2(unpaidAmount + Math.max(0, remaining));
    } else if (status === "partial") {
      unpaidAmount = round2(unpaidAmount + Math.max(0, remaining));
    }
  }

  const expiryDates: Array<string | null | undefined> = [];
  for (const row of employeesRes.data ?? []) {
    expiryDates.push(row.saudi_id_expiry, row.baladiya_expiry);
  }
  for (const row of shopsRes.data ?? []) {
    expiryDates.push(row.cr_expiry, row.license_expiry, row.rent_expiry);
  }
  for (const row of vehiclesRes.data ?? []) {
    expiryDates.push(
      row.istimara_expiry,
      row.insurance_expiry,
      row.fahas_expiry,
      row.operating_card_expiry,
    );
  }
  const expiry = countTone(expiryDates, today);

  return {
    today,
    fromDate,
    toDate,
    periodSales: { gross: periodSales.gross, net: periodSales.net },
    expensesTotal,
    billsTotal,
    credit: { unpaid, unpaidAmount },
    people: { pendingApprovals: peopleRes.count ?? 0 },
    expiry,
  };
}
