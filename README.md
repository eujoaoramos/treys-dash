# Dashboard de performance — multi-tenant (Meta Ads + Imobilead)

Sistema próprio pra substituir Windsor.ai + Looker Studio: você (admin) cadastra
clientes, gera um link único pra cada um, e eles veem o dashboard de performance
deles em tempo quase real — sem senha, sem Looker Studio, sem pagar por conector.

## O que já funciona

- Sincronização automática da Meta Ads API (impressões, cliques, gasto, leads,
  vídeo, demográficos, criativos) pra um banco Postgres próprio.
- Painel admin: cadastrar cliente, vincular conta(s) de anúncio, gerar/revogar
  link de acesso.
- Dashboard do cliente em `/<slug>?token=<token>`, reproduzindo as métricas do
  seu PDF de exemplo (KPIs, anúncios, vídeo, demográficos por idade/gênero/plataforma).
- Estrutura pronta pra Imobilead (`src/lib/imobilead.ts`) — falta só ajustar os
  nomes de campo quando você me passar a documentação deles.

## O que falta antes de ir pra produção

1. Plugar a documentação real do Imobilead em `src/lib/imobilead.ts`.
2. Testar a sincronização da Meta com uma conta de anúncio real.
3. Decidir o domínio (ex: `painel.suaagencia.com.br`) e configurar na Vercel.
4. (Opcional) Ajustar a identidade visual pra ficar com a cara da sua agência.

## Passo a passo de deploy

### 1. Banco de dados (Supabase)

1. Crie um projeto em [supabase.com](https://supabase.com) (plano free cobre bem o início).
2. Vá em **SQL Editor** → **New query**, cole o conteúdo de `supabase/schema.sql` e rode.
3. Em **Project Settings → API**, copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (nunca exponha essa no browser)
4. Em **Authentication → Users**, crie seu próprio usuário (e-mail/senha) — é
   com ele que você vai logar em `/admin/login`.

### 2. Meta Ads API

1. Crie um app em [developers.facebook.com](https://developers.facebook.com) (tipo "Negócios").
2. No Business Manager, crie um **Usuário do Sistema** com acesso de analista
   (ou admin) às contas de anúncio dos seus clientes.
3. Gere um **token de acesso de longa duração** pra esse usuário do sistema,
   com a permissão `ads_read`. Esse token vai em `META_ACCESS_TOKEN`.
   - Tokens de usuário do sistema não expiram em 60 dias como os normais, mas
     vale anotar a data de geração pra não ser pego de surpresa.

### 3. Deploy na Vercel

1. Suba esse projeto num repositório no GitHub.
2. Importe o repositório em [vercel.com](https://vercel.com).
3. Em **Settings → Environment Variables**, adicione todas as variáveis de
   `.env.example` com os valores reais.
4. Defina `NEXT_PUBLIC_SITE_URL` como a URL final (ex: `https://painel.suaagencia.com.br`).
5. Deploy.

### 4. Cron de sincronização

O arquivo `vercel.json` já define os crons. **Atenção**: no plano Hobby (grátis)
da Vercel, cron só roda **1x por dia**. Pra rodar de hora em hora como está
configurado, você precisa do plano Pro (~US$20/mês) — ou usar um serviço grátis
externo como [cron-job.org](https://cron-job.org) pra chamar
`https://seudominio.com/api/cron/sync-meta` a cada hora, passando o header
`Authorization: Bearer <CRON_SECRET>`.

### 5. Primeiro cliente de teste

1. Logue em `/admin/login`.
2. Vá em **+ Novo cliente**, preencha o nome, slug (ex: `localmar`) e o ID da
   conta de anúncio da Meta (formato `act_1234567890`).
3. Espere o próximo ciclo do cron rodar (ou chame manualmente a URL do cron
   com o header de autorização, pra testar na hora).
4. Na página do cliente no admin, copie o link gerado e abra — é exatamente
   o que o cliente vai ver.

## Estrutura do projeto

```
src/
  app/
    [slug]/page.tsx          # dashboard público do cliente (token na URL)
    admin/                   # painel do gestor (protegido por login)
    api/cron/                # rotas de sincronização (Meta + Imobilead)
  components/dashboard/      # cards, gráficos, tabela de criativos
  lib/
    meta.ts                  # cliente da Meta Marketing API
    imobilead.ts             # cliente da API do Imobilead (ajustar campos)
    metrics.ts                # agregação de métricas pro dashboard
    clientAccess.ts           # validação do token de acesso do cliente
  supabase/schema.sql          # schema do banco
```
