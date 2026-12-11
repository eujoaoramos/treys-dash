import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { FUNNEL_SALE, FUNNEL_SCHEDULED } from "@/lib/leadSources";
import type { Lead } from "@/types";
import type { Task } from "@/components/dashboard/AgendaView";
import type { Goals, GoalsActual, RankRow } from "@/components/dashboard/GoalsView";
import { metaConfigured, siteLeadEndpoint } from "@/lib/metaConnect";

export type MetaIntegration = {
  enabled: boolean;
  ready: boolean; // migração rodada
  connection: { name: string | null; business_id: string | null; status: string; expires_at: string | null; updated_at: string; ad_accounts: { id: string; account_id: string; name: string; status: number; currency: string }[] } | null;
  pages: {
    id: string;
    page_id: string;
    name: string | null;
    picture_url: string | null;
    subscribed: boolean;
    has_token: boolean;
    last_lead_at: string | null;
    responsavel: string | null;
    product: string | null;
    field_map: Record<string, string>;
    seen_fields: string[];
    leads_count: number;
    last_error: string | null;
    checked_at: string | null;
  }[];
  enabledAccounts: string[];
  siteEndpoint: string | null;
};

export type CapiState = {
  ready: boolean; // migration_capi rodada
  config: { pixel_id: string; has_token: boolean; test_event_code: string | null; enabled: boolean; stage_events: Record<string, string> } | null;
  health: {
    total: number;
    ok: number;
    errors: number;
    last_at: string | null;
    last_24h: number;
    byEvent: { event_name: string; ok: number; error: number }[];
    recentErrors: { event_name: string; error: string | null; sent_at: string }[];
  };
};

/**
 * Dados das ferramentas do portal (Agenda, Metas, preferências, contas).
 * Se a migração ainda não foi rodada, as consultas falham em silêncio e as
 * telas mostram estado vazio — o painel principal continua funcionando.
 */
export async function getWorkspaceData(clientId: string, leads: Lead[]) {
  const db = supabaseAdmin();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthKey = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const from = new Date(now.getTime() - 45 * 86_400_000).toISOString();
  const to = new Date(now.getTime() + 120 * 86_400_000).toISOString();

  const since30 = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const [tasksRes, goalsRes, prefsRes, metaMonthRes, accountsRes, lastSyncRes, connRes, pagesRes, capiRes, capiEvRes] = await Promise.all([
    db.from("tasks").select("id, title, kind, due_at, done, lead_id, notes").eq("client_id", clientId).gte("due_at", from).lte("due_at", to).order("due_at"),
    db.from("goals").select("leads, visits, sales, revenue").eq("client_id", clientId).eq("month", monthKey).maybeSingle(),
    db.from("dashboard_prefs").select("metrics").eq("client_id", clientId).maybeSingle(),
    db.from("metrics_daily").select("leads, spend").eq("client_id", clientId).gte("date", iso(monthStart)).lte("date", iso(monthEnd)),
    db.from("ad_accounts").select("id, meta_account_id, label, created_at").eq("client_id", clientId),
    db.from("metrics_daily").select("date").eq("client_id", clientId).order("date", { ascending: false }).limit(1).maybeSingle(),
    db.from("meta_connections").select("fb_user_name, business_id, status, token_expires_at, updated_at, assets").eq("client_id", clientId).maybeSingle(),
    db.from("meta_pages").select("*").eq("client_id", clientId).order("name"),
    db.from("capi_configs").select("pixel_id, token_enc, test_event_code, enabled, stage_events").eq("client_id", clientId).maybeSingle(),
    db.from("capi_events").select("event_name, status, error, sent_at").eq("client_id", clientId).gte("sent_at", since30).order("sent_at", { ascending: false }).limit(2000),
  ]);

  const evs = ((capiEvRes.data || []) as { event_name: string; status: string; error: string | null; sent_at: string }[]);
  const byEvent = new Map<string, { event_name: string; ok: number; error: number }>();
  evs.forEach((e) => {
    const r = byEvent.get(e.event_name) || { event_name: e.event_name, ok: 0, error: 0 };
    if (e.status === "ok") r.ok++;
    else r.error++;
    byEvent.set(e.event_name, r);
  });
  const cc = capiRes.data as any;
  const capi: CapiState = {
    ready: !capiRes.error,
    config: cc ? { pixel_id: cc.pixel_id, has_token: Boolean(cc.token_enc), test_event_code: cc.test_event_code, enabled: cc.enabled, stage_events: cc.stage_events || {} } : null,
    health: {
      total: evs.length,
      ok: evs.filter((e) => e.status === "ok").length,
      errors: evs.filter((e) => e.status !== "ok").length,
      last_at: evs[0]?.sent_at || null,
      last_24h: evs.filter((e) => new Date(e.sent_at).getTime() > now.getTime() - 86_400_000).length,
      byEvent: Array.from(byEvent.values()),
      recentErrors: evs.filter((e) => e.status !== "ok").slice(0, 3).map((e) => ({ event_name: e.event_name, error: e.error, sent_at: e.sent_at })),
    },
  };

  const conn = connRes.data as any;
  const meta: MetaIntegration = {
    enabled: metaConfigured(),
    ready: !connRes.error,
    connection: conn
      ? { name: conn.fb_user_name, business_id: conn.business_id, status: conn.status, expires_at: conn.token_expires_at, updated_at: conn.updated_at, ad_accounts: conn.assets?.ad_accounts || [] }
      : null,
    pages: ((pagesRes.data || []) as any[]).map((p) => ({
      id: p.id,
      page_id: p.page_id,
      name: p.name,
      picture_url: p.picture_url,
      subscribed: p.subscribed,
      has_token: Boolean(p.page_token_enc),
      last_lead_at: p.last_lead_at,
      responsavel: p.responsavel ?? null,
      product: p.product ?? null,
      field_map: p.field_map || {},
      seen_fields: p.seen_fields || [],
      leads_count: p.leads_count || 0,
      last_error: p.last_error ?? null,
      checked_at: p.checked_at ?? null,
    })),
    enabledAccounts: ((accountsRes.data || []) as any[]).map((a) => a.meta_account_id),
    siteEndpoint: siteLeadEndpoint(clientId),
  };

  // Resultado do mês: leads/investido da Meta + visitas/vendas/faturado do CRM
  const inMonth = (l: Lead) => new Date(l.created_at) >= monthStart;
  const monthLeads = leads.filter(inMonth);
  const sold = monthLeads.filter((l) => FUNNEL_SALE.includes(l.stage));
  const actual: GoalsActual = {
    leads: (metaMonthRes.data || []).reduce((s, r: any) => s + (r.leads || 0), 0),
    spend: (metaMonthRes.data || []).reduce((s, r: any) => s + Number(r.spend || 0), 0),
    visits: monthLeads.filter((l) => FUNNEL_SCHEDULED.includes(l.stage)).length,
    sales: sold.length,
    revenue: sold.reduce((s, l) => s + (Number(l.value) || 0), 0),
  };

  // Ranking por responsável (leads do mês)
  const rank = new Map<string, RankRow>();
  monthLeads.forEach((l) => {
    const name = l.responsavel?.trim();
    if (!name) return;
    const r = rank.get(name) || { name, leads: 0, sales: 0, revenue: 0 };
    r.leads += 1;
    if (FUNNEL_SALE.includes(l.stage)) {
      r.sales += 1;
      r.revenue += Number(l.value) || 0;
    }
    rank.set(name, r);
  });
  const ranking = Array.from(rank.values()).sort((a, b) => b.sales - a.sales || b.revenue - a.revenue || b.leads - a.leads);

  return {
    tasks: (tasksRes.data || []) as Task[],
    tasksReady: !tasksRes.error,
    month: monthKey,
    goals: (goalsRes.data as Goals | null) || null,
    actual,
    ranking,
    metrics: (prefsRes.data?.metrics as string[] | undefined) || null,
    adAccounts: (accountsRes.data || []) as { id: string; meta_account_id: string; label: string | null; created_at: string }[],
    lastSync: (lastSyncRes.data as any)?.date as string | undefined,
    meta,
    capi,
    pendingToday: (tasksRes.data || []).filter((t: any) => !t.done && new Date(t.due_at) <= new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59)).length,
  };
}

export type WorkspaceData = Awaited<ReturnType<typeof getWorkspaceData>>;
