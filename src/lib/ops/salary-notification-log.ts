import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type ServerSalaryNotificationInput = {
  payrollId: string | null;
  employeeId: string;
  channel: "email" | "whatsapp";
  status: "ok" | "failed" | "opened";
  detail?: string | null;
};

export async function insertSalaryNotificationLog(
  input: ServerSalaryNotificationInput,
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("salary_notification_logs").insert({
    payroll_id: input.payrollId,
    employee_id: input.employeeId,
    channel: input.channel,
    status: input.status,
    detail: input.detail ?? null,
  });
  if (error) throw new Error(error.message);
}
