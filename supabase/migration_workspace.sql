-- Migração: ferramentas do portal (Kanban, notas, Agenda, Metas, painel personalizável).
-- Rode no SQL Editor do Supabase. Idempotente e não apaga dados.

-- Quando o lead mudou de etapa (pra mostrar "parado há X dias" no Kanban)
alter table leads add column if not exists stage_changed_at timestamptz not null default now();

-- Anotações do lead (linha do tempo no Kanban/Leads)
create table if not exists lead_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  body text not null,
  author text,
  created_at timestamptz not null default now()
);
create index if not exists lead_notes_lead_idx on lead_notes (lead_id, created_at desc);

-- Agenda: tarefas, ligações, visitas (opcionalmente ligadas a um lead)
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  title text not null,
  kind text not null default 'tarefa',   -- tarefa | ligacao | visita | whatsapp | reuniao
  due_at timestamptz not null,
  done boolean not null default false,
  done_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists tasks_client_due_idx on tasks (client_id, due_at);

-- Metas mensais
create table if not exists goals (
  client_id uuid not null references clients(id) on delete cascade,
  month date not null,                     -- sempre o dia 1 do mês
  leads integer,
  visits integer,
  sales integer,
  revenue numeric(14,2),
  updated_at timestamptz not null default now(),
  primary key (client_id, month)
);

-- Quais métricas aparecem no painel de cada cliente
create table if not exists dashboard_prefs (
  client_id uuid primary key references clients(id) on delete cascade,
  metrics text[] not null,
  updated_at timestamptz not null default now()
);

-- Só o servidor (chave service_role) lê e escreve essas tabelas.
alter table lead_notes enable row level security;
alter table tasks enable row level security;
alter table goals enable row level security;
alter table dashboard_prefs enable row level security;

notify pgrst, 'reload schema';
