# Integração com o WhatsApp: estrutura proposta

**Objetivo:** todo lead que chega pelo WhatsApp entra no CRM sozinho e com a **origem certa**: anúncio, campanha, link do site ou bio. Depois, a conversa fica dentro do TrueLead® (seção Conversas).

**Situação hoje:** a Meta só informa **quantas** conversas os anúncios iniciaram (`messaging_conversation_started`), sem dizer **quem**. Por isso esses leads entram à mão e sem rastreio.

---

## 1. De onde vem um lead de WhatsApp (e como rastrear cada caso)

| Origem | Como identificamos | Precisa de aprovação da Meta? |
|---|---|---|
| **Anúncio de clique para WhatsApp (CTWA)** | A 1ª mensagem chega pelo webhook com o objeto `referral`: `source_id` (id do anúncio), `source_url`, `headline` e `ctwa_clid`. Com o id do anúncio buscamos conjunto e campanha, como fazemos com os formulários. | Sim (Cloud API) |
| **Site, landing page, bio, QR code** | **Link rastreável** do TrueLead (`crm.truelead.com.br/w/abc123`): registra o clique (UTM, fbclid, gclid, página) e abre o WhatsApp com a mensagem pronta e um código curto (`#TL4F2`). A 1ª mensagem traz o código, e o código traz a origem. | Não para registrar o clique. Para ler a mensagem automaticamente, sim (Cloud API). |
| **Contato direto (sem origem)** | Entra como "WhatsApp · direto". | Sim (Cloud API) |

**Conclusão:** o rastreio completo depende de o número do cliente estar ligado à **WhatsApp Cloud API** pelo nosso app. O link rastreável dá para lançar antes, porque o registro do clique já informa a origem mesmo sem ler a conversa.

## 2. Conexão do número: Embedded Signup + coexistência

- **Embedded Signup v4:** o cliente clica em "Conectar WhatsApp" em Integrações, faz login na Meta, escolhe ou cria a conta do WhatsApp Business (WABA) e o número. Volta para nós um código (válido por **30 segundos**) que trocamos por token, junto com `waba_id` e `phone_number_id`. É o mesmo padrão da conexão do Facebook (veja `docs/meta-app-review.md` e `~/projects/truelead/docs/research/meta-integration-current-state.md`).
- **Coexistência (recomendado para pequenos negócios):** o cliente **continua usando o app WhatsApp Business no celular** e o mesmo número passa a mandar os eventos para a Cloud API. O corretor ou atendente não muda a rotina, e nós recebemos as mensagens, inclusive o `referral` dos anúncios. O evento de conclusão é `FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING`. *Confirmar no momento da implementação quais webhooks a coexistência entrega (mensagens recebidas, `smb_message_echoes` para as enviadas pelo celular e `history`).*
- **Número novo só na API:** alternativa para quem quer atendimento 100% pelo TrueLead.

**Pré-requisitos na Meta:**
- tornar a TrueLead **Tech Provider**;
- adicionar o produto **WhatsApp** ao app;
- pedir as permissões `whatsapp_business_management` e `whatsapp_business_messaging` (acesso avançado);
- criar uma **configuração de login própria** para o WhatsApp, separada da de leads, porque o login da Meta concede tudo ou nada;
- assinar os webhooks `messages` e `account_update`.

## 3. Banco de dados (proposta)

```sql
whatsapp_accounts   -- um por número conectado
  id, client_id, waba_id, phone_number_id, display_phone, verified_name,
  token_enc, coexistence bool, status, connected_at

wa_contacts         -- uma pessoa no WhatsApp ↔ um lead
  id, client_id, wa_id (telefone), lead_id → leads, profile_name,
  first_message_at, last_message_at,
  referral jsonb,        -- objeto referral do anúncio (source_id, ctwa_clid…)
  tracking_code text     -- código do link rastreável, se veio por ele

wa_messages         -- histórico (fase 3, inbox)
  id, client_id, contact_id, wamid unique, direction in|out, type, body,
  status, sent_at

tracking_links      -- links rastreáveis criados pelo cliente
  id, client_id, slug unique, phone, message, utm_source, utm_medium,
  utm_campaign, utm_content, created_at

link_clicks         -- cada clique no link
  id, link_id, code unique (#TL4F2), fbclid, gclid, referrer, landing_url,
  user_agent, created_at, matched_contact_id
```

Na tabela `leads` usamos as colunas que já existem: `channel = 'whatsapp'`, `utm_*`, `meta_ad_id`, `meta_campaign_id`, `meta_adset_name` e `origin`.

## 4. Fluxo de um lead novo

1. Chega o webhook `messages` de um `wa_id` que ainda não está em `wa_contacts`.
2. Verificamos a assinatura (`X-Hub-Signature-256`), gravamos o evento e respondemos 200 na hora; o processamento roda depois (`after()`), igual ao webhook de formulários.
3. **Se tem `referral`:** buscamos o anúncio pelo `source_id` e preenchemos o lead com campanha, conjunto, anúncio, `utm_source = facebook|instagram`, `utm_medium = paid` e origem "Anúncio de clique para WhatsApp".
4. **Se a mensagem tem um código `#TL…`:** ligamos ao `link_clicks` e copiamos os UTMs, o fbclid ou o gclid e a página de entrada.
5. **Se não tem nenhum dos dois:** origem "WhatsApp · direto".
6. Criamos o lead (ou ligamos a um lead que já existe com o mesmo telefone), com o responsável padrão do número. O lead aparece no Kanban e no painel, e cruza com os anúncios na grade, como os de formulário.

## 5. Devolver o resultado para a Meta (API de Conversões)

Com o `ctwa_clid` (anúncios de WhatsApp) e o `fbclid` (site), enviamos à Meta os eventos do funil quando o lead muda de etapa no Kanban:
- **Lead** quando o contato chega;
- **Agendamento** quando vai para "Visita agendada";
- **Compra**, com o valor, quando vai para "Venda ganha".

A Meta passa a otimizar os anúncios para quem **compra**, não só para quem conversa. Usa a mesma conexão do Facebook (pede o produto API de Conversões na configuração de login).

## 6. Fases sugeridas

| Fase | Entrega | Depende de |
|---|---|---|
| **1. Links rastreáveis** | Gerador de link + QR code em Integrações, registro de clique, relatório "cliques por origem". | Nada (dá para fazer já) |
| **2. Conectar WhatsApp** | Embedded Signup + coexistência, lead automático com origem (anúncio, link ou direto). | Tech Provider + aprovação das permissões |
| **3. Conversas (inbox)** | Ler e responder dentro do TrueLead, com histórico por lead e modelos de mensagem. | Fase 2 |
| **4. API de Conversões** | Etapas do Kanban voltam para a Meta como eventos. | Conexão Meta (já feita) |

**Custo da Meta:** mensagens recebidas e respostas dentro da janela de atendimento não são cobradas, e conversas iniciadas por anúncio de clique para WhatsApp ganham uma janela gratuita estendida. Mensagens de modelo (marketing, utilidade) são cobradas por mensagem. *Confirmar a tabela de preços vigente para o Brasil antes de definir o plano.*
