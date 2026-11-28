import { Suspense } from "react";
import { EmployeeDetails } from "@/features/employees/employee-details";

async function EmployeeDetailsBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EmployeeDetails id={id} />;
}

export default function EmployeeDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">…</p>}>
      <EmployeeDetailsBody params={params} />
    </Suspense>
  );
}
