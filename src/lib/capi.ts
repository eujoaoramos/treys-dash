import "server-only";
import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { GRAPH_VERSION, decryptToken } from "@/lib/metaConnect";

/**
 * API de Conversões da Meta, no formato "Leads de conversão" (integração com CRM):
 * cada etapa do funil do TrueLead vira um evento no Pixel / conjunto de dados do
 * cliente. A Meta usa isso para otimizar os anúncios para quem avança no funil
 * (qualifica, agenda, compra), e não só para quem preenche o formulário.
 *
 * Correspondência: lead_id da Meta (leads de formulário), e-mail e telefone
 * (SHA-256), fbclid do site (fbc) e o id do lead no CRM (external_id).
 */

import { DEFAULT_STAGE_EVENTS } from "@/lib/capiDefaults";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

function phoneE164(raw: string | null) {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.length === 10 || d.length === 11) d = "55" + d; // número do Brasil sem DDI
  return d;
}

type LeadRow = {
  id: string;
  client_id: string;
  imobilead_lead_id: string | null;
  email: string | null;
  phone: string | null;
  name: string | null;
  value: number | null;
  fbclid?: string | null;
  created_at: string;
};

async function loadConfig(clientId: string) {
  const { data } = await supabaseAdmin().from("capi_configs").select("*").eq("client_id", clientId).maybeSingle();
  if (!data || !data.enabled || !data.pixel_id || !data.token_enc) return null;
  return data as { pixel_id: string; token_enc: string; test_event_code: string | null; stage_events: Record<string, string> };
}

function buildEvent(lead: LeadRow, eventName: string, stage: string | null) {
  const metaLeadId = lead.imobilead_lead_id?.startsWith("meta_") ? lead.imobilead_lead_id.slice(5) : null;
  const ph = phoneE164(lead.phone);
  const user_data: Record<string, unknown> = { external_id: [sha(lead.id)] };
  if (metaLeadId && /^\d+$/.test(metaLeadId)) user_data.lead_id = Number(metaLeadId);
  if (lead.email) user_data.em = [sha(lead.email.trim().toLowerCase())];
  if (ph) user_data.ph = [sha(ph)];
  if (lead.name) {
    const [fn, ...rest] = lead.name.trim().toLowerCase().split(/\s+/);
    if (fn) user_data.fn = [sha(fn)];
    if (rest.length) user_data.ln = [sha(rest[rest.length - 1])];
  }
  if (lead.fbclid) user_data.fbc = `fb.1.${new Date(lead.created_at).getTime()}.${lead.fbclid}`;

  const custom_data: Record<string, unknown> = { event_source: "crm", lead_event_source: "TrueLead" };
  if (stage === "venda_ganha" && lead.value) {
    custom_data.value = Number(lead.value);
    custom_data.currency = "BRL";
  }
  return {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    action_source: "system_generated",
    event_id: `${lead.id}:${eventName}`,
    user_data,
    custom_data,
  };
}

async function post(pixelId: string, token: string, events: unknown[], testCode?: string | null) {
  const body = new URLSearchParams({ data: JSON.stringify(events), access_token: token });
  if (testCode) body.set("test_event_code", testCode);
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events`, { method: "POST", body, cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json?.error?.error_user_msg || json?.error?.message || `Erro ${res.status} na Meta`);
  return json as { events_received?: number; fbtrace_id?: string };
}

/**
 * Envia o evento da etapa atual do lead, se a etapa tiver evento ligado.
 * Nunca lança erro: falhas ficam registradas em capi_events.
 */
export async function sendStageEvent(leadId: string, stage: string) {
  const db = supabaseAdmin();
  try {
    const { data: lead } = await db.from("leads").select("id, client_id, imobilead_lead_id, email, phone, name, value, fbclid, created_at").eq("id", leadId).maybeSingle();
    if (!lead) return;
    const cfg = await loadConfig(lead.client_id);
    if (!cfg) return;
    const eventName = (cfg.stage_events && Object.keys(cfg.stage_events).length ? cfg.stage_events : DEFAULT_STAGE_EVENTS)[stage];
    if (!eventName) return;
    const event = buildEvent(lead as LeadRow, eventName, stage);
    // já enviado com sucesso? a Meta também deduplica pelo event_id
    const { data: dup } = await db.from("capi_events").select("id").eq("client_id", lead.client_id).eq("event_id", event.event_id).eq("status", "ok").maybeSingle();
    if (dup) return;
    try {
      await post(cfg.pixel_id, decryptToken(cfg.token_enc), [event], cfg.test_event_code);
      await db.from("capi_events").insert({ client_id: lead.client_id, lead_id: lead.id, event_id: event.event_id, event_name: eventName, stage, value: (event.custom_data as any).value ?? null, status: "ok" });
    } catch (e: any) {
      await db.from("capi_events").insert({ client_id: lead.client_id, lead_id: lead.id, event_id: event.event_id, event_name: eventName, stage, status: "error", error: String(e.message).slice(0, 300) });
    }
  } catch (e: any) {
    console.error("[capi]", e?.message);
  }
}

/** Evento de teste (aparece em "Eventos de teste" do Gerenciador de Eventos). */
export async function sendTestEvent(clientId: string) {
  const { data } = await supabaseAdmin().from("capi_configs").select("*").eq("client_id", clientId).maybeSingle();
  if (!data?.pixel_id || !data.token_enc) throw new Error("Salve o ID do Pixel e o token antes de testar.");
  const lead: LeadRow = { id: `teste-${Date.now()}`, client_id: clientId, imobilead_lead_id: null, email: "teste@truelead.com.br", phone: "5551999990000", name: "Teste TrueLead", value: null, created_at: new Date().toISOString() };
  const r = await post(data.pixel_id, decryptToken(data.token_enc), [buildEvent(lead, "Lead Inicial", "sem_atendimento")], data.test_event_code);
  return r.events_received || 0;
}
