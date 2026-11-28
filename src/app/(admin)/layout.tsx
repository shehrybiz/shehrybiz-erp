"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import {
  AdminSidebar,
  AdminSidebarProvider,
} from "@/components/layout/admin-sidebar";
import { AdminTopbar } from "@/components/layout/admin-topbar";
import { useAppThemeDark } from "@/components/layout/theme-toggle";
import { useLanguage } from "@/contexts/language-context";
import { PageExportProvider } from "@/features/printing/export-context";
import { cn } from "@/lib/utils";

const TITLE_BY_PATH: Record<string, keyof typeof import("@/i18n/en").default.admin.menu> = {
  "/dashboard": "dashboard",
  "/employees": "employees",
  "/shops": "shops",
  "/vehicles": "vehicles",
  "/sales": "sales",
  "/billing": "billing",
  "/expenses": "expenses",
  "/stakeholders": "stakeholders",
  "/alerts": "alerts",
  "/approvals": "approvals",
  "/settings": "settings",
};

function AdminTitleTopbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const match = Object.entries(TITLE_BY_PATH)
    .sort(([a], [b]) => b.length - a.length)
    .find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  const key = match?.[1] ?? "dashboard";
  return <AdminTopbar title={t.admin.menu[key]} />;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dark = useAppThemeDark();

  return (
    <PageExportProvider>
      <AdminSidebarProvider>
        <div
          className={cn(
            "exec-shell flex min-h-full flex-1",
            dark ? "dark bg-[#0A1624] text-slate-100" : "bg-[#F8FAFC] text-slate-900",
          )}
        >
          <Suspense fallback={null}>
            <AdminSidebar />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            <Suspense fallback={<AdminTopbar title="" />}>
              <AdminTitleTopbar />
            </Suspense>
            <main className="admin-print-root flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </AdminSidebarProvider>
    </PageExportProvider>
  );
}
