"use client";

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

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const dark = useAppThemeDark();
  const match = Object.entries(TITLE_BY_PATH)
    .sort(([a], [b]) => b.length - a.length)
    .find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  const key = match?.[1] ?? "dashboard";
  const title = t.admin.menu[key];

  return (
    <PageExportProvider>
      <AdminSidebarProvider>
        <div
          className={cn(
            "exec-shell flex min-h-full flex-1",
            dark ? "dark bg-[#0A1624] text-slate-100" : "bg-[#F8FAFC] text-slate-900",
          )}
        >
          <AdminSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <AdminTopbar title={title} />
            <main className="admin-print-root flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </AdminSidebarProvider>
    </PageExportProvider>
  );
}
