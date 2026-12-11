-- Migração: API de Conversões da Meta (devolve as etapas do CRM para a Meta).
-- Cada cliente informa o Pixel / conjunto de dados e o token da API de
-- Conversões; quando um lead muda de etapa, o evento vai para a Meta.
-- Rode no SQL Editor do Supabase. É idempotente e não apaga dados.

create table if not exists capi_configs (
  client_id uuid primary key references clients(id) on delete cascade,
  pixel_id text not null,                 -- id do Pixel / conjunto de dados (Gerenciador de Eventos)
  token_enc text,                         -- token da API de Conversões, criptografado
  test_event_code text,                   -- opcional: aparece em "Eventos de teste" no Gerenciador
  enabled boolean not null default true,
  stage_events jsonb not null default '{}',  -- {"lead_qualificado": "Lead Qualificado", ...}
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Registro de cada evento enviado (para a "saúde do pixel" e para não repetir)
create table if not exists capi_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  event_id text not null,                 -- lead + evento: a Meta deduplica por ele
  event_name text not null,
  stage text,
  value numeric(12,2),
  status text not null,                   -- ok | error
  error text,
  sent_at timestamptz not null default now()
);
create unique index if not exists capi_events_ok_uniq on capi_events (client_id, event_id) where status = 'ok';
create index if not exists capi_events_client_idx on capi_events (client_id, sent_at desc);

alter table capi_configs enable row level security;
alter table capi_events enable row level security;

notify pgrst, 'reload schema';
