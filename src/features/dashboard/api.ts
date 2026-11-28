import { listExpiryAlerts } from "@/features/alerts-approvals/alerts-api";
import { getCashRecon } from "@/features/cash-handover/api";
import { createClient } from "@/lib/supabase/client";
import { fetchAllPages } from "@/lib/supabase/fetch-all";
import {
  computeLiveVat,
  emptySales,
  normalizePaymentMethodName,
  PAYMENT_METHOD_ORDER,
  round2,
} from "./calc";
import type {
  CashShopRow,
  CreditCounts,
  DashboardSummary,
  ExpiryCounts,
  ExpiryPreviewItem,
  PaymentMethodTotal,
  PendingPreviewItem,
  PeopleCounts,
  SalesTotals,
  ShopCompareRow,
  ShopOption,
} from "./types";

function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function shopLabel(shop: ShopOption, preferAr: boolean): string {
  if (preferAr && shop.name_ar) return shop.name_ar;
  return shop.store_code ? `${shop.store_code} · ${shop.name_en}` : shop.name_en;
}

export async function listShops(): Promise<ShopOption[]> {
  const supabase = createClient();
  const rows = await fetchAllPages(async (from, to) =>
    await supabase
      .from("stores")
      .select("id, store_code, name_en, name_ar")
      .is("deleted_at", null)
      .order("store_code", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to),
  );
  return rows as ShopOption[];
}

export async function loadSidebarBadges(): Promise<{ expiry: number; pending: number }> {
  const [alerts, supabase] = await Promise.all([listExpiryAlerts(), Promise.resolve(createClient())]);
  const critical = alerts.filter((row) => row.tone === "red" || row.tone === "orange").length;
  const { count, error } = await supabase
    .from("employees")
    .select("id", { count: "exact", head: true })
    .eq("approval_status", "pending")
    .is("deleted_at", null);
  if (error) throw error;
  return { expiry: critical, pending: count ?? 0 };
}

async function sumSales(
  fromDate: string,
  toDate: string,
  storeId?: string | null,
): Promise<SalesTotals> {
  const supabase = createClient();
  const data = await fetchAllPages(async (from, to) => {
    let query = supabase
      .from("daily_sales")
      .select("total_gross, total_commission, total_commission_vat, total_net")
      .gte("sale_date", fromDate)
      .lte("sale_date", toDate);
    if (storeId) query = query.eq("store_id", storeId);
    return await query.order("id", { ascending: true }).range(from, to);
  });
  return data.reduce<SalesTotals>(
    (acc, row) => ({
      gross: round2(acc.gross + num(row.total_gross)),
      commission: round2(acc.commission + num(row.total_commission)),
      commissionVat: round2(acc.commissionVat + num(row.total_commission_vat)),
      net: round2(acc.net + num(row.total_net)),
    }),
    emptySales(),
  );
}

async function sumExpenses(
  fromDate: string,
  toDate: string,
  storeId?: string | null,
): Promise<number> {
  const supabase = createClient();
  const data = await fetchAllPages(async (from, to) => {
    let query = supabase
      .from("expenses")
      .select("amount")
      .is("deleted_at", null)
      .gte("expense_date", fromDate)
      .lte("expense_date", toDate);
    if (storeId) query = query.eq("store_id", storeId);
    return await query.order("id", { ascending: true }).range(from, to);
  });
  return round2(data.reduce((sum, row) => sum + num(row.amount), 0));
}

async function sumBillsAndCredit(
  fromDate: string,
  toDate: string,
  storeId?: string | null,
): Promise<{ total: number; taxTotal: number; credit: CreditCounts }> {
  const supabase = createClient();
  const data = await fetchAllPages(async (from, to) => {
    let query = supabase
      .from("bills")
      .select("total_amount, tax_amount, payment_method, payment_status, paid_amount")
      .gte("bill_date", fromDate)
      .lte("bill_date", toDate);
    if (storeId) query = query.eq("store_id", storeId);
    return await query.order("id", { ascending: true }).range(from, to);
  });

  const credit: CreditCounts = { unpaid: 0, partial: 0, paid: 0, unpaidAmount: 0 };
  let total = 0;
  let taxTotal = 0;
  for (const row of data) {
    total = round2(total + num(row.total_amount));
    taxTotal = round2(taxTotal + num(row.tax_amount));
    if (row.payment_method === "Credit") {
      const status = String(row.payment_status);
      const remaining = round2(num(row.total_amount) - num(row.paid_amount));
      if (status === "unpaid") {
        credit.unpaid += 1;
        credit.unpaidAmount = round2(credit.unpaidAmount + Math.max(0, remaining));
      } else if (status === "partial") {
        credit.partial += 1;
        credit.unpaidAmount = round2(credit.unpaidAmount + Math.max(0, remaining));
      } else if (status === "paid") {
        credit.paid += 1;
      }
    }
  }
  return { total, taxTotal, credit };
}

async function peopleCounts(storeId?: string | null): Promise<PeopleCounts> {
  const supabase = createClient();
  const data = await fetchAllPages(async (from, to) => {
    let query = supabase
      .from("employees")
      .select("employment_status, approval_status, is_external")
      .is("deleted_at", null);
    if (storeId) query = query.eq("store_id", storeId);
    return await query.order("id", { ascending: true }).range(from, to);
  });

  let active = 0;
  let inactive = 0;
  let external = 0;
  let pendingApprovals = 0;
  for (const row of data) {
    if (row.approval_status === "pending") pendingApprovals += 1;
    if (row.is_external) external += 1;
    if (row.employment_status === "active") active += 1;
    else if (row.employment_status === "inactive" || row.employment_status === "terminated") {
      inactive += 1;
    }
  }
  return { active, inactive, external, pendingApprovals };
}

async function pendingPreview(storeId?: string | null): Promise<PendingPreviewItem[]> {
  const supabase = createClient();
  let query = supabase
    .from("employees")
    .select("id, name_en, name_ar, employee_code, job_position, store:stores(store_code, name_en)")
    .eq("approval_status", "pending")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(3);
  if (storeId) query = query.eq("store_id", storeId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => {
    const store = row.store as { store_code?: string; name_en?: string } | null;
    const shop = store?.store_code ?? store?.name_en ?? "—";
    return {
      id: String(row.id),
      name: String(row.name_en ?? row.name_ar ?? row.employee_code ?? "—"),
      detail: `${shop} · ${row.job_position ?? "—"}`,
    };
  });
}

async function paymentMethodTotals(
  fromDate: string,
  toDate: string,
  storeId?: string | null,
): Promise<PaymentMethodTotal[]> {
  const supabase = createClient();
  const methods = await fetchAllPages(async (from, to) =>
    await supabase
      .from("sales_payment_methods")
      .select("id, name")
      .order("id", { ascending: true })
      .range(from, to),
  );

  const idToKey = new Map<string, ReturnType<typeof normalizePaymentMethodName>>();
  for (const method of methods ?? []) {
    idToKey.set(String(method.id), normalizePaymentMethodName(String(method.name)));
  }

  const sales = await fetchAllPages(async (from, to) => {
    let query = supabase
      .from("daily_sales")
      .select("id")
      .gte("sale_date", fromDate)
      .lte("sale_date", toDate)
      .order("id", { ascending: true });
    if (storeId) query = query.eq("store_id", storeId);
    return await query.range(from, to);
  });
  const saleIds = sales.map((row) => String(row.id));

  const totals = new Map(
    PAYMENT_METHOD_ORDER.map((key) => [
      key,
      { key, gross: 0, commission: 0, commissionVat: 0, net: 0 } satisfies PaymentMethodTotal,
    ]),
  );

  if (saleIds.length === 0) return [...totals.values()];

  for (let index = 0; index < saleIds.length; index += 250) {
    const ids = saleIds.slice(index, index + 250);
    const lines = await fetchAllPages(async (from, to) =>
      await supabase
        .from("daily_sale_breakdowns")
        .select("payment_method_id, gross_amount, commission_amount, commission_vat, net_amount")
        .in("daily_sale_id", ids)
        .order("daily_sale_id", { ascending: true })
        .order("payment_method_id", { ascending: true })
        .range(from, to),
    );
    for (const line of lines) {
      const key = idToKey.get(String(line.payment_method_id));
      if (!key) continue;
      const current = totals.get(key)!;
      current.gross = round2(current.gross + num(line.gross_amount));
      current.commission = round2(current.commission + num(line.commission_amount));
      current.commissionVat = round2(current.commissionVat + num(line.commission_vat));
      current.net = round2(current.net + num(line.net_amount));
    }
  }

  return PAYMENT_METHOD_ORDER.map((key) => totals.get(key)!);
}

async function shopMaps(
  fromDate: string,
  toDate: string,
  storeId?: string | null,
): Promise<{
  sales: Map<string, number>;
  expenses: Map<string, number>;
  lockedToday: Map<string, boolean>;
}> {
  const supabase = createClient();
  const [salesData, expensesData, locks] = await Promise.all([
    fetchAllPages(async (from, to) => {
      let query = supabase
        .from("daily_sales")
        .select("store_id, total_gross, sale_date, is_locked")
        .gte("sale_date", fromDate)
        .lte("sale_date", toDate);
      if (storeId) query = query.eq("store_id", storeId);
      return await query.order("id", { ascending: true }).range(from, to);
    }),
    fetchAllPages(async (from, to) => {
      let query = supabase
        .from("expenses")
        .select("store_id, amount")
        .is("deleted_at", null)
        .gte("expense_date", fromDate)
        .lte("expense_date", toDate);
      if (storeId) query = query.eq("store_id", storeId);
      return await query.order("id", { ascending: true }).range(from, to);
    }),
    fetchAllPages(async (from, to) => {
      let query = supabase
        .from("daily_sales")
        .select("store_id, is_locked")
        .eq("sale_date", toDate);
      if (storeId) query = query.eq("store_id", storeId);
      return await query.order("id", { ascending: true }).range(from, to);
    }),
  ]);

  const sales = new Map<string, number>();
  const lockedToday = new Map<string, boolean>();
  for (const row of salesData) {
    const id = String(row.store_id);
    sales.set(id, round2((sales.get(id) ?? 0) + num(row.total_gross)));
  }

  for (const row of locks) {
    lockedToday.set(String(row.store_id), Boolean(row.is_locked));
  }

  const expenses = new Map<string, number>();
  for (const row of expensesData) {
    const id = String(row.store_id);
    expenses.set(id, round2((expenses.get(id) ?? 0) + num(row.amount)));
  }

  return { sales, expenses, lockedToday };
}

export async function loadDashboard(input: {
  fromDate: string;
  toDate: string;
  today: string;
  storeId?: string | null;
  preferAr?: boolean;
}): Promise<DashboardSummary> {
  const shops = await listShops();
  const scopedShops = input.storeId
    ? shops.filter((shop) => shop.id === input.storeId)
    : shops;

  const [
    todaySales,
    periodSales,
    expensesTotal,
    bills,
    people,
    pending,
    expiryRows,
    paymentMethods,
    maps,
  ] = await Promise.all([
    sumSales(input.today, input.today, input.storeId),
    sumSales(input.fromDate, input.toDate, input.storeId),
    sumExpenses(input.fromDate, input.toDate, input.storeId),
    sumBillsAndCredit(input.fromDate, input.toDate, input.storeId),
    peopleCounts(input.storeId),
    pendingPreview(input.storeId),
    listExpiryAlerts(),
    paymentMethodTotals(input.fromDate, input.toDate, input.storeId),
    shopMaps(input.fromDate, input.toDate, input.storeId),
  ]);

  const cashRows: CashShopRow[] = await Promise.all(
    scopedShops.map(async (shop) => {
      const recon = await getCashRecon(shop.id, input.today);
      return {
        storeId: shop.id,
        storeLabel: shopLabel(shop, Boolean(input.preferAr)),
        storeCode: shop.store_code,
        sales: maps.sales.get(shop.id) ?? 0,
        expenses: maps.expenses.get(shop.id) ?? 0,
        expected: recon.expected,
        handed: recon.handedOver,
        variance: recon.variance,
        locked: maps.lockedToday.get(shop.id) ?? false,
      };
    }),
  );

  const expiry: ExpiryCounts = { red: 0, orange: 0, yellow: 0, green: 0 };
  const expiryPreview: ExpiryPreviewItem[] = [];
  for (const row of expiryRows) {
    if (row.tone === "red" || row.tone === "orange" || row.tone === "yellow" || row.tone === "green") {
      expiry[row.tone] += 1;
      if (expiryPreview.length < 3 && row.tone !== "green") {
        expiryPreview.push({
          id: row.id,
          tone: row.tone,
          label: `${row.entityCode ?? ""} · ${row.entityLabel}`.replace(/^ · /, ""),
          daysLabel: `${row.days}d`,
          href: row.href,
        });
      }
    }
  }

  const shopCompare: ShopCompareRow[] = scopedShops.map((shop) => ({
    storeId: shop.id,
    storeLabel: shopLabel(shop, Boolean(input.preferAr)),
    sales: maps.sales.get(shop.id) ?? 0,
    expenses: maps.expenses.get(shop.id) ?? 0,
  }));

  const expectedCashTotal = round2(cashRows.reduce((sum, row) => sum + row.expected, 0));
  const handedCashTotal = round2(cashRows.reduce((sum, row) => sum + row.handed, 0));
  const cashVarianceTotal = round2(expectedCashTotal - handedCashTotal);
  const vat = computeLiveVat(
    periodSales.gross,
    bills.taxTotal,
    periodSales.commissionVat,
  );

  return {
    today: input.today,
    fromDate: input.fromDate,
    toDate: input.toDate,
    storeId: input.storeId ?? null,
    todaySales,
    periodSales,
    expensesTotal,
    billsTotal: bills.total,
    billsTaxTotal: bills.taxTotal,
    credit: bills.credit,
    paymentMethods,
    cashRows,
    people,
    expiry,
    expiryPreview,
    pendingPreview: pending,
    shopCompare,
    vat,
    expectedCashTotal,
    handedCashTotal,
    cashVarianceTotal,
    netOperatingPosition: round2(periodSales.net - expensesTotal),
  };
}
