import { createClient } from "@/lib/supabase/client";
import type { IdCardLayout, IdCardTemplate, IdCardTemplateInput } from "./types";

const columns = `id, name, front_background_key, back_background_key, layout_json`;

export function defaultIdCardLayout(): IdCardLayout {
  return {
    show_job: true,
    show_shop: false,
    show_phone: true,
    show_email: true,
    show_iqama: true,
    company_override: "",
  };
}

function asLayout(value: unknown): IdCardLayout {
  const base = defaultIdCardLayout();
  if (!value || typeof value !== "object") return base;
  const row = value as Record<string, unknown>;
  return {
    show_job: row.show_job !== false,
    // Shop off by default (mockup has no shop line); only on when explicitly true.
    show_shop: row.show_shop === true,
    show_phone: row.show_phone !== false,
    show_email: row.show_email !== false,
    show_iqama: row.show_iqama !== false,
    company_override:
      typeof row.company_override === "string" ? row.company_override : "",
  };
}

function asTemplate(row: Record<string, unknown>): IdCardTemplate {
  return {
    id: String(row.id),
    name: String(row.name ?? "default"),
    front_background_key: row.front_background_key
      ? String(row.front_background_key)
      : null,
    back_background_key: row.back_background_key
      ? String(row.back_background_key)
      : null,
    layout: asLayout(row.layout_json),
  };
}

export async function getIdCardTemplate(): Promise<IdCardTemplate | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("id_card_templates")
    .select(columns)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? asTemplate(data as Record<string, unknown>) : null;
}

export async function saveIdCardTemplate(
  input: IdCardTemplateInput,
  id?: string,
): Promise<IdCardTemplate> {
  const supabase = createClient();
  const payload = {
    name: input.name.trim() || "default",
    layout_json: input.layout,
    ...(input.front_background_key !== undefined
      ? { front_background_key: input.front_background_key }
      : {}),
    ...(input.back_background_key !== undefined
      ? { back_background_key: input.back_background_key }
      : {}),
  };

  const query = id
    ? supabase.from("id_card_templates").update(payload).eq("id", id)
    : supabase.from("id_card_templates").insert(payload);

  const { data, error } = await query.select(columns).single();
  if (error) throw error;
  return asTemplate(data as Record<string, unknown>);
}
