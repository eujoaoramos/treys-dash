import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseSignedRequest } from "@/lib/metaConnect";

/** A pessoa removeu o app nas configurações do Facebook: marca a conexão como revogada. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const data = parseSignedRequest((form?.get("signed_request") as string) || null);
  if (!data?.user_id) return new NextResponse("invalid", { status: 400 });
  const db = supabaseAdmin();
  const { data: conns } = await db.from("meta_connections").select("id").eq("fb_user_id", data.user_id);
  for (const c of conns || []) {
    await db.from("meta_pages").update({ subscribed: false, page_token_enc: null }).eq("connection_id", c.id);
    await db.from("meta_connections").update({ status: "revoked", updated_at: new Date().toISOString() }).eq("id", c.id);
  }
  return NextResponse.json({ ok: true });
}
