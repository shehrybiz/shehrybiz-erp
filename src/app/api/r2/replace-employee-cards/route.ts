import { NextResponse } from "next/server";
import { loadR2Caller } from "@/lib/r2/authorize";
import { deleteObject } from "@/lib/r2/presign";
import { createClient } from "@/lib/supabase/server";

type CardUpdateBody = {
  employeeId?: string;
  saudi_id_expiry?: string | null;
  baladiya_expiry?: string | null;
  saudi_id_key?: string | null;
  baladiya_key?: string | null;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isDateOrNull(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function isNewCardKey(
  key: string,
  employeeId: string,
  card: "saudi-id" | "baladiya",
): boolean {
  return new RegExp(`^employees/${employeeId}/${card}-\\d+\\.webp$`).test(key);
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await loadR2Caller(supabase, user.id);
    if (!profile || !profile.is_active || profile.deleted_at) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json()) as CardUpdateBody;
    const employeeId = body.employeeId?.trim();
    if (!employeeId || !isUuid(employeeId)) {
      return NextResponse.json({ error: "Invalid employeeId" }, { status: 400 });
    }
    if (
      !isDateOrNull(body.saudi_id_expiry) ||
      !isDateOrNull(body.baladiya_expiry) ||
      (body.saudi_id_key !== undefined &&
        body.saudi_id_key !== null &&
        typeof body.saudi_id_key !== "string") ||
      (body.baladiya_key !== undefined &&
        body.baladiya_key !== null &&
        typeof body.baladiya_key !== "string")
    ) {
      return NextResponse.json({ error: "Invalid card data" }, { status: 400 });
    }

    const { data: employee, error: employeeError } = await supabase
      .from("employees")
      .select("id, store_id, saudi_id_key, baladiya_key")
      .eq("id", employeeId)
      .is("deleted_at", null)
      .maybeSingle();
    if (employeeError) throw employeeError;
    if (!employee) return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    if (
      profile.role !== "admin" &&
      (profile.role !== "store_user" ||
        !profile.assigned_store_id ||
        String(employee.store_id) !== profile.assigned_store_id)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const oldSaudiKey = employee.saudi_id_key ? String(employee.saudi_id_key) : null;
    const oldBaladiyaKey = employee.baladiya_key ? String(employee.baladiya_key) : null;
    const newSaudiKey =
      body.saudi_id_key === undefined
        ? oldSaudiKey
        : body.saudi_id_key;
    const newBaladiyaKey =
      body.baladiya_key === undefined
        ? oldBaladiyaKey
        : body.baladiya_key;

    if (
      (newSaudiKey &&
        newSaudiKey !== oldSaudiKey &&
        !isNewCardKey(newSaudiKey, employeeId, "saudi-id")) ||
      (newBaladiyaKey &&
        newBaladiyaKey !== oldBaladiyaKey &&
        !isNewCardKey(newBaladiyaKey, employeeId, "baladiya"))
    ) {
      return NextResponse.json({ error: "Invalid card object key" }, { status: 400 });
    }

    const { data: updated, error: updateError } = await supabase
      .from("employees")
      .update({
        saudi_id_expiry: body.saudi_id_expiry,
        baladiya_expiry: body.baladiya_expiry,
        saudi_id_key: newSaudiKey,
        baladiya_key: newBaladiyaKey,
      })
      .eq("id", employeeId)
      .is("deleted_at", null)
      .select("saudi_id_key, saudi_id_expiry, baladiya_key, baladiya_expiry")
      .single();
    if (updateError) throw updateError;

    let cleanupPending = false;
    const oldKeysToDelete = [
      oldSaudiKey && oldSaudiKey !== newSaudiKey ? oldSaudiKey : null,
      oldBaladiyaKey && oldBaladiyaKey !== newBaladiyaKey ? oldBaladiyaKey : null,
    ].filter((key): key is string => Boolean(key));
    for (const oldKey of oldKeysToDelete) {
      try {
        await deleteObject(oldKey);
      } catch {
        cleanupPending = true;
      }
    }

    return NextResponse.json({
      card: updated,
      cleanupPending,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update employee cards";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
