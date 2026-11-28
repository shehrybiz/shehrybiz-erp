import {
  EXPORT_LIST_CAP,
  sliceForExport,
  type ListExportResult,
} from "@/lib/list-page";
import { createClient } from "@/lib/supabase/client";
import type {
  AppUser,
  CreateUserInput,
  InstitutionInput,
  InstitutionSettings,
  LabelPrintInput,
  LabelPrintMode,
  LabelPrintSettings,
  SalesMethodSettings,
  SettingsShopRef,
  UpdateUserInput,
} from "./types";

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asInstitution(row: Record<string, unknown>): InstitutionSettings {
  return {
    id: String(row.id),
    company_name_ar: row.company_name_ar ? String(row.company_name_ar) : null,
    company_name_en: row.company_name_en ? String(row.company_name_en) : null,
    logo_key: row.logo_key ? String(row.logo_key) : null,
    cr_number: row.cr_number ? String(row.cr_number) : null,
    tax_id: row.tax_id ? String(row.tax_id) : null,
    address: row.address ? String(row.address) : null,
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    admin_whatsapp: row.admin_whatsapp ? String(row.admin_whatsapp) : null,
    letterhead_top_mm: num(row.letterhead_top_mm, 0),
    letterhead_bottom_mm: num(row.letterhead_bottom_mm, 0),
    watermark_opacity: num(row.watermark_opacity, 0.08),
  };
}

async function parseJson<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & {
    error?: string;
    profileUpdated?: boolean;
    passwordUpdated?: boolean;
  };
  if (!response.ok) {
    if (body.profileUpdated && body.passwordUpdated === false) {
      throw new Error(`profile_updated:${body.error || "Password update failed"}`);
    }
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return body;
}

export async function listShopsForUsers(): Promise<SettingsShopRef[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("list_transfer_shop_options");
  if (error) throw error;
  return (data ?? []) as SettingsShopRef[];
}

export async function listUsers(): Promise<AppUser[]> {
  const data = await parseJson<{ users: AppUser[] }>(await fetch("/api/admin/users"));
  return data.users;
}

export async function listUsersForExport(): Promise<ListExportResult<AppUser>> {
  const users = await listUsers();
  return sliceForExport(users, EXPORT_LIST_CAP);
}

export async function createUser(input: CreateUserInput): Promise<AppUser> {
  const data = await parseJson<{ user: AppUser }>(
    await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return data.user;
}

export async function updateUser(input: UpdateUserInput): Promise<AppUser> {
  const data = await parseJson<{ user: AppUser }>(
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return data.user;
}

export async function archiveUser(id: string): Promise<void> {
  await parseJson<{ ok: boolean }>(
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, archive: true }),
    }),
  );
}

const institutionColumns = `
  id, company_name_ar, company_name_en, logo_key, cr_number, tax_id, address, phone, email,
  admin_whatsapp, letterhead_top_mm, letterhead_bottom_mm, watermark_opacity
`;

export async function getInstitutionSettings(): Promise<InstitutionSettings | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("institution_settings")
    .select(institutionColumns)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? asInstitution(data as Record<string, unknown>) : null;
}

export async function saveInstitutionSettings(
  input: InstitutionInput,
  id?: string,
): Promise<InstitutionSettings> {
  const supabase = createClient();
  const payload = {
    company_name_en: input.company_name_en.trim() || null,
    company_name_ar: input.company_name_ar.trim() || null,
    cr_number: input.cr_number.trim() || null,
    tax_id: input.tax_id.trim() || null,
    address: input.address.trim() || null,
    phone: input.phone.trim() || null,
    email: input.email.trim() || null,
    admin_whatsapp: input.admin_whatsapp.trim() || null,
    letterhead_top_mm: input.letterhead_top_mm,
    letterhead_bottom_mm: input.letterhead_bottom_mm,
    watermark_opacity: input.watermark_opacity,
    ...(input.logo_key !== undefined ? { logo_key: input.logo_key } : {}),
  };

  const query = id
    ? supabase.from("institution_settings").update(payload).eq("id", id)
    : supabase.from("institution_settings").insert(payload);

  const { data, error } = await query.select(institutionColumns).single();
  if (error) throw error;
  return asInstitution(data as Record<string, unknown>);
}

export async function listSalesMethodSettings(): Promise<SalesMethodSettings[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("sales_payment_methods")
    .select("id, name, commission_rate, apply_commission_vat, is_active")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    commission_rate: num(row.commission_rate),
    apply_commission_vat: Boolean(row.apply_commission_vat),
    is_active: Boolean(row.is_active),
  }));
}

export async function updateSalesMethodSettings(
  id: string,
  input: { commission_rate: number; apply_commission_vat: boolean; is_active: boolean },
): Promise<SalesMethodSettings> {
  if (
    !Number.isFinite(input.commission_rate) ||
    input.commission_rate < 0 ||
    input.commission_rate > 100
  ) {
    throw new Error("invalid_commission_rate");
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("sales_payment_methods")
    .update({
      commission_rate: input.commission_rate,
      apply_commission_vat: input.apply_commission_vat,
      is_active: input.is_active,
    })
    .eq("id", id)
    .select("id, name, commission_rate, apply_commission_vat, is_active")
    .single();
  if (error) throw error;
  return {
    id: String(data.id),
    name: String(data.name),
    commission_rate: num(data.commission_rate),
    apply_commission_vat: Boolean(data.apply_commission_vat),
    is_active: Boolean(data.is_active),
  };
}

const labelColumns = `
  id, mode, width_mm, height_mm, name_highlight_style
`;

function asLabelMode(value: unknown): LabelPrintMode {
  return value === "thermal" ? "thermal" : "a4_33";
}

function asLabelSettings(row: Record<string, unknown>): LabelPrintSettings {
  return {
    id: String(row.id),
    mode: asLabelMode(row.mode),
    width_mm: num(row.width_mm, 70),
    height_mm: num(row.height_mm, 25.4),
    name_highlight_style: row.name_highlight_style
      ? String(row.name_highlight_style)
      : "bold",
  };
}

export function defaultLabelPrintSettings(): LabelPrintSettings {
  return {
    id: "",
    mode: "a4_33",
    width_mm: 70,
    height_mm: 25.4,
    name_highlight_style: "bold",
  };
}

export async function getLabelPrintSettings(): Promise<LabelPrintSettings> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("label_print_settings")
    .select(labelColumns)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data
    ? asLabelSettings(data as Record<string, unknown>)
    : defaultLabelPrintSettings();
}

export async function saveLabelPrintSettings(
  input: LabelPrintInput,
  id?: string,
): Promise<LabelPrintSettings> {
  const supabase = createClient();
  const payload = {
    mode: input.mode,
    width_mm: input.width_mm,
    height_mm: input.height_mm,
    name_highlight_style: input.name_highlight_style.trim() || "bold",
  };

  const query = id
    ? supabase.from("label_print_settings").update(payload).eq("id", id)
    : supabase.from("label_print_settings").insert(payload);

  const { data, error } = await query.select(labelColumns).single();
  if (error) throw error;
  return asLabelSettings(data as Record<string, unknown>);
}
