-- Migração: colunas do CRM de leads + origem estruturada (canal + campanha da Meta).
-- Rode isso no SQL Editor do Supabase (Project > SQL Editor > New query).
-- É seguro rodar mais de uma vez (idempotente) e não apaga nenhum dado.
-- (Inclui as colunas de migration_leads_crm.sql, sem a parte que apaga e
-- cria leads de exemplo.)

alter table leads
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists product text,
  add column if not exists origin text,
  add column if not exists responsavel text,
  add column if not exists stage text not null default 'sem_atendimento',
  add column if not exists channel text,       -- instagram | facebook | whatsapp | site | indicacao | outro
  add column if not exists campaign_id uuid references campaigns(id) on delete set null;

create index if not exists leads_campaign_id_idx on leads (campaign_id);

-- força o Supabase a reconhecer as colunas novas na hora
notify pgrst, 'reload schema';
