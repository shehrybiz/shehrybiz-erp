import { createClient } from "@/lib/supabase/client";

export type SalaryNotificationChannel = "email" | "whatsapp";
export type SalaryNotificationStatus = "ok" | "failed" | "opened";

export type SalaryNotificationInput = {
  payrollId: string | null;
  employeeId: string;
  channel: SalaryNotificationChannel;
  status: SalaryNotificationStatus;
  detail?: string | null;
};

/** Admin client insert into salary_notification_logs (RLS: admin-only). */
export async function logSalaryNotification(input: SalaryNotificationInput): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("salary_notification_logs").insert({
    payroll_id: input.payrollId,
    employee_id: input.employeeId,
    channel: input.channel,
    status: input.status,
    detail: input.detail ?? null,
  });
  if (error) throw error;
}

export function buildSalarySlipWhatsAppText(input: {
  company: string;
  period: string;
  name: string;
  employeeCode: string;
  base: string;
  bonus: string;
  advances: string;
  deductions: string;
  net: string;
}): string {
  return [
    input.company,
    `Salary slip — ${input.period}`,
    "",
    `Employee: ${input.name}`,
    `ID: ${input.employeeCode}`,
    `Basic: SAR ${input.base}`,
    `Bonus: SAR ${input.bonus}`,
    `Advances: SAR ${input.advances}`,
    `Deductions: SAR ${input.deductions}`,
    `Net: SAR ${input.net}`,
  ].join("\n");
}
