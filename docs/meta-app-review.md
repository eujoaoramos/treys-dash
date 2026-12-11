# Análise do app da Meta (Treys Dashboard → TrueLead®)

Roteiro para liberar a conexão com o Facebook para **qualquer cliente**, e não só para quem tem função no app.

- **App:** Treys Dashboard (ID `1419594333587353`)
- **Configuração de login:** TrueLead - Leads e Anuncios (ID `2417169122154416`). Usa token de usuário do sistema, sem expiração.
- **Domínio:** https://crm.truelead.com.br

## 0. Antes de enviar

1. **Política de privacidade** (`/privacidade`): preencher `[PRAZO]` e `[E-MAIL DO ENCARREGADO]`. A Meta recusa políticas com campos em branco.
2. **Verificação da empresa:** em business.facebook.com → Configurações → Central de segurança → Verificação da empresa, usando o CNPJ da TrueLead.
3. **Ícone do app:** 1024×1024, a marca TrueLead® (está em `docs/brand/`).
4. **Nome de exibição:** trocar "Treys Dashboard" por **TrueLead** em Configurações do app → Básico. É o nome que o cliente vê na tela de autorização.
5. **Usuário de teste para a Meta:** criar um acesso ao portal só para os avaliadores. Ele precisa ter uma página de teste com um formulário instantâneo.

## 1. Permissões e justificativas

Cole estes textos em **Análise do app → Permissões e recursos → Solicitar acesso avançado**. Eles também estão em inglês, porque a análise é feita em inglês.

| Permissão | Para que usamos |
|---|---|
| `leads_retrieval` | Ler os leads dos formulários instantâneos das páginas que o cliente conecta e criar o contato no CRM. |
| `pages_manage_metadata` | Inscrever a página do cliente no webhook `leadgen`, para o lead chegar em tempo real. |
| `pages_show_list` | Listar as páginas que o cliente escolheu ao conectar. |
| `pages_read_engagement` | Ler o nome, a foto e os formulários da página para exibir na tela de Integrações. |
| `pages_manage_ads` | É exigida pela Meta para ler os leads de formulários ligados a anúncios. |
| `ads_read` | Mostrar no painel o investimento, os resultados e o custo por lead das contas de anúncio que o cliente escolheu. |
| `business_management` | Ler os ativos (páginas e contas de anúncio) do portfólio que o cliente compartilhou pelo Login for Business. |

**Modelo de texto (EN) por permissão:**

> TrueLead is a CRM for small businesses. When a business connects its Facebook Page through Facebook Login for Business, we use **{permissão}** to {uso}. Data is only shown to the business that authorized it, tokens are encrypted at rest, and the business can disconnect at any time from the Integrations screen (which unsubscribes the Page and deletes the tokens).

Usos em inglês:
- `leads_retrieval`: *retrieve the leads submitted on the Page's Instant Forms and create them as contacts in the business's CRM.*
- `pages_manage_metadata`: *subscribe the Page to the `leadgen` webhook so new leads arrive in real time.*
- `pages_show_list`: *list the Pages the business selected during login.*
- `pages_read_engagement`: *read the Page name, picture and Instant Forms (questions) so the business can map each answer to a CRM field.*
- `pages_manage_ads`: *access leads from forms attached to ads, as required by the Lead Ads API.*
- `ads_read`: *show spend, results and cost per lead for the ad accounts the business selected, next to the CRM funnel.*
- `business_management`: *read the assets (Pages and ad accounts) shared by the business portfolio through Facebook Login for Business.*

## 2. Roteiro do vídeo (screencast, 2 a 3 minutos)

Grave em inglês ou com legendas em inglês, na tela do computador, sem cortes no meio do fluxo.

1. Abrir https://crm.truelead.com.br/portal/login e entrar com o usuário de teste.
2. Ir em **Integrações** → **Conectar com Facebook**.
3. Na tela da Meta, escolher o portfólio, a **página** e a **conta de anúncios** e autorizar.
4. Voltar ao TrueLead e mostrar a mensagem "Conta da Meta conectada", a página listada e o selo **Saudável**.
5. Ligar a página para receber leads. Abrir **Configurar** e mostrar os formulários e as perguntas lidos da Meta (`pages_read_engagement`) e o mapeamento das respostas.
6. Na **Ferramenta de teste de anúncios de lead**, criar um lead para essa página.
7. Voltar ao TrueLead → **Leads** e mostrar o lead que chegou, com campanha, anúncio e respostas do formulário (`leads_retrieval`).
8. Ligar a **conta de anúncios** e mostrar no **Painel** o investimento e o custo por lead (`ads_read`).
9. Clicar em **Desconectar** e mostrar que as páginas e as contas somem.

## 3. Depois da aprovação

- Em **Publicar**, colocar o app no modo **ao vivo**.
- Testar com um cliente que **não** tem função no app.
- Webhook: hoje aponta para `treys-dashboard-rosy.vercel.app/api/meta/webhook`. Pode ficar assim ou passar para `crm.truelead.com.br` (precisa colar o token de verificação de novo).
- Clerk: hoje é uma instância de **teste** (`pk_test`). Para produção, criar a instância de produção no Clerk ligada a `crm.truelead.com.br` (pede registros DNS) e trocar as chaves na Vercel.
