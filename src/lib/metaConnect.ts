import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Conexão da Meta por cliente (Facebook Login / Login for Business).
 *
 * Fluxo: o cliente clica em "Conectar com Facebook" → /api/meta/connect
 * → diálogo da Meta → /api/meta/callback troca o código por token (só no
 * servidor), guarda criptografado e lista páginas + contas de anúncio.
 * Quando uma página é ativada, ela é inscrita no webhook "leadgen" e cada
 * lead de formulário chega em /api/meta/webhook → CRM.
 *
 * Variáveis (Vercel → Settings → Environment Variables):
 *   META_APP_ID, META_APP_SECRET            app da Meta (tipo Business)
 *   META_LOGIN_CONFIG_ID                    configuração do Login for Business (opcional)
 *   META_WEBHOOK_VERIFY_TOKEN               texto qualquer, igual ao do painel da Meta
 *   META_TOKEN_KEY                          chave de criptografia (opcional; deriva do CLIENT_TOKEN_SECRET)
 */

export const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v26.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

/** Permissões pedidas quando não há config_id do Login for Business. */
export const META_SCOPES = [
  "ads_read",
  "business_management",
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_metadata",
  "pages_manage_ads",
  "leads_retrieval",
];

export function metaConfigured() {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://treys-dashboard-rosy.vercel.app").replace(/\/$/, "");
}

export const META_REDIRECT_PATH = "/api/meta/callback";

/* ---------------- criptografia dos tokens ---------------- */

function encKey() {
  const raw = process.env.META_TOKEN_KEY || process.env.CLIENT_TOKEN_SECRET || process.env.CRON_SECRET;
  if (!raw) throw new Error("Defina META_TOKEN_KEY para guardar tokens da Meta.");
  return createHash("sha256").update(`meta-token:${raw}`).digest();
}

export function encryptToken(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `v1.${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${data.toString("base64url")}`;
}

export function decryptToken(enc: string) {
  const [v, iv, tag, data] = enc.split(".");
  if (v !== "v1") throw new Error("Formato de token desconhecido.");
  const d = createDecipheriv("aes-256-gcm", encKey(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
}

/* ---------------- state do OAuth (assinado, curto) ---------------- */

function stateSecret() {
  return process.env.META_APP_SECRET || process.env.CLIENT_TOKEN_SECRET || "";
}

export type OAuthState = { c: string; r: string; n: string; e: number };

export function signState(s: Omit<OAuthState, "n" | "e">) {
  const body: OAuthState = { ...s, n: randomBytes(12).toString("base64url"), e: Date.now() + 10 * 60_000 };
  const b = Buffer.from(JSON.stringify(body)).toString("base64url");
  const sig = createHmac("sha256", stateSecret()).update(b).digest("base64url");
  return { state: `${b}.${sig}`, nonce: body.n };
}

export function readState(state: string | null): OAuthState | null {
  if (!state) return null;
  const [b, sig] = state.split(".");
  if (!b || !sig) return null;
  const expect = createHmac("sha256", stateSecret()).update(b).digest("base64url");
  if (expect.length !== sig.length || !timingSafeEqual(Buffer.from(expect), Buffer.from(sig))) return null;
  try {
    const s = JSON.parse(Buffer.from(b, "base64url").toString()) as OAuthState;
    return s.e > Date.now() ? s : null;
  } catch {
    return null;
  }
}

/** Só aceita voltar para um caminho do próprio site. */
export function safeReturn(r: string | null | undefined) {
  return r && r.startsWith("/") && !r.startsWith("//") ? r : "/portal";
}

/* ---------------- chamadas à Graph API ---------------- */

function proof(token: string) {
  return createHmac("sha256", process.env.META_APP_SECRET || "").update(token).digest("hex");
}

export async function graph<T = any>(path: string, token: string, params: Record<string, string> = {}, method: "GET" | "POST" | "DELETE" = "GET"): Promise<T> {
  const url = new URL(`${GRAPH}${path}`);
  const body = new URLSearchParams({ ...params, access_token: token, appsecret_proof: proof(token) });
  let res: Response;
  if (method === "GET") {
    body.forEach((v, k) => url.searchParams.set(k, v));
    res = await fetch(url, { cache: "no-store" });
  } else {
    res = await fetch(url, { method, body, cache: "no-store" });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json?.error?.message || `Erro ${res.status} na Meta`);
  return json as T;
}

/** Percorre a paginação da Graph API (limite de segurança). */
export async function graphAll<T = any>(path: string, token: string, params: Record<string, string> = {}, max = 20): Promise<T[]> {
  const out: T[] = [];
  let after: string | undefined;
  for (let i = 0; i < max; i++) {
    const page: any = await graph(path, token, { limit: "100", ...params, ...(after ? { after } : {}) });
    out.push(...(page.data || []));
    after = page.paging?.cursors?.after;
    if (!page.paging?.next || !after) break;
  }
  return out;
}

export async function exchangeCode(code: string, redirectUri: string) {
  const url = new URL(`${GRAPH}/oauth/access_token`);
  url.searchParams.set("client_id", process.env.META_APP_ID!);
  url.searchParams.set("client_secret", process.env.META_APP_SECRET!);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("code", code);
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json?.error?.message || "Não foi possível concluir o login da Meta.");
  return json as { access_token: string; expires_in?: number };
}

/** Token de usuário curto → longo (60 dias). Tokens de usuário do sistema já são longos. */
export async function longLived(token: string) {
  const url = new URL(`${GRAPH}/oauth/access_token`);
  url.searchParams.set("grant_type", "fb_exchange_token");
  url.searchParams.set("client_id", process.env.META_APP_ID!);
  url.searchParams.set("client_secret", process.env.META_APP_SECRET!);
  url.searchParams.set("fb_exchange_token", token);
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok || json.error) return { access_token: token, expires_in: undefined as number | undefined };
  return json as { access_token: string; expires_in?: number };
}

export async function debugToken(token: string) {
  const app = `${process.env.META_APP_ID}|${process.env.META_APP_SECRET}`;
  const url = new URL(`${GRAPH}/debug_token`);
  url.searchParams.set("input_token", token);
  url.searchParams.set("access_token", app);
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();
  const d = json?.data || {};
  if (!d.is_valid || String(d.app_id) !== String(process.env.META_APP_ID)) throw new Error("A Meta devolveu um token inválido para este app.");
  return d as { type: string; user_id: string; scopes: string[]; expires_at?: number; data_access_expires_at?: number };
}

/* ---------------- lead dos formulários da Meta → CRM ---------------- */

type FieldData = { name: string; values: string[] }[];

/** Destinos possíveis de uma pergunta do formulário (o "Mapear" do CRM). */
export const FIELD_TARGETS = [
  { id: "auto", label: "Automático" },
  { id: "name", label: "Nome" },
  { id: "phone", label: "Telefone" },
  { id: "email", label: "E-mail" },
  { id: "product", label: "Produto" },
  { id: "note", label: "Anotação" },
  { id: "ignore", label: "Ignorar" },
] as const;

const AUTO: Record<string, "name" | "first" | "last" | "phone" | "email"> = {
  full_name: "name",
  nome: "name",
  nome_completo: "name",
  first_name: "first",
  last_name: "last",
  phone_number: "phone",
  telefone: "phone",
  whatsapp: "phone",
  whatsapp_number: "phone",
  numero_de_whatsapp: "phone",
  celular: "phone",
  email: "email",
  "e-mail": "email",
};

export const LEAD_FIELDS = "created_time,field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,form_id,platform,is_organic";

export type PageRow = {
  id: string;
  client_id: string;
  page_token_enc: string | null;
  responsavel?: string | null;
  product?: string | null;
  field_map?: Record<string, string> | null;
  seen_fields?: string[] | null;
  leads_count?: number | null;
};

/** Grava um lead da Meta no CRM aplicando a configuração da página. Devolve "novo" ou "duplicado". */
export async function saveMetaLead(page: PageRow, leadgenId: string, lead: any) {
  const db = supabaseAdmin();
  const fields: FieldData = lead.field_data || [];
  const map = page.field_map || {};
  const out = { name: null as string | null, first: null as string | null, last: null as string | null, phone: null as string | null, email: null as string | null, product: null as string | null };
  const notes: string[] = [];

  for (const f of fields) {
    const value = (f.values || []).join(", ").trim();
    if (!value) continue;
    const key = f.name;
    const target = map[key] && map[key] !== "auto" ? map[key] : AUTO[key.toLowerCase()] || "note";
    if (target === "ignore") continue;
    if (target === "note") notes.push(`${key.replace(/_/g, " ")}: ${value}`);
    else if (target in out && !(out as any)[target]) (out as any)[target] = value;
  }
  const name = out.name || [out.first, out.last].filter(Boolean).join(" ") || null;

  let campaignRef: string | null = null;
  if (lead.campaign_id) {
    const { data: c } = await db.from("campaigns").select("id").eq("client_id", page.client_id).eq("meta_campaign_id", lead.campaign_id).maybeSingle();
    campaignRef = c?.id || null;
  }

  const ig = lead.platform === "ig";
  const row: Record<string, any> = {
    client_id: page.client_id,
    imobilead_lead_id: `meta_${leadgenId}`,
    name,
    phone: out.phone ? out.phone.replace(/[^\d+]/g, "") : null,
    email: out.email,
    product: out.product || page.product || null,
    responsavel: page.responsavel || null,
    channel: ig ? "instagram" : "facebook",
    origin: ["Formulário instantâneo", lead.campaign_name].filter(Boolean).join(" · "),
    campaign_id: campaignRef,
    utm_source: ig ? "instagram" : "facebook",
    utm_medium: lead.is_organic ? "organic" : "paid",
    utm_campaign: lead.campaign_name || null,
    utm_term: lead.adset_name || null,
    utm_content: lead.ad_name || null,
    meta_campaign_id: lead.campaign_id || null,
    meta_adset_id: lead.adset_id || null,
    meta_ad_id: lead.ad_id || null,
    meta_form_id: lead.form_id || null,
    created_at: lead.created_time ? new Date(lead.created_time).toISOString() : new Date().toISOString(),
    // migration_ads_details
    meta_adset_name: lead.adset_name || null,
    form_answers: fields.filter((f) => f.values?.length).map((f) => ({ q: f.name, a: f.values.join(", ") })),
  };
  const upsert = (r: Record<string, any>) =>
    db.from("leads").upsert(r, { onConflict: "client_id,imobilead_lead_id", ignoreDuplicates: true }).select("id").maybeSingle();
  let { data: saved, error } = await upsert(row);
  if (error && /meta_adset_name|form_answers/.test(error.message)) {
    const { meta_adset_name, form_answers, ...basic } = row;
    ({ data: saved, error } = await upsert(basic));
  }
  if (error) throw new Error(error.message);

  // API de Conversões: "Lead Inicial" para o lead novo
  if (saved?.id) await import("@/lib/capi").then((m) => m.sendStageEvent(saved!.id, "sem_atendimento")).catch(() => {});

  if (saved?.id && notes.length) {
    await db.from("lead_notes").insert({ client_id: page.client_id, lead_id: saved.id, author: "Formulário da Meta", body: notes.join("\n") });
  }

  // aprende as perguntas que chegam (para a tela de mapeamento) e marca a página como saudável
  const seen = Array.from(new Set([...(page.seen_fields || []), ...fields.map((f) => f.name)])).slice(0, 80);
  await db
    .from("meta_pages")
    .update({
      seen_fields: seen,
      last_error: null,
      ...(saved?.id ? { last_lead_at: new Date().toISOString(), leads_count: (page.leads_count || 0) + 1 } : {}),
    })
    .eq("id", page.id);
  page.seen_fields = seen;
  if (saved?.id) page.leads_count = (page.leads_count || 0) + 1;
  return saved?.id ? "novo" : "duplicado";
}

export const PAGE_COLS = "id, client_id, page_id, page_token_enc, responsavel, product, field_map, seen_fields, leads_count";

/** Webhook: busca o lead na Meta e grava no CRM de todos os clientes que recebem essa página. */
export async function ingestMetaLead(pageId: string, leadgenId: string) {
  const db = supabaseAdmin();
  const { data: pages } = await db.from("meta_pages").select(PAGE_COLS).eq("page_id", pageId).eq("subscribed", true);
  if (!pages?.length) return { skipped: "página não conectada" };

  const results: string[] = [];
  for (const p of pages as any[]) {
    if (!p.page_token_enc) continue;
    try {
      const lead = await graph<any>(`/${leadgenId}`, decryptToken(p.page_token_enc), { fields: LEAD_FIELDS });
      results.push(await saveMetaLead(p, leadgenId, lead));
    } catch (e: any) {
      await db.from("meta_pages").update({ last_error: String(e.message || e).slice(0, 300), last_error_at: new Date().toISOString() }).eq("id", p.id);
      throw e;
    }
  }
  return { results };
}

/* ---------------- leads do site ---------------- */

function siteKey(clientId: string) {
  const secret = process.env.CLIENT_TOKEN_SECRET || process.env.CRON_SECRET || "";
  if (!secret) return null;
  return createHmac("sha256", secret).update(`site-leads:${clientId}`).digest("base64url").slice(0, 24);
}

export function siteLeadEndpoint(clientId: string) {
  const k = siteKey(clientId);
  return k ? `${siteUrl()}/api/leads/${clientId}?k=${k}` : null;
}

export function verifySiteKey(clientId: string, given: string | null) {
  const k = siteKey(clientId);
  if (!k || !given || given.length !== k.length) return false;
  return timingSafeEqual(Buffer.from(k), Buffer.from(given));
}

/** Valida o signed_request que a Meta manda nos callbacks de remoção/exclusão. */
export function parseSignedRequest(sr: string | null) {
  if (!sr) return null;
  const [sig, payload] = sr.split(".");
  if (!sig || !payload) return null;
  const expect = createHmac("sha256", process.env.META_APP_SECRET || "").update(payload).digest("base64url");
  if (expect.length !== sig.length || !timingSafeEqual(Buffer.from(expect), Buffer.from(sig))) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as { user_id?: string; algorithm?: string };
  } catch {
    return null;
  }
}
