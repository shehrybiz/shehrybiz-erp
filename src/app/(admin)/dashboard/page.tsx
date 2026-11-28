"use client";

import { Suspense } from "react";
import { DashboardScreen } from "@/features/dashboard/dashboard-screen";

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardScreen />
    </Suspense>
  );
}
