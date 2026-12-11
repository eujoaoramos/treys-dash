export type Client = {
  id: string;
  slug: string;
  gestor_slug: string;
  name: string;
  niche: string | null;
  active: boolean;
  created_at: string;
};

export type AdAccount = {
  id: string;
  client_id: string;
  meta_account_id: string;
  label: string | null;
};

export type MetricsDaily = {
  date: string;
  impressions: number;
  clicks: number;
  spend: number;
  reach: number;
  leads: number;
  video_p25: number;
  video_p50: number;
  video_p75: number;
  video_p95: number;
};

export type MetricsBreakdown = {
  date: string;
  dimension: "age" | "gender" | "platform";
  dimension_value: string;
  impressions: number;
  leads: number;
};

export type AdCreative = {
  id: string;
  meta_ad_id: string;
  meta_campaign_id: string | null;
  campaign_objective: string | null;
  name: string | null;
  thumbnail_url: string | null;
  permalink_url: string | null;
  spend: number;
  cost_per_lead: number | null;
  // migration_ads_details (acumulado dos últimos 30 dias)
  status?: string | null;
  campaign_name?: string | null;
  adset_id?: string | null;
  adset_name?: string | null;
  impressions?: number;
  reach?: number;
  clicks?: number;
  leads?: number;
  video_plays?: number;
  video_p25?: number;
  video_p50?: number;
  video_p75?: number;
  video_p95?: number;
};

export type Campaign = {
  id: string;
  meta_campaign_id: string;
  name: string | null;
  objective: string | null;
  status: string | null;
};

/** Linha agregada por campanha, usada na visão em planilha. */
export type CampaignRow = {
  id: string;
  name: string;
  objective: string | null;
  impressions: number;
  clicks: number;
  spend: number;
  leads: number;
  ctr: number;
  costPerLead: number;
};

export type ClientUser = {
  id: string;
  client_id: string;
  user_id: string;
  email: string | null;
};

export type LeadStage =
  | "sem_atendimento"
  | "em_atendimento"
  | "lead_qualificado"
  | "visita_agendada"
  | "visita_concluida"
  | "proposta"
  | "venda_ganha"
  | "lead_desqualificado";

export type Lead = {
  id: string;
  client_id: string;
  imobilead_lead_id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  product: string | null;
  origin: string | null;
  channel: string | null;
  campaign_id: string | null;
  responsavel: string | null;
  stage: LeadStage;
  stage_changed_at?: string | null;
  status: "novo" | "agendado" | "compareceu" | "venda" | "perdido";
  value: number | null;
  created_at: string;
  // origem detalhada (migration_meta_connect / migration_ads_details)
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  utm_term?: string | null;
  fbclid?: string | null;
  gclid?: string | null;
  landing_url?: string | null;
  meta_campaign_id?: string | null;
  meta_adset_id?: string | null;
  meta_adset_name?: string | null;
  meta_ad_id?: string | null;
  meta_form_id?: string | null;
  form_answers?: { q: string; a: string }[] | null;
};

/** Métricas já somadas, prontas para os cards do dashboard. */
export type DashboardSummary = {
  impressions: number;
  /** soma do alcance diário (aproximação: a Meta não soma alcance entre dias) */
  reach: number;
  clicks: number;
  spend: number;
  leads: number;
  ctr: number;
  cpc: number;
  costPerLead: number;
  scheduled: number;
  attended: number;
  sales: number;
  revenue: number;
};

/** Campanha da Meta, pra escolher de onde veio um lead no CRM. */
export type CampaignOption = { id: string; name: string | null; objective: string | null };
