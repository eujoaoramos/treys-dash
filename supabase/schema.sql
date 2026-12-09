-- Schema do sistema de dashboards multi-tenant
-- Rode isso no SQL Editor do Supabase (Project > SQL Editor > New query)

create extension if not exists "pgcrypto";

-- Clientes da agência (cada um vira um portal: /slug)
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,                 -- ex: "localmar"
  gestor_slug text not null default 'eujoaoramos', -- prefixo do link, ex: eujoaoramos/localmar
  name text not null,
  niche text,                                 -- ex: "imobiliário"
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Tokens de acesso do cliente (link direto, sem senha)
create table if not exists access_tokens (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  token text not null unique,                 -- string aleatória, vai na URL
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Contas de anúncio da Meta vinculadas a cada cliente
-- (um cliente pode ter mais de uma conta, ex: Instagram + Facebook separados)
create table if not exists ad_accounts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  meta_account_id text not null,              -- formato "act_1234567890"
  label text,                                  -- nome amigável opcional
  created_at timestamptz not null default now(),
  unique (client_id, meta_account_id)
);

-- Vínculo com o Imobilead — cada cliente tem seu próprio login/API key lá,
-- então a credencial fica guardada por cliente, não globalmente.
-- `credentials` é jsonb de propósito: assim que soubermos o esquema exato de
-- autenticação do Imobilead (api_key simples, usuário+senha, OAuth, etc.)
-- a gente usa as chaves certas dentro desse campo sem precisar migrar o banco.
create table if not exists imobilead_links (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  imobilead_account_id text,                  -- id da conta/empreendimento no Imobilead
  credentials jsonb not null default '{}',    -- ex: {"api_key": "..."} ou {"username": "...", "password": "..."}
  created_at timestamptz not null default now()
);

-- Métricas agregadas por dia (uma linha por cliente+conta+dia)
create table if not exists metrics_daily (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  ad_account_id uuid not null references ad_accounts(id) on delete cascade,
  date date not null,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  spend numeric(12,2) not null default 0,
  reach bigint not null default 0,
  leads bigint not null default 0,            -- vindo das actions da Meta (lead)
  video_p25 bigint not null default 0,
  video_p50 bigint not null default 0,
  video_p75 bigint not null default 0,
  video_p95 bigint not null default 0,
  created_at timestamptz not null default now(),
  unique (client_id, ad_account_id, date)
);

-- Quebra demográfica (idade/gênero/plataforma) por dia
create table if not exists metrics_breakdown (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  ad_account_id uuid not null references ad_accounts(id) on delete cascade,
  date date not null,
  dimension text not null,          -- 'age' | 'gender' | 'platform'
  dimension_value text not null,    -- ex: '25-34', 'female', 'instagram'
  impressions bigint not null default 0,
  leads bigint not null default 0,
  created_at timestamptz not null default now(),
  unique (client_id, ad_account_id, date, dimension, dimension_value)
);

-- Campanhas da Meta (pra permitir filtrar o dashboard por objetivo)
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  ad_account_id uuid not null references ad_accounts(id) on delete cascade,
  meta_campaign_id text not null,
  name text,
  objective text,          -- ex: OUTCOME_LEADS, OUTCOME_TRAFFIC, OUTCOME_AWARENESS
  status text,
  created_at timestamptz not null default now(),
  unique (ad_account_id, meta_campaign_id)
);

-- Métricas diárias por campanha (pra planilha e filtro por objetivo)
create table if not exists metrics_daily_campaign (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  date date not null,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  spend numeric(12,2) not null default 0,
  reach bigint not null default 0,
  leads bigint not null default 0,
  video_p25 bigint not null default 0,
  video_p50 bigint not null default 0,
  video_p75 bigint not null default 0,
  video_p95 bigint not null default 0,
  created_at timestamptz not null default now(),
  unique (campaign_id, date)
);

-- Criativos (anúncios individuais) com métricas acumuladas
create table if not exists ad_creatives (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  ad_account_id uuid not null references ad_accounts(id) on delete cascade,
  meta_ad_id text not null,
  meta_campaign_id text,          -- pra filtrar criativos por objetivo da campanha
  campaign_objective text,
  name text,
  thumbnail_url text,
  permalink_url text,
  spend numeric(12,2) not null default 0,
  cost_per_lead numeric(12,2),
  last_synced_at timestamptz,
  unique (client_id, meta_ad_id)
);

-- Liga um usuário do Supabase Auth a um cliente (login próprio do cliente,
-- separado do admin). Um usuário pode (futuramente) ter mais de um cliente.
create table if not exists client_users (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  user_id text not null unique, -- Clerk user id (ex: user_xxx), não é UUID
  email text,
  created_at timestamptz not null default now()
);

-- Leads individuais vindos do Imobilead (funil pós-clique)
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  imobilead_lead_id text not null,      -- sintético ("manual_xxx") pra leads criados à mão no CRM
  name text,
  phone text,                           -- usado no botão "Abrir no WhatsApp"
  email text,
  product text,                         -- produto/empreendimento vinculado ao lead
  origin text,                          -- detalhe livre da origem (ex: Formulário instantâneo)
  channel text,                         -- instagram | facebook | whatsapp | site | indicacao | outro
  campaign_id uuid references campaigns(id) on delete set null, -- campanha da Meta que trouxe o lead
  responsavel text,                     -- quem está atendendo
  stage text not null default 'sem_atendimento', -- etapa do funil do CRM (ver STAGES no app)
  status text not null default 'novo', -- novo | agendado | compareceu | venda | perdido (funil de métricas)
  value numeric(12,2),                  -- valor do negócio / da venda, se houver
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, imobilead_lead_id)
);

create index if not exists idx_metrics_daily_client_date on metrics_daily (client_id, date);
create index if not exists idx_breakdown_client_date on metrics_breakdown (client_id, date);
create index if not exists idx_leads_client on leads (client_id, status);
create index if not exists idx_campaign_metrics_client_date on metrics_daily_campaign (client_id, date);
create index if not exists idx_campaigns_client on campaigns (client_id, objective);

-- Row Level Security: o acesso do cliente passa pela aplicação (service role),
-- não por login Supabase direto, então deixamos RLS travado por padrão e
-- liberamos só pela service role key (usada no servidor, nunca no browser).
alter table clients enable row level security;
alter table access_tokens enable row level security;
alter table ad_accounts enable row level security;
alter table imobilead_links enable row level security;
alter table metrics_daily enable row level security;
alter table metrics_breakdown enable row level security;
alter table ad_creatives enable row level security;
alter table leads enable row level security;
alter table campaigns enable row level security;
alter table metrics_daily_campaign enable row level security;
alter table client_users enable row level security;
-- Nenhuma policy criada de propósito: por padrão nada passa pela anon key.
-- Todo acesso real acontece nas rotas server-side usando a service role key.

-- Sem isso, a service role não consegue ler/escrever nas tabelas novas
-- (lição aprendida: BYPASSRLS não dispensa GRANT de tabela).
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
