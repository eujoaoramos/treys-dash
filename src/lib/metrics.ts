import { supabaseAdmin } from "@/lib/supabase/admin";
import type { DashboardSummary, MetricsBreakdown, AdCreative, Lead, CampaignRow, CampaignOption } from "@/types";
import { FUNNEL_SCHEDULED, FUNNEL_ATTENDED, FUNNEL_SALE } from "@/lib/leadSources";

export { objectiveLabel } from "@/lib/objectives";

/** Lista os objetivos de campanha distintos de um cliente, pra popular o filtro. */
export async function getCampaignObjectives(clientId: string): Promise<string[]> {
  const db = supabaseAdmin();
  const { data } = await db.from("campaigns").select("objective").eq("client_id", clientId);
  const set = new Set((data || []).map((d) => d.objective).filter(Boolean) as string[]);
  return Array.from(set).sort();
}

export async function getDashboardData(
  clientId: string,
  since: string,
  until: string,
  objective?: string,
  campaign?: string
) {
  const db = supabaseAdmin();

  // Com filtro de objetivo e/ou campanha, as métricas saem da tabela por
  // campanha; sem filtro, da tabela da conta inteira.
  let campaignIds: string[] | null = null;
  let metaCampaignIds: string[] = [];
  if (objective || campaign) {
    let q = db.from("campaigns").select("id, meta_campaign_id").eq("client_id", clientId);
    if (objective) q = q.eq("objective", objective);
    if (campaign) q = q.eq("id", campaign);
    const { data: campaigns } = await q;
    campaignIds = (campaigns || []).map((c) => c.id);
    metaCampaignIds = (campaigns || []).map((c) => c.meta_campaign_id);
  }
  const filtered = campaignIds !== null;

  const [dailyResult, { data: breakdown }, creativesResult, { data: leads }, { data: campaignList }] = await Promise.all([
    filtered
      ? db
          .from("metrics_daily_campaign")
          .select("*")
          .eq("client_id", clientId)
          .in("campaign_id", campaignIds!.length ? campaignIds! : ["__none__"])
          .gte("date", since)
          .lte("date", until)
      : db
          .from("metrics_daily")
          .select("*")
          .eq("client_id", clientId)
          .gte("date", since)
          .lte("date", until),
    // a quebra demográfica ainda é só no nível de conta (não filtra por objetivo)
    db
      .from("metrics_breakdown")
      .select("*")
      .eq("client_id", clientId)
      .gte("date", since)
      .lte("date", until),
    filtered
      ? db
          .from("ad_creatives")
          .select("*")
          .eq("client_id", clientId)
          .in("meta_campaign_id", metaCampaignIds.length ? metaCampaignIds : ["__none__"])
          .order("spend", { ascending: false })
          .limit(500)
      : db
          .from("ad_creatives")
          .select("*")
          .eq("client_id", clientId)
          .order("spend", { ascending: false })
          .limit(500),
    db.from("leads").select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
    db.from("campaigns").select("id, name, objective").eq("client_id", clientId).order("name"),
  ]);

  const daily = dailyResult.data;
  const creatives = creativesResult.data;

  const summary = summarize(daily || []);
  const videoTotals = (daily || []).reduce(
    (acc, row) => {
      acc.p25 += row.video_p25;
      acc.p50 += row.video_p50;
      acc.p75 += row.video_p75;
      acc.p95 += row.video_p95;
      return acc;
    },
    { p25: 0, p50: 0, p75: 0, p95: 0 }
  );

  const campaignRows = await getCampaignRows(clientId, since, until, objective, campaign);

  // série diária (soma das contas/campanhas por dia) pro gráfico de leads no tempo
  const byDay = new Map<string, { date: string; leads: number; spend: number }>();
  for (const row of daily || []) {
    const d = byDay.get(row.date) || { date: row.date, leads: 0, spend: 0 };
    d.leads += row.leads;
    d.spend += Number(row.spend);
    byDay.set(row.date, d);
  }
  const dailySeries = Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    summary,
    breakdown: (breakdown || []) as MetricsBreakdown[],
    creatives: (creatives || []) as AdCreative[],
    leads: (leads || []) as Lead[],
    campaigns: (campaignList || []) as CampaignOption[],
    objectiveCampaignIds: campaignIds,
    dailySeries,
    videoTotals,
    campaignRows,
  };
}

/** Linhas agregadas por campanha no período, pra visão em planilha. */
export async function getCampaignRows(
  clientId: string,
  since: string,
  until: string,
  objective?: string,
  campaign?: string
): Promise<CampaignRow[]> {
  const db = supabaseAdmin();

  let campaignsQuery = db.from("campaigns").select("id, name, objective").eq("client_id", clientId);
  if (objective) campaignsQuery = campaignsQuery.eq("objective", objective);
  if (campaign) campaignsQuery = campaignsQuery.eq("id", campaign);
  const { data: campaigns } = await campaignsQuery;
  if (!campaigns || campaigns.length === 0) return [];

  const ids = campaigns.map((c) => c.id);
  const { data: daily } = await db
    .from("metrics_daily_campaign")
    .select("*")
    .in("campaign_id", ids)
    .gte("date", since)
    .lte("date", until);

  const totalsByCampaign = new Map<
    string,
    { impressions: number; clicks: number; spend: number; leads: number }
  >();
  for (const row of daily || []) {
    const agg = totalsByCampaign.get(row.campaign_id) || {
      impressions: 0,
      clicks: 0,
      spend: 0,
      leads: 0,
    };
    agg.impressions += row.impressions;
    agg.clicks += row.clicks;
    agg.spend += Number(row.spend);
    agg.leads += row.leads;
    totalsByCampaign.set(row.campaign_id, agg);
  }

  return campaigns
    .map((c) => {
      const agg = totalsByCampaign.get(c.id) || { impressions: 0, clicks: 0, spend: 0, leads: 0 };
      return {
        id: c.id,
        name: c.name || "(sem nome)",
        objective: c.objective,
        impressions: agg.impressions,
        clicks: agg.clicks,
        spend: agg.spend,
        leads: agg.leads,
        ctr: agg.impressions > 0 ? (agg.clicks / agg.impressions) * 100 : 0,
        costPerLead: agg.leads > 0 ? agg.spend / agg.leads : 0,
      };
    })
    .sort((a, b) => b.spend - a.spend);
}

function summarize(daily: any[]): DashboardSummary {
  const totals = daily.reduce(
    (acc, row) => {
      acc.impressions += row.impressions;
      acc.clicks += row.clicks;
      acc.spend += Number(row.spend);
      acc.reach += Number(row.reach || 0);
      acc.leads += row.leads;
      return acc;
    },
    { impressions: 0, clicks: 0, spend: 0, leads: 0, reach: 0 }
  );

  return {
    impressions: totals.impressions,
    reach: totals.reach,
    clicks: totals.clicks,
    spend: totals.spend,
    leads: totals.leads,
    ctr: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0,
    cpc: totals.clicks > 0 ? totals.spend / totals.clicks : 0,
    costPerLead: totals.leads > 0 ? totals.spend / totals.leads : 0,
    scheduled: 0,
    attended: 0,
    sales: 0,
    revenue: 0,
  };
}

export type CrmLeadFilter = {
  since: string;
  until: string;
  campaignIds?: string[] | null;
  channel?: string;
};

/**
 * Leads do CRM que entram no painel: criados no período e, se houver filtro,
 * da campanha/objetivo e do canal escolhidos.
 */
export function filterCrmLeads(leads: Lead[], opts: CrmLeadFilter): Lead[] {
  return leads.filter((l) => {
    const day = l.created_at.slice(0, 10);
    if (day < opts.since || day > opts.until) return false;
    if (opts.campaignIds && !(l.campaign_id && opts.campaignIds.includes(l.campaign_id))) return false;
    if (opts.channel && l.channel !== opts.channel) return false;
    return true;
  });
}

/**
 * Combina os leads do CRM no resumo já calculado a partir da Meta: os degraus
 * Agendaram / Compareceram / Vendas vêm da etapa (stage) de cada lead no CRM.
 * Só contam leads criados dentro do período escolhido e, se houver filtro de
 * objetivo, só os ligados a campanhas desse objetivo.
 */
export function mergeLeadFunnel(
  summary: DashboardSummary,
  leads: Lead[],
  opts: CrmLeadFilter
): DashboardSummary {
  const inPeriod = filterCrmLeads(leads, opts);

  const scheduled = inPeriod.filter((l) => FUNNEL_SCHEDULED.includes(l.stage)).length;
  const attended = inPeriod.filter((l) => FUNNEL_ATTENDED.includes(l.stage)).length;
  const salesLeads = inPeriod.filter((l) => FUNNEL_SALE.includes(l.stage));
  const revenue = salesLeads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);

  return { ...summary, scheduled, attended, sales: salesLeads.length, revenue };
}
