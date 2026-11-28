"use client";

import { useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { AuditPanel } from "./audit-panel";
import { CommissionsPanel } from "./commissions-panel";
import { HealthPanel } from "./health-panel";
import { IdCardTemplatesPanel } from "./id-card-templates-panel";
import { InstitutionPanel } from "./institution-panel";
import { LabelsPanel } from "./labels-panel";
import { TrashPanel } from "./trash-panel";
import { UsersScreen } from "./users-screen";
import { AutomationScaffoldPanel } from "./automation-panel";

type Tab =
  | "users"
  | "institution"
  | "commissions"
  | "labels"
  | "idCards"
  | "audit"
  | "trash"
  | "health"
  | "automation";

export function SettingsScreen() {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>("users");

  const tabs: { id: Tab; label: string }[] = [
    { id: "users", label: t.settings.tabUsers },
    { id: "institution", label: t.settings.tabInstitution },
    { id: "commissions", label: t.settings.tabCommissions },
    { id: "labels", label: t.settings.tabLabels },
    { id: "idCards", label: t.settings.tabIdCards },
    { id: "audit", label: t.settings.tabAudit },
    { id: "trash", label: t.settings.tabTrash },
    { id: "health", label: t.settings.tabHealth },
    { id: "automation", label: t.settings.tabAutomation },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${
              tab === item.id
                ? "border-[var(--erp-primary)] bg-[var(--erp-primary)] text-white"
                : "border-[var(--erp-border)] bg-white text-slate-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "users" ? <UsersScreen /> : null}
      {tab === "institution" ? <InstitutionPanel /> : null}
      {tab === "commissions" ? <CommissionsPanel /> : null}
      {tab === "labels" ? <LabelsPanel /> : null}
      {tab === "idCards" ? <IdCardTemplatesPanel /> : null}
      {tab === "audit" ? <AuditPanel /> : null}
      {tab === "trash" ? <TrashPanel /> : null}
      {tab === "health" ? <HealthPanel /> : null}
      {tab === "automation" ? <AutomationScaffoldPanel /> : null}
    </div>
  );
}
