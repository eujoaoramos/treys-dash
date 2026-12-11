/**
 * Cliente mínimo para a Meta Marketing API (Graph API).
 *
 * Pré-requisitos no Meta Business Manager:
 * 1. Criar um app em developers.facebook.com (tipo "Business").
 * 2. Gerar um token de usuário do sistema (System User) com a permissão
 *    `ads_read`, de longa duração (não expira em 60 dias como o token
 *    de usuário normal).
 * 3. Garantir que esse usuário do sistema tenha acesso de "Analista" ou
 *    superior em cada conta de anúncio dos clientes (Business Settings >
 *    Contas de anúncio > Adicionar pessoas).
 *
 * Esse arquivo não guarda nenhum token por cliente — um único token
 * (META_ACCESS_TOKEN) com acesso às contas de todos os clientes é o normal
 * numa agência que administra as contas pelo próprio Business Manager.
 */

import { AsyncLocalStorage } from "async_hooks";

const API_VERSION = process.env.META_API_VERSION || "v21.0";

/** Token do cliente (quando ele conectou a própria conta); senão usa o da agência. */
const tokenScope = new AsyncLocalStorage<string>();
export function withMetaToken<T>(token: string | null, fn: () => Promise<T>) {
  return token ? tokenScope.run(token, fn) : fn();
}
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

function getToken() {
  const token = tokenScope.getStore() || process.env.META_ACCESS_TOKEN;
  if (!token) throw new Error("META_ACCESS_TOKEN não configurado.");
  return token;
}

async function metaFetch(path: string, params: Record<string, string>) {
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set("access_token", getToken());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), { cache: "no-store" });
  const json = await res.json();

  if (!res.ok || json.error) {
    const msg = json?.error?.message || `Erro ${res.status} na Meta API`;
    throw new Error(`Meta API (${path}): ${msg}`);
  }
  return json;
}

export type MetaInsightsRow = {
  date_start: string;
  impressions?: string;
  clicks?: string;
  spend?: string;
  reach?: string;
  actions?: { action_type: string; value: string }[];
  video_p25_watched_actions?: { value: string }[];
  video_p50_watched_actions?: { value: string }[];
  video_p75_watched_actions?: { value: string }[];
  video_p95_watched_actions?: { value: string }[];
};

/**
 * Busca insights diários de uma conta de anúncio num intervalo de datas.
 * `act_...` é o formato esperado de accountId (ex: "act_1234567890").
 */
export async function fetchDailyInsights(
  accountId: string,
  since: string,
  until: string
): Promise<MetaInsightsRow[]> {
  const fields = [
    "impressions",
    "clicks",
    "spend",
    "reach",
    "actions",
    "video_p25_watched_actions",
    "video_p50_watched_actions",
    "video_p75_watched_actions",
    "video_p95_watched_actions",
  ].join(",");

  const json = await metaFetch(`/${accountId}/insights`, {
    fields,
    time_range: JSON.stringify({ since, until }),
    time_increment: "1",
    level: "account",
  });

  return json.data as MetaInsightsRow[];
}

/**
 * Extrai a contagem de "leads" de dentro do array `actions` de um insight:
 * cadastros (formulário instantâneo / pixel) + conversas iniciadas por
 * mensagem (WhatsApp, Messenger e Direct do Instagram — a Meta junta os três
 * na mesma métrica).
 */
export function extractLeadCount(row: { actions?: { action_type: string; value: string }[] }): number {
  const leadAction = row.actions?.find(
    (a) => a.action_type === "lead" || a.action_type === "onsite_conversion.lead_grouped"
  );
  const conversationAction = row.actions?.find(
    (a) => a.action_type === "onsite_conversion.messaging_conversation_started_7d"
  );
  const leads = leadAction ? parseInt(leadAction.value, 10) : 0;
  const conversations = conversationAction ? parseInt(conversationAction.value, 10) : 0;
  return leads + conversations;
}

export type MetaBreakdownRow = {
  date_start: string;
  impressions?: string;
  actions?: { action_type: string; value: string }[];
  age?: string;
  gender?: string;
  publisher_platform?: string;
};

/**
 * Busca insights com um breakdown específico: "age", "gender" ou
 * "publisher_platform". A Meta não deixa combinar age+gender+platform
 * numa única chamada com time_increment diário sem explodir o resultado,
 * então fazemos uma chamada por dimensão.
 */
export async function fetchBreakdown(
  accountId: string,
  since: string,
  until: string,
  breakdown: "age" | "gender" | "publisher_platform"
): Promise<MetaBreakdownRow[]> {
  const json = await metaFetch(`/${accountId}/insights`, {
    fields: "impressions,actions",
    time_range: JSON.stringify({ since, until }),
    time_increment: "1",
    breakdowns: breakdown,
    level: "account",
  });
  return json.data as MetaBreakdownRow[];
}

export type MetaAdCreative = {
  id: string;
  name: string;
  effective_status: string;
  campaign_id?: string;
  campaign?: { name?: string };
  adset?: { id?: string; name?: string };
  creative?: { thumbnail_url?: string; effective_object_story_id?: string };
  insights?: {
    data: {
      spend?: string;
      impressions?: string;
      reach?: string;
      clicks?: string;
      actions?: { action_type: string; value: string }[];
      video_play_actions?: { value: string }[];
      video_p25_watched_actions?: { value: string }[];
      video_p50_watched_actions?: { value: string }[];
      video_p75_watched_actions?: { value: string }[];
      video_p95_watched_actions?: { value: string }[];
    }[];
  };
};

/** Lista os anúncios de uma conta (todas as páginas), com as métricas acumuladas no período. */
export async function fetchAdsWithCreatives(
  accountId: string,
  since: string,
  until: string
): Promise<MetaAdCreative[]> {
  const insightFields = [
    "spend",
    "impressions",
    "reach",
    "clicks",
    "actions",
    "video_play_actions",
    "video_p25_watched_actions",
    "video_p50_watched_actions",
    "video_p75_watched_actions",
    "video_p95_watched_actions",
  ].join(",");
  const out: MetaAdCreative[] = [];
  let after: string | undefined;
  for (let page = 0; page < 10; page++) {
    const json = await metaFetch(`/${accountId}/ads`, {
      fields: `id,name,effective_status,campaign_id,campaign{name},adset{id,name},creative{thumbnail_url,effective_object_story_id},insights.time_range(${JSON.stringify(
        { since, until }
      )}){${insightFields}}`,
      limit: "100",
      ...(after ? { after } : {}),
    });
    out.push(...((json.data || []) as MetaAdCreative[]));
    after = json.paging?.cursors?.after;
    if (!json.paging?.next || !after) break;
  }
  return out;
}

/** Monta a URL pública do post/anúncio a partir do story id, quando existir. */
export function buildPermalink(storyId?: string) {
  if (!storyId) return null;
  return `https://www.facebook.com/${storyId}`;
}

export type MetaCampaign = {
  id: string;
  name: string;
  objective: string;
  status: string;
};

/** Lista as campanhas de uma conta (id, nome, objetivo, status) — usado pro filtro de objetivo. */
export async function fetchCampaigns(accountId: string): Promise<MetaCampaign[]> {
  const json = await metaFetch(`/${accountId}/campaigns`, {
    fields: "id,name,objective,status",
    limit: "200",
  });
  return json.data as MetaCampaign[];
}

export type MetaCampaignInsightsRow = MetaInsightsRow & {
  campaign_id: string;
  campaign_name?: string;
};

/** Insights diários no nível de campanha (pra popular a planilha e o filtro por objetivo). */
export async function fetchCampaignDailyInsights(
  accountId: string,
  since: string,
  until: string
): Promise<MetaCampaignInsightsRow[]> {
  const fields = [
    "campaign_id",
    "campaign_name",
    "impressions",
    "clicks",
    "spend",
    "reach",
    "actions",
    "video_p25_watched_actions",
    "video_p50_watched_actions",
    "video_p75_watched_actions",
    "video_p95_watched_actions",
  ].join(",");

  const json = await metaFetch(`/${accountId}/insights`, {
    fields,
    level: "campaign",
    time_range: JSON.stringify({ since, until }),
    time_increment: "1",
    limit: "500",
  });
  return json.data as MetaCampaignInsightsRow[];
}
