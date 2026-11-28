import { Suspense } from "react";
import { connection } from "next/server";
import { previousPeriod } from "@/features/payroll/calc";
import { PayrollScreen } from "@/features/payroll/payroll-screen";
import { formatRiyadhDate } from "@/lib/riyadh-date";

async function PayrollBody() {
  await connection();
  const period = previousPeriod(formatRiyadhDate());
  return (
    <PayrollScreen
      initialYear={String(period.year)}
      initialMonth={String(period.month)}
    />
  );
}

export default function PayrollPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">…</p>}>
      <PayrollBody />
    </Suspense>
  );
}
