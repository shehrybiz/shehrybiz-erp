import { NextResponse } from "next/server";
import {
  authorizeR2ObjectKey,
  loadR2Caller,
} from "@/lib/r2/authorize";
import { deleteObject } from "@/lib/r2/presign";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await loadR2Caller(supabase, user.id);
    if (!profile) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json()) as { objectKey?: string };
    if (!body.objectKey) {
      return NextResponse.json({ error: "objectKey required" }, { status: 400 });
    }

    const authz = await authorizeR2ObjectKey(
      supabase,
      profile,
      body.objectKey,
      "delete",
    );
    if (!authz.ok) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }

    const result = await deleteObject(body.objectKey);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
