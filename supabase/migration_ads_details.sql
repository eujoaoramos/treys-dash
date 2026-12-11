-- Migração: métricas completas por anúncio e detalhes de origem do lead.
-- Permite cruzar cada anúncio com o CRM (leads, vendas, faturamento por anúncio)
-- e mostrar no lead as respostas do formulário e o conjunto de anúncios.
-- Rode no SQL Editor do Supabase. É idempotente e não apaga dados.

alter table ad_creatives
  add column if not exists status text,                 -- ACTIVE, PAUSED, ... (effective_status)
  add column if not exists campaign_name text,
  add column if not exists adset_id text,
  add column if not exists adset_name text,
  add column if not exists impressions bigint not null default 0,
  add column if not exists reach bigint not null default 0,
  add column if not exists clicks bigint not null default 0,
  add column if not exists leads integer not null default 0,
  add column if not exists video_plays bigint not null default 0,
  add column if not exists video_p25 bigint not null default 0,
  add column if not exists video_p50 bigint not null default 0,
  add column if not exists video_p75 bigint not null default 0,
  add column if not exists video_p95 bigint not null default 0;

alter table leads
  add column if not exists meta_adset_name text,
  add column if not exists form_answers jsonb;   -- [{"q": "pergunta", "a": "resposta"}]

create index if not exists leads_meta_ad_idx on leads (client_id, meta_ad_id);

notify pgrst, 'reload schema';
