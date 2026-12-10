-- Migração: solicitações de acesso (criar conta no portal TrueLead®).
-- Quem cria conta pelo /portal/login entra aqui como "pending" e só acessa o
-- painel depois que a agência aprova (o que liga o login a um cliente em
-- client_users).
-- Rode uma vez no SQL Editor do Supabase. É idempotente e não apaga dados.

create table if not exists access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,          -- id do usuário no Clerk
  email text not null,
  name text not null,                    -- nome do responsável
  phone text,
  person_type text not null check (person_type in ('pf', 'pj')),
  document text not null,                -- CPF (pf) ou CNPJ (pj), só dígitos
  company_name text not null,            -- razão social (pj) ou nome do negócio (pf)
  trade_name text,                       -- nome fantasia (pj)
  segment text,                          -- ramo / nicho
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  client_id uuid references clients(id) on delete set null, -- cliente ligado na aprovação
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists access_requests_status_idx on access_requests (status, created_at desc);

-- A tabela só é lida/escrita pelo servidor (chave service_role); sem acesso pelo navegador.
alter table access_requests enable row level security;

notify pgrst, 'reload schema';
