import { NextRequest, NextResponse, after } from "next/server";
import { sendStageEvent } from "@/lib/capi";
import { nanoid } from "nanoid";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifySiteKey } from "@/lib/metaConnect";

/**
 * Entrada de leads do site / landing page. Aceita JSON ou formulário HTML
 * comum (POST). A chave `k` identifica o cliente e só serve para criar leads.
 *
 * Campos: name|nome, phone|telefone|whatsapp, email, message|mensagem,
 * product|empreendimento, utm_source, utm_medium, utm_campaign, utm_content,
 * utm_term, fbclid, gclid, page|landing_url, redirect (página de obrigado).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  if (!UUID.test(clientId) || !verifySiteKey(clientId, req.nextUrl.searchParams.get("k"))) {
    return NextResponse.json({ ok: false, error: "Chave inválida." }, { status: 401, headers: cors });
  }

  const type = req.headers.get("content-type") || "";
  let body: Record<string, string> = {};
  try {
    if (type.includes("application/json")) body = await req.json();
    else body = Object.fromEntries(Array.from((await req.formData()).entries()).map(([k, v]) => [k, String(v)]));
  } catch {
    return NextResponse.json({ ok: false, error: "Corpo inválido." }, { status: 400, headers: cors });
  }

  const s = (...keys: string[]) => {
    for (const k of keys) {
      const v = body[k];
      if (v != null && String(v).trim()) return String(v).trim().slice(0, 500);
    }
    return null;
  };

  // armadilha para robôs: campo escondido que pessoas não preenchem
  if (s("website", "_hp")) return NextResponse.json({ ok: true }, { headers: cors });

  const name = s("name", "nome", "full_name");
  const phone = s("phone", "telefone", "whatsapp", "celular");
  const email = s("email", "e-mail");
  if (!name && !phone && !email) return NextResponse.json({ ok: false, error: "Informe nome, telefone ou e-mail." }, { status: 422, headers: cors });

  const utm = {
    utm_source: s("utm_source"),
    utm_medium: s("utm_medium"),
    utm_campaign: s("utm_campaign"),
    utm_content: s("utm_content"),
    utm_term: s("utm_term"),
    fbclid: s("fbclid"),
    gclid: s("gclid"),
    landing_url: s("page", "landing_url", "url") || req.headers.get("referer"),
  };

  const db = supabaseAdmin();

  // liga à campanha da Meta quando o utm_campaign traz o id ou o nome dela
  let campaignId: string | null = null;
  if (utm.utm_campaign) {
    const byId = /^\d{6,}$/.test(utm.utm_campaign)
      ? await db.from("campaigns").select("id").eq("client_id", clientId).eq("meta_campaign_id", utm.utm_campaign).maybeSingle()
      : await db.from("campaigns").select("id").eq("client_id", clientId).ilike("name", utm.utm_campaign).limit(1).maybeSingle();
    campaignId = byId.data?.id || null;
  }

  const src = (utm.utm_source || "").toLowerCase();
  const channel = utm.fbclid || /facebook|fb|meta/.test(src) ? (/ig|instagram/.test(src) ? "instagram" : "facebook") : /ig|instagram/.test(src) ? "instagram" : "site";

  const { data: lead, error } = await db
    .from("leads")
    .insert({
      client_id: clientId,
      imobilead_lead_id: `site_${nanoid(12)}`,
      name,
      phone: phone ? phone.replace(/[^\d+]/g, "") : null,
      email,
      product: s("product", "empreendimento", "produto"),
      channel,
      origin: ["Site", utm.utm_campaign].filter(Boolean).join(" · "),
      campaign_id: campaignId,
      ...utm,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ ok: false, error: "Não foi possível salvar." }, { status: 500, headers: cors });

  after(() => sendStageEvent(lead.id, "sem_atendimento"));

  const message = s("message", "mensagem");
  if (message) await db.from("lead_notes").insert({ client_id: clientId, lead_id: lead.id, author: "Site", body: message });

  const redirect = s("redirect");
  if (!type.includes("application/json") && redirect && /^https?:\/\//.test(redirect)) return NextResponse.redirect(redirect, 303);
  return NextResponse.json({ ok: true, id: lead.id }, { headers: cors });
}
