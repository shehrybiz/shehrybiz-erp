import { daysUntil, expiryTone, TONE_ORDER } from "@/lib/expiry";
import { EXPORT_LIST_CAP, sliceForExport, type ListExportResult } from "@/lib/list-page";
import { fetchAllPages } from "@/lib/supabase/fetch-all";
import { createClient } from "@/lib/supabase/client";
import type { ExpiryAlertItem } from "./alerts-types";

function pushDoc(
  list: ExpiryAlertItem[],
  item: {
    entityKind: ExpiryAlertItem["entityKind"];
    entityId: string;
    entityLabel: string;
    entityCode: string | null;
    docLabelKey: ExpiryAlertItem["docLabelKey"];
    expiryDate: string | null;
    href: string;
  },
) {
  if (!item.expiryDate) return;
  const days = daysUntil(item.expiryDate);
  if (days === null) return;
  const tone = expiryTone(days);
  if (tone === "none") return;
  list.push({
    entityKind: item.entityKind,
    entityId: item.entityId,
    entityLabel: item.entityLabel,
    entityCode: item.entityCode,
    docLabelKey: item.docLabelKey,
    href: item.href,
    id: `${item.entityKind}:${item.entityId}:${item.docLabelKey}`,
    expiryDate: item.expiryDate.slice(0, 10),
    days,
    tone,
  });
}

export async function listExpiryAlerts(): Promise<ExpiryAlertItem[]> {
  const supabase = createClient();
  const [employees, shops, vehicles] = await Promise.all([
    fetchAllPages(async (from, to) =>
      await supabase
        .from("employees")
        .select("id, employee_code, name_en, name_ar, saudi_id_expiry, baladiya_expiry")
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllPages(async (from, to) =>
      await supabase
        .from("stores")
        .select("id, store_code, name_en, name_ar, cr_expiry, license_expiry, rent_expiry")
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .range(from, to),
    ),
    fetchAllPages(async (from, to) =>
      await supabase
        .from("vehicles")
        .select(
          "id, plate_en, plate_ar, model, istimara_expiry, insurance_expiry, fahas_expiry, operating_card_expiry",
        )
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  const items: ExpiryAlertItem[] = [];

  for (const row of employees) {
    const label = String(row.name_en);
    pushDoc(items, {
      entityKind: "employee",
      entityId: String(row.id),
      entityLabel: label,
      entityCode: row.employee_code ? String(row.employee_code) : null,
      docLabelKey: "docSaudiId",
      expiryDate: row.saudi_id_expiry ? String(row.saudi_id_expiry) : null,
      href: `/employees/${row.id}`,
    });
    pushDoc(items, {
      entityKind: "employee",
      entityId: String(row.id),
      entityLabel: label,
      entityCode: row.employee_code ? String(row.employee_code) : null,
      docLabelKey: "docBaladiya",
      expiryDate: row.baladiya_expiry ? String(row.baladiya_expiry) : null,
      href: `/employees/${row.id}`,
    });
  }

  for (const row of shops) {
    const label = String(row.name_en);
    const base = {
      entityKind: "shop" as const,
      entityId: String(row.id),
      entityLabel: label,
      entityCode: row.store_code ? String(row.store_code) : null,
      href: `/shops/${row.id}`,
    };
    pushDoc(items, { ...base, docLabelKey: "docCr", expiryDate: row.cr_expiry ? String(row.cr_expiry) : null });
    pushDoc(items, {
      ...base,
      docLabelKey: "docLicense",
      expiryDate: row.license_expiry ? String(row.license_expiry) : null,
    });
    pushDoc(items, {
      ...base,
      docLabelKey: "docRent",
      expiryDate: row.rent_expiry ? String(row.rent_expiry) : null,
    });
  }

  for (const row of vehicles) {
    const label = String(row.plate_en || row.plate_ar || row.model || row.id);
    const base = {
      entityKind: "vehicle" as const,
      entityId: String(row.id),
      entityLabel: label,
      entityCode: row.model ? String(row.model) : null,
      href: "/vehicles",
    };
    pushDoc(items, {
      ...base,
      docLabelKey: "docIstimara",
      expiryDate: row.istimara_expiry ? String(row.istimara_expiry) : null,
    });
    pushDoc(items, {
      ...base,
      docLabelKey: "docInsurance",
      expiryDate: row.insurance_expiry ? String(row.insurance_expiry) : null,
    });
    pushDoc(items, {
      ...base,
      docLabelKey: "docFahas",
      expiryDate: row.fahas_expiry ? String(row.fahas_expiry) : null,
    });
    pushDoc(items, {
      ...base,
      docLabelKey: "docOperating",
      expiryDate: row.operating_card_expiry ? String(row.operating_card_expiry) : null,
    });
  }

  return items.sort((a, b) => {
    const toneDiff = TONE_ORDER[a.tone] - TONE_ORDER[b.tone];
    if (toneDiff !== 0) return toneDiff;
    return a.days - b.days;
  });
}

export async function listExpiryAlertsForExport(): Promise<ListExportResult<ExpiryAlertItem>> {
  const rows = await listExpiryAlerts();
  return sliceForExport(rows, EXPORT_LIST_CAP);
}
