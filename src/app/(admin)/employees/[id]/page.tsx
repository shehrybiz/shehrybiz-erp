"use client";

import { useParams } from "next/navigation";
import { EmployeeDetails } from "@/features/employees/employee-details";

export default function EmployeeDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return <EmployeeDetails id={id} />;
}
