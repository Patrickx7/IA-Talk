import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

interface SaveSessionRequest {
  id: string;
  type: "talk" | "interview";
  mode?: string;
  level?: string;
  transcript: ChatMessage[];
  anonClientId?: string;
}

export async function POST(req: Request) {
  let body: SaveSessionRequest;
  try {
    body = (await req.json()) as SaveSessionRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    // Persistence is optional — succeed silently when Supabase isn't configured.
    return NextResponse.json({ ok: true, persisted: false });
  }

  const { error } = await supabase.from("sessions").upsert({
    id: body.id,
    type: body.type,
    mode: body.mode ?? null,
    level: body.level ?? null,
    transcript: body.transcript ?? [],
    anon_client_id: body.anonClientId ?? null,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, persisted: false, error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, persisted: true });
}
