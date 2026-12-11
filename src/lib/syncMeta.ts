import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  fetchDailyInsights,
  fetchBreakdown,
  fetchAdsWithCreatives,
  fetchCampaigns,
  fetchCampaignDailyInsights,
  extractLeadCount,
  buildPermalink,
  withMetaToken,
} from "@/lib/meta";
import { decryptToken } from "@/lib/metaConnect";
import { format, subDays } from "date-fns";

/**
 * Sincroniza as últimas N dias de todas as contas de anúncio cadastradas
 * (ou só as de um client_id, se informado). Usado tanto pelo cron quanto
 * pelo botão "Sincronizar agora" do admin.
 *
 * Janela de 30 dias: cobre o período padrão do dashboard (28 dias) com
 * folga, inclusive pros filtros por campanha/objetivo.
 */
export async function syncAllMetaAccounts(clientId?: string) {
  const db = supabaseAdmin();
  const load = (cols: string) => {
    let q = db.from("ad_accounts").select(cols);
    if (clientId) q = q.eq("client_id", clientId);
    return q;
  };
  // com o token do cliente quando ele conectou a própria conta (migration_meta_connect)
  let { data: accounts, error } = await load("id, client_id, meta_account_id, meta_connections(token_enc, status)");
  if (error) ({ data: accounts, error } = await load("id, client_id, meta_account_id"));

  if (error) throw new Error(error.message);

  const since = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const until = format(new Date(), "yyyy-MM-dd");

  const results: Record<string, string> = {};

  for (const acc of (accounts || []) as any[]) {
    try {
      const conn = (acc as any).meta_connections;
      const token = conn?.token_enc && conn.status === "connected" ? decryptToken(conn.token_enc) : null;
      await withMetaToken(token, () => syncAccount(db, acc, since, until));
      results[acc.meta_account_id] = "ok";
    } catch (e: any) {
      results[acc.meta_account_id] = `erro: ${e.message}`;
    }
  }

  return { since, until, results };
}

async function syncAccount(
  db: ReturnType<typeof supabaseAdmin>,
  acc: { id: string; client_id: string; meta_account_id: string },
  since: string,
  until: string
) {
  // 1. Métricas diárias
  const insights = await fetchDailyInsights(acc.meta_account_id, since, until);
  const dailyRows = insights.map((row) => ({
    client_id: acc.client_id,
    ad_account_id: acc.id,
    date: row.date_start,
    impressions: parseInt(row.impressions || "0", 10),
    clicks: parseInt(row.clicks || "0", 10),
    spend: parseFloat(row.spend || "0"),
    reach: parseInt(row.reach || "0", 10),
    leads: extractLeadCount(row),
    video_p25: parseInt(row.video_p25_watched_actions?.[0]?.value || "0", 10),
    video_p50: parseInt(row.video_p50_watched_actions?.[0]?.value || "0", 10),
    video_p75: parseInt(row.video_p75_watched_actions?.[0]?.value || "0", 10),
    video_p95: parseInt(row.video_p95_watched_actions?.[0]?.value || "0", 10),
  }));
  if (dailyRows.length) {
    await db.from("metrics_daily").upsert(dailyRows, { onConflict: "client_id,ad_account_id,date" });
  }

  // 2. Breakdowns demográficos
  for (const dimension of ["age", "gender", "publisher_platform"] as const) {
    const rows = await fetchBreakdown(acc.meta_account_id, since, until, dimension);
    const mapped = rows.map((row) => ({
      client_id: acc.client_id,
      ad_account_id: acc.id,
      date: row.date_start,
      dimension: dimension === "publisher_platform" ? "platform" : dimension,
      dimension_value: (row as any)[dimension] || "desconhecido",
      impressions: parseInt(row.impressions || "0", 10),
      leads: extractLeadCount(row as any),
    }));
    if (mapped.length) {
      await db
        .from("metrics_breakdown")
        .upsert(mapped, { onConflict: "client_id,ad_account_id,date,dimension,dimension_value" });
    }
  }

  // 3. Campanhas (id, nome, objetivo, status) — base pro filtro de objetivo
  const metaCampaigns = await fetchCampaigns(acc.meta_account_id);
  const objectiveByMetaId = new Map<string, string>();
  const internalIdByMetaId = new Map<string, string>();

  for (const c of metaCampaigns) {
    objectiveByMetaId.set(c.id, c.objective);
    const { data: row } = await db
      .from("campaigns")
      .upsert(
        {
          client_id: acc.client_id,
          ad_account_id: acc.id,
          meta_campaign_id: c.id,
          name: c.name,
          objective: c.objective,
          status: c.status,
        },
        { onConflict: "ad_account_id,meta_campaign_id" }
      )
      .select("id")
      .single();
    if (row) internalIdByMetaId.set(c.id, row.id);
  }

  // 4. Métricas diárias por campanha (planilha + filtro por objetivo)
  const campaignInsights = await fetchCampaignDailyInsights(acc.meta_account_id, since, until);
  const campaignRows = campaignInsights
    .filter((row) => internalIdByMetaId.has(row.campaign_id))
    .map((row) => ({
      client_id: acc.client_id,
      campaign_id: internalIdByMetaId.get(row.campaign_id)!,
      date: row.date_start,
      impressions: parseInt(row.impressions || "0", 10),
      clicks: parseInt(row.clicks || "0", 10),
      spend: parseFloat(row.spend || "0"),
      reach: parseInt(row.reach || "0", 10),
      leads: extractLeadCount(row),
      video_p25: parseInt(row.video_p25_watched_actions?.[0]?.value || "0", 10),
      video_p50: parseInt(row.video_p50_watched_actions?.[0]?.value || "0", 10),
      video_p75: parseInt(row.video_p75_watched_actions?.[0]?.value || "0", 10),
      video_p95: parseInt(row.video_p95_watched_actions?.[0]?.value || "0", 10),
    }));
  if (campaignRows.length) {
    await db
      .from("metrics_daily_campaign")
      .upsert(campaignRows, { onConflict: "campaign_id,date" });
  }

  // 5. Criativos (anúncios individuais), já marcados com o objetivo da campanha
  const ads = await fetchAdsWithCreatives(acc.meta_account_id, since, until);
  const sum = (arr?: { value: string }[]) => (arr || []).reduce((t, x) => t + (parseInt(x.value, 10) || 0), 0);
  const creativeRows = ads.map((ad) => {
    const ins = ad.insights?.data?.[0] || {};
    const spend = parseFloat(ins.spend || "0");
    const leads = extractLeadCount(ins as any);
    return {
      client_id: acc.client_id,
      ad_account_id: acc.id,
      meta_ad_id: ad.id,
      meta_campaign_id: ad.campaign_id || null,
      campaign_objective: ad.campaign_id ? objectiveByMetaId.get(ad.campaign_id) || null : null,
      name: ad.name,
      thumbnail_url: ad.creative?.thumbnail_url || null,
      permalink_url: buildPermalink(ad.creative?.effective_object_story_id),
      spend,
      cost_per_lead: leads > 0 ? spend / leads : null,
      last_synced_at: new Date().toISOString(),
      // migration_ads_details
      status: ad.effective_status || null,
      campaign_name: ad.campaign?.name || null,
      adset_id: ad.adset?.id || null,
      adset_name: ad.adset?.name || null,
      impressions: parseInt(ins.impressions || "0", 10),
      reach: parseInt(ins.reach || "0", 10),
      clicks: parseInt(ins.clicks || "0", 10),
      leads,
      video_plays: sum(ins.video_play_actions),
      video_p25: sum(ins.video_p25_watched_actions),
      video_p50: sum(ins.video_p50_watched_actions),
      video_p75: sum(ins.video_p75_watched_actions),
      video_p95: sum(ins.video_p95_watched_actions),
    };
  });

  if (creativeRows.length > 0) {
    const up = await db.from("ad_creatives").upsert(creativeRows, { onConflict: "client_id,meta_ad_id" });
    if (up.error) {
      // sem a migration_ads_details: grava só as colunas antigas
      const basic = creativeRows.map(({ client_id, ad_account_id, meta_ad_id, meta_campaign_id, campaign_objective, name, thumbnail_url, permalink_url, spend, cost_per_lead, last_synced_at }) => ({
        client_id, ad_account_id, meta_ad_id, meta_campaign_id, campaign_objective, name, thumbnail_url, permalink_url, spend, cost_per_lead, last_synced_at,
      }));
      await db.from("ad_creatives").upsert(basic, { onConflict: "client_id,meta_ad_id" });
    }
  }
}
