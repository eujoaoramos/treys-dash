-- Migração: transforma a tabela "leads" num CRM editável de verdade.
-- Rode isso uma vez no SQL Editor do Supabase (Project > SQL Editor > New query).
-- É seguro rodar mais de uma vez (idempotente).

alter table leads
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists product text,
  add column if not exists origin text,
  add column if not exists responsavel text,
  add column if not exists stage text not null default 'sem_atendimento';

-- Apaga os leads existentes (pedido explícito: "Delete todos os leads gerados
-- até agora"). A visualização anterior era 100% fictícia (MOCK_LEADS no
-- front-end), então isso só limpa eventuais linhas de teste no banco.
delete from leads;

-- 5 leads de exemplo em formato de card horizontal, já no CRM editável.
insert into leads
  (client_id, imobilead_lead_id, name, phone, email, product, origin, responsavel, stage, status, value)
values
  ('728a5694-b022-41fb-a7f5-a9df228dd15e', 'seed_1', 'Marina Alcântara', '5547998761122', 'marina.alcantara@gmail.com', 'Residencial Andri — Perequê', 'Instagram · Formulário Instantâneo', 'Fabiano Prestes', 'em_atendimento', 'novo', null),
  ('728a5694-b022-41fb-a7f5-a9df228dd15e', 'seed_2', 'Carlos Eduardo Nunes', '5548981234455', 'carlos.nunes@hotmail.com', 'Hyperion — EUA 2 MV', 'Facebook · Formulário Instantâneo', 'Lucio de Castro', 'lead_qualificado', 'novo', null),
  ('728a5694-b022-41fb-a7f5-a9df228dd15e', 'seed_3', 'Beatriz Souza Lima', '5547992223344', 'bia.souzalima@gmail.com', 'Lagom', 'Instagram · Site', 'Fabiano Prestes', 'visita_agendada', 'agendado', null),
  ('728a5694-b022-41fb-a7f5-a9df228dd15e', 'seed_4', 'João Pedro Vargas', '5547997650099', 'jp.vargas@gmail.com', 'Residencial Andri — Perequê', 'Facebook · Formulário Instantâneo', 'André', 'proposta', 'agendado', 850000),
  ('728a5694-b022-41fb-a7f5-a9df228dd15e', 'seed_5', 'Renata Camargo', '5548993457781', 'renata.camargo@gmail.com', 'Riverside BR', 'WhatsApp · Mensagem iniciada', 'Lucio de Castro', 'venda_ganha', 'venda', 1250000);
