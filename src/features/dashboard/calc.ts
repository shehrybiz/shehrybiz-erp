import { riyadhToday } from "@/lib/expiry";
import { formatRiyadhDate } from "@/lib/riyadh-date";
import { computeVatReturn, round2 } from "@/lib/vat-return";
import type {
  DashboardPeriodPreset,
  DashboardSummary,
  PaymentMethodKey,
  SalesTotals,
  VatBreakdown,
} from "./types";

export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export { round2 };

export function emptySales(): SalesTotals {
  return { gross: 0, commission: 0, commissionVat: 0, net: 0 };
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = Date.parse(`${isoDate}T12:00:00+03:00`);
  const next = new Date(base + days * 86_400_000);
  return formatRiyadhDate(next);
}

export function periodRange(
  preset: DashboardPeriodPreset,
  today = riyadhToday(),
): { fromDate: string; toDate: string; today: string } {
  if (preset === "today") return { fromDate: today, toDate: today, today };
  if (preset === "week") {
    return { fromDate: addDaysIso(today, -6), toDate: today, today };
  }
  const [y, m] = today.split("-");
  return { fromDate: `${y}-${m}-01`, toDate: today, today };
}

export function defaultPeriod(): { fromDate: string; toDate: string; today: string } {
  return periodRange("month");
}

/** Live ZATCA-style VAT — shared with Billing VAT Return via computeVatReturn. */
export function computeLiveVat(gross: number, billsTax: number, commissionVat: number): VatBreakdown {
  const vat = computeVatReturn({
    grossSales: gross,
    billTax: billsTax,
    commissionVat,
  });
  return {
    outputVat: vat.outputVat,
    inputVat: vat.inputVat,
    netVat: vat.netVat,
  };
}

export function normalizePaymentMethodName(name: string): PaymentMethodKey | null {
  const n = name.trim().toLowerCase();
  if (n === "cash") return "Cash";
  if (n === "mada") return "Mada";
  if (n === "visa") return "Visa";
  if (n === "mastercard" || n === "master card") return "Mastercard";
  if (n === "amex" || n === "american express" || n === "americanexpress") return "Amex";
  if (n === "transfer" || n === "bank transfer") return "Transfer";
  return null;
}

export const PAYMENT_METHOD_ORDER: PaymentMethodKey[] = [
  "Cash",
  "Mada",
  "Visa",
  "Mastercard",
  "Amex",
  "Transfer",
];

/** Fields required by the WhatsApp / nightly email digest body. */
export type DigestMetrics = {
  today: string;
  fromDate: string;
  toDate: string;
  periodSales: Pick<DashboardSummary["periodSales"], "gross" | "net">;
  expensesTotal: number;
  billsTotal: number;
  credit: Pick<DashboardSummary["credit"], "unpaid" | "unpaidAmount">;
  people: Pick<DashboardSummary["people"], "pendingApprovals">;
  expiry: Pick<DashboardSummary["expiry"], "red" | "orange">;
};

export function buildWhatsAppDigest(
  summary: DigestMetrics,
  labels: {
    title: string;
    today: string;
    period: string;
    gross: string;
    net: string;
    expenses: string;
    bills: string;
    creditUnpaid: string;
    pending: string;
    expiryRed: string;
    expiryOrange: string;
  },
): string {
  const lines = [
    labels.title,
    `${labels.today}: ${summary.today}`,
    `${labels.period}: ${summary.fromDate} → ${summary.toDate}`,
    "",
    `${labels.gross}: ${money(summary.periodSales.gross)}`,
    `${labels.net}: ${money(summary.periodSales.net)}`,
    `${labels.expenses}: ${money(summary.expensesTotal)}`,
    `${labels.bills}: ${money(summary.billsTotal)}`,
    `${labels.creditUnpaid}: ${summary.credit.unpaid} (${money(summary.credit.unpaidAmount)})`,
    `${labels.pending}: ${summary.people.pendingApprovals}`,
    `${labels.expiryRed}: ${summary.expiry.red}`,
    `${labels.expiryOrange}: ${summary.expiry.orange}`,
  ];
  return lines.join("\n");
}

export function whatsAppUrl(text: string, phone?: string | null): string {
  const encoded = encodeURIComponent(text);
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits) return `https://wa.me/${digits}?text=${encoded}`;
  return `https://wa.me/?text=${encoded}`;
}
