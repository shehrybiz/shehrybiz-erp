"use client";

import { pdf } from "@react-pdf/renderer";
import type { InstitutionSettings } from "@/features/settings-system/types";
import { fetchViewUrl } from "@/lib/r2/upload-client";
import {
  SalarySlipDocument,
  type SalarySlipInput,
} from "./slip-document";

export type { SalarySlipInput };

async function logoDataUrl(objectKey: string | null | undefined): Promise<string | null> {
  if (!objectKey) return null;
  try {
    const viewUrl = await fetchViewUrl(objectKey);
    const response = await fetch(viewUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadSalarySlipPdf(
  slip: SalarySlipInput,
  institution: InstitutionSettings | null,
): Promise<void> {
  const logoSrc = await logoDataUrl(institution?.logo_key);
  const company = institution?.company_name_en || institution?.company_name_ar || "ShehryBiz";

  const blob = await pdf(
    <SalarySlipDocument
      slip={slip}
      institution={{
        company,
        logoSrc,
        taxId: institution?.tax_id,
        crNumber: institution?.cr_number,
        letterheadTopMm: institution?.letterhead_top_mm,
        letterheadBottomMm: institution?.letterhead_bottom_mm,
        watermarkOpacity: institution?.watermark_opacity,
      }}
    />,
  ).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = slip.filename;
  link.click();
  URL.revokeObjectURL(url);
}
