-- Migração: onboarding em etapas (sem CPF/CNPJ obrigatório).
-- Rode no SQL Editor do Supabase. Idempotente e não apaga dados.

alter table access_requests alter column document drop not null;
alter table access_requests alter column person_type drop not null;

alter table access_requests
  add column if not exists role text,                 -- cargo de quem pediu
  add column if not exists company_size text,         -- "1", "2-5", "6-20"…
  add column if not exists goals text[],              -- o que quer resolver com o TrueLead
  add column if not exists current_crm text,          -- nenhum / planilha / outro CRM
  add column if not exists auth_method text,          -- google / email
  add column if not exists accepted_terms_at timestamptz, -- aceite dos Termos e da Política (LGPD)
  add column if not exists marketing_opt_in boolean not null default false;

notify pgrst, 'reload schema';
