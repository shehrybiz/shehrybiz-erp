"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Store,
  Car,
  LineChart,
  FileText,
  Wallet,
  Handshake,
  BellRing,
  CheckSquare,
  Settings,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { loadSidebarBadges } from "@/features/dashboard/api";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

type MenuKey =
  | "dashboard"
  | "employees"
  | "shops"
  | "vehicles"
  | "sales"
  | "billing"
  | "expenses"
  | "stakeholders"
  | "alerts"
  | "approvals"
  | "settings";

type Item = {
  href: string;
  icon: typeof LayoutDashboard;
  key: MenuKey;
  badge?: "expiry" | "pending";
};

type NavSection = {
  id: "overview" | "operations" | "finance" | "governance";
  items: Item[];
};

type SidebarChrome = {
  collapsed: boolean;
  mobileOpen: boolean;
  toggleCollapsed: () => void;
  openMobile: () => void;
  closeMobile: () => void;
};

const SidebarChromeContext = createContext<SidebarChrome | null>(null);

export function useSidebarChrome() {
  const value = useContext(SidebarChromeContext);
  if (!value) {
    throw new Error("useSidebarChrome must be used within AdminSidebarProvider");
  }
  return value;
}

const SECTIONS: NavSection[] = [
  {
    id: "overview",
    items: [{ href: "/dashboard", icon: LayoutDashboard, key: "dashboard" }],
  },
  {
    id: "operations",
    items: [
      { href: "/employees", icon: Users, key: "employees" },
      { href: "/shops", icon: Store, key: "shops" },
      { href: "/vehicles", icon: Car, key: "vehicles" },
    ],
  },
  {
    id: "finance",
    items: [
      { href: "/sales", icon: LineChart, key: "sales" },
      { href: "/billing", icon: FileText, key: "billing" },
      { href: "/expenses", icon: Wallet, key: "expenses" },
      { href: "/stakeholders", icon: Handshake, key: "stakeholders" },
    ],
  },
  {
    id: "governance",
    items: [
      { href: "/alerts", icon: BellRing, key: "alerts", badge: "expiry" },
      { href: "/approvals", icon: CheckSquare, key: "approvals", badge: "pending" },
      { href: "/settings", icon: Settings, key: "settings" },
    ],
  },
];

export function AdminSidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const value = useMemo<SidebarChrome>(
    () => ({
      collapsed,
      mobileOpen,
      toggleCollapsed: () => setCollapsed((v) => !v),
      openMobile: () => setMobileOpen(true),
      closeMobile: () => setMobileOpen(false),
    }),
    [collapsed, mobileOpen],
  );

  return (
    <SidebarChromeContext.Provider value={value}>{children}</SidebarChromeContext.Provider>
  );
}

/** Logo control — collapses sidebar on desktop, opens drawer on mobile. */
export function AdminLogoMenuButton({ className }: { className?: string }) {
  const { collapsed, toggleCollapsed, openMobile, closeMobile, mobileOpen } =
    useSidebarChrome();
  const { t } = useLanguage();

  const onClick = useCallback(() => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches) {
      toggleCollapsed();
      return;
    }
    if (mobileOpen) closeMobile();
    else openMobile();
  }, [toggleCollapsed, openMobile, closeMobile, mobileOpen]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]/50",
        className,
      )}
      aria-label={collapsed ? "Expand sidebar" : "Open menu"}
      title={t.appName}
    >
      <BrandLogo variant="icon" className="size-11" iconClassName="size-11 rounded-xl" tone="onDark" />
    </button>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { collapsed, mobileOpen, closeMobile, toggleCollapsed } = useSidebarChrome();
  const [badges, setBadges] = useState({ expiry: 0, pending: 0 });

  useEffect(() => {
    let active = true;
    void loadSidebarBadges()
      .then((data) => {
        if (active) setBadges(data);
      })
      .catch(() => {
        /* badges optional */
      });
    return () => {
      active = false;
    };
  }, []);

  const sectionLabel = (id: NavSection["id"]) => {
    if (id === "overview") return t.admin.navOverview;
    if (id === "operations") return t.admin.navOperations;
    if (id === "finance") return t.admin.navFinance;
    return t.admin.navGovernance;
  };

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] lg:hidden"
          aria-label="Close menu backdrop"
          onClick={closeMobile}
        />
      ) : null}

      <aside
        className={cn(
          "admin-exec-sidebar relative z-50 flex h-[100dvh] shrink-0 flex-col border-e border-slate-200/10 bg-gradient-to-b from-[#162D47] via-[#0F2136] to-[#0A1624] text-slate-200 transition-all duration-300",
          collapsed ? "w-[82px]" : "w-[270px]",
          "fixed inset-y-0 start-0 lg:sticky lg:translate-x-0",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full rtl:translate-x-full lg:rtl:translate-x-0",
        )}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -start-16 -top-20 size-48 rounded-full bg-[#2563EB]/20 blur-3xl" />
          <div className="absolute -end-16 bottom-10 size-48 rounded-full bg-[#F59E0B]/12 blur-3xl" />
        </div>

        <div className="relative z-10 flex items-center border-b border-slate-200/10 px-3 py-3">
          <button
            type="button"
            onClick={() => {
              if (
                typeof window !== "undefined" &&
                window.matchMedia("(min-width: 1024px)").matches
              ) {
                toggleCollapsed();
                return;
              }
              closeMobile();
            }}
            className={cn(
              "flex min-w-0 items-center rounded-xl text-start transition hover:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]/50",
              collapsed ? "mx-auto" : "w-full",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <BrandLogo variant="icon" className="size-10" iconClassName="size-10" tone="onDark" />
            ) : (
              <BrandLogo variant="wordmark" className="min-w-0 flex-1" tone="onDark" />
            )}
          </button>
        </div>

        <nav className="relative z-10 flex-1 space-y-1 overflow-y-auto px-2 py-3 text-[13.5px] font-medium">
          {SECTIONS.map((section) => (
            <div key={section.id} className="space-y-1">
              {!collapsed ? (
                <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400/80">
                  {sectionLabel(section.id)}
                </p>
              ) : null}
              {section.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                const badgeValue =
                  item.badge === "expiry"
                    ? badges.expiry
                    : item.badge === "pending"
                      ? badges.pending
                      : 0;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobile}
                    className={cn(
                      "relative flex min-h-11 items-center gap-3 rounded-xl px-3 transition-colors",
                      active
                        ? "border border-[#F59E0B]/35 bg-gradient-to-r from-[#F59E0B]/20 via-[#F59E0B]/10 to-transparent text-white shadow-sm"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white",
                      collapsed && "justify-center px-2",
                    )}
                    title={t.admin.menu[item.key]}
                  >
                    {active ? (
                      <span className="absolute start-0 top-2 bottom-2 w-[3px] rounded-full bg-[#F59E0B]" />
                    ) : null}
                    <Icon
                      className={cn(
                        "size-[18px] shrink-0",
                        active ? "text-[#FDE68A]" : "text-slate-400",
                      )}
                    />
                    {!collapsed ? (
                      <>
                        <span className="min-w-0 flex-1 truncate font-semibold">
                          {t.admin.menu[item.key]}
                        </span>
                        {badgeValue > 0 ? (
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums",
                              item.badge === "expiry"
                                ? "border-rose-500/30 bg-rose-500/20 text-rose-300"
                                : "border-[#F59E0B]/30 bg-[#F59E0B]/20 text-[#FDE68A]",
                            )}
                          >
                            {badgeValue}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
