"use client";

import Link from "next/link";
import {
  Banknote,
  FilePlus2,
  Receipt,
  HandCoins,
  UserPlus,
  IdCard,
  WalletCards,
  ArrowLeftRight,
} from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

const TILES = [
  {
    href: "/home/daily-sales",
    icon: Banknote,
    key: "dailySales" as const,
  },
  { href: "/home/add-bill", icon: FilePlus2, key: "addBill" as const },
  { href: "/home/expenses", icon: Receipt, key: "expenses" as const },
  {
    href: "/home/cash-handover",
    icon: HandCoins,
    key: "cashHandover" as const,
  },
  {
    href: "/home/add-employee",
    icon: UserPlus,
    key: "addEmployee" as const,
  },
  {
    href: "/home/update-cards",
    icon: IdCard,
    key: "updateCards" as const,
  },
  {
    href: "/home/salary-advance",
    icon: WalletCards,
    key: "salaryAdvance" as const,
  },
  {
    href: "/home/transfer-status",
    icon: ArrowLeftRight,
    key: "transferStatus" as const,
  },
];

export function StoreHomeGrid() {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      {TILES.map((tile) => {
        const Icon = tile.icon;
        return (
          <Link
            key={tile.href}
            href={tile.href}
            className="admin-exec-card flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:border-[#F59E0B]/50 hover:bg-slate-50 active:scale-[0.99] dark:border-slate-200/10 dark:bg-[#0F2136] dark:hover:bg-[#162D47]"
          >
            <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-[#152C5B]/10 text-[#152C5B] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
              <Icon className="size-6" />
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t.store.tiles[tile.key]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
