import type { ExpiryTone } from "@/lib/expiry";

export type AlertEntityKind = "employee" | "shop" | "vehicle";

export type ExpiryAlertItem = {
  id: string;
  entityKind: AlertEntityKind;
  entityId: string;
  entityLabel: string;
  entityCode: string | null;
  docLabelKey:
    | "docSaudiId"
    | "docBaladiya"
    | "docCr"
    | "docLicense"
    | "docRent"
    | "docIstimara"
    | "docInsurance"
    | "docFahas"
    | "docOperating";
  expiryDate: string;
  days: number;
  tone: ExpiryTone;
  href: string;
};
