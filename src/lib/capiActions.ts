"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { assertClientAccess, type ClientCtx } from "@/lib/clientGuard";
import { encryptToken } from "@/lib/metaConnect";
import { sendTestEvent } from "@/lib/capi";
import { STAGES } from "@/lib/leadsMock";

const STAGE_IDS = new Set<string>(STAGES.map((s) => s.id));

/** Salva Pixel, token (só se veio um novo), código de teste e o evento de cada etapa. */
export async function saveCapiConfig(
  ctx: ClientCtx,
  input: { pixel_id: string; token?: string; test_event_code?: string; enabled: boolean; stage_events: Record<string, string> },
) {
  await assertClientAccess(ctx);
  const pixel = input.pixel_id.replace(/\D/g, "");
  if (pixel.length < 8) throw new Error("Informe o ID do Pixel (só números).");
  const events: Record<string, string> = {};
  for (const [stage, name] of Object.entries(input.stage_events || {})) {
    const n = String(name || "").trim().slice(0, 50);
    if (STAGE_IDS.has(stage) && n) events[stage] = n;
  }
  const db = supabaseAdmin();
  const { data: current } = await db.from("capi_configs").select("token_enc").eq("client_id", ctx.clientId).maybeSingle();
  const token = input.token?.trim();
  if (!token && !current?.token_enc) throw new Error("Cole o token da API de Conversões.");
  const { error } = await db.from("capi_configs").upsert(
    {
      client_id: ctx.clientId,
      pixel_id: pixel,
      ...(token ? { token_enc: encryptToken(token) } : {}),
      test_event_code: input.test_event_code?.trim() || null,
      enabled: input.enabled,
      stage_events: events,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "client_id" },
  );
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/** Manda um evento de teste para conferir Pixel e token. */
export async function testCapi(ctx: ClientCtx) {
  await assertClientAccess(ctx);
  try {
    const n = await sendTestEvent(ctx.clientId);
    return { ok: true as const, received: n };
  } catch (e: any) {
    return { ok: false as const, error: String(e.message || e) };
  }
}

export async function removeCapi(ctx: ClientCtx) {
  await assertClientAccess(ctx);
  await supabaseAdmin().from("capi_configs").delete().eq("client_id", ctx.clientId);
  revalidatePath("/", "layout");
}
