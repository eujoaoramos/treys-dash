-- Migração: cada cliente conecta a própria conta da Meta (Facebook Login),
-- escolhe páginas e contas de anúncio, e os leads dos formulários chegam
-- sozinhos no CRM. Também guarda a origem detalhada do lead (UTM / anúncio).
-- Rode no SQL Editor do Supabase. É idempotente e não apaga dados.

-- Conexão da Meta de um cliente (o token fica criptografado)
create table if not exists meta_connections (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  fb_user_id text,                         -- id do usuário (ou usuário do sistema) que autorizou
  fb_user_name text,
  business_id text,                        -- portfólio (BM) quando o login é "for Business"
  token_type text,                         -- USER | SYSTEM_USER
  token_enc text not null,                 -- token criptografado (AES-256-GCM)
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  assets jsonb not null default '{}',      -- contas de anúncio disponíveis (sem tokens)
  status text not null default 'connected',-- connected | revoked | error
  last_error text,
  connected_by text,                       -- usuário do Clerk que conectou
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id)
);

-- Páginas do Facebook do cliente; "subscribed" = recebendo leads de formulário
create table if not exists meta_pages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  connection_id uuid not null references meta_connections(id) on delete cascade,
  page_id text not null,
  name text,
  picture_url text,
  page_token_enc text,
  subscribed boolean not null default false,
  last_lead_at timestamptz,
  created_at timestamptz not null default now(),
  unique (client_id, page_id)
);
create index if not exists meta_pages_page_idx on meta_pages (page_id) where subscribed;

-- Contas de anúncio podem vir da conexão do próprio cliente (token dele)
alter table ad_accounts
  add column if not exists connection_id uuid references meta_connections(id) on delete set null;

-- Origem detalhada do lead: rastreio de campanha (site, Meta e, depois, WhatsApp)
alter table leads
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text,
  add column if not exists utm_term text,
  add column if not exists fbclid text,
  add column if not exists gclid text,
  add column if not exists landing_url text,
  add column if not exists meta_campaign_id text,
  add column if not exists meta_adset_id text,
  add column if not exists meta_ad_id text,
  add column if not exists meta_form_id text;

-- Configuração de cada página (como as "entradas de lead"):
-- responsável padrão, produto padrão, mapeamento das perguntas do formulário
-- e saúde da conexão.
alter table meta_pages
  add column if not exists responsavel text,
  add column if not exists product text,
  add column if not exists field_map jsonb not null default '{}',   -- {"pergunta": "name|phone|email|product|note|ignore"}
  add column if not exists seen_fields text[] not null default '{}',-- perguntas já recebidas
  add column if not exists leads_count integer not null default 0,
  add column if not exists last_error text,
  add column if not exists last_error_at timestamptz,
  add column if not exists checked_at timestamptz;

alter table meta_connections enable row level security;
alter table meta_pages enable row level security;

notify pgrst, 'reload schema';
