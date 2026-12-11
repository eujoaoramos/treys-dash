import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/tl/LegalPage";

export const metadata: Metadata = { title: "Política de Privacidade · TrueLead®" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de Privacidade" updated="10/12/2026">
      <Section title="1. Quem somos">
        <p>
          O TrueLead® é uma plataforma de acompanhamento de campanhas, leads e vendas operada por [RAZÃO SOCIAL],
          CNPJ [CNPJ], com sede em [ENDEREÇO] (“TrueLead”, “nós”). Esta política explica como tratamos dados pessoais
          de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018 — LGPD).
        </p>
      </Section>
      <Section title="2. Dados que coletamos">
        <p><strong className="text-white">Cadastro:</strong> nome, e-mail, WhatsApp, cargo, nome e porte da empresa, segmento e preferências informadas no onboarding. Se você entrar com Google, recebemos nome, e-mail e foto do perfil Google.</p>
        <p><strong className="text-white">Uso da plataforma:</strong> registros de acesso (data, hora, IP, navegador), páginas visitadas e ações realizadas, para segurança e melhoria do serviço.</p>
        <p><strong className="text-white">Dados da sua operação:</strong> métricas de campanhas de anúncio (ex.: Meta Ads) e informações de leads que você ou sua agência cadastram (nome, telefone, e-mail, interesse, etapa do funil).</p>
      </Section>
      <Section title="3. Para que usamos">
        <p>Criar e proteger sua conta; aprovar seu acesso; exibir os painéis e relatórios contratados; dar suporte; enviar avisos sobre a conta; e — somente se você autorizar — enviar novidades e dicas.</p>
        <p>As bases legais são a execução de contrato (art. 7º, V), o legítimo interesse para segurança e melhoria (art. 7º, IX), o cumprimento de obrigação legal (art. 7º, II) e o consentimento para comunicações de marketing (art. 7º, I).</p>
      </Section>
      <Section title="4. Dados de leads (seus clientes)">
        <p>Para os dados de leads cadastrados na plataforma, você (ou sua empresa) é o controlador e o TrueLead atua como operador, tratando esses dados apenas conforme suas instruções e para prestar o serviço.</p>
      </Section>
      <Section title="5. Com quem compartilhamos">
        <p>Usamos fornecedores que nos ajudam a operar o serviço, sob contrato e com segurança adequada: autenticação (Clerk), banco de dados (Supabase), hospedagem (Vercel) e integrações que você ativar (ex.: Meta). Não vendemos dados pessoais.</p>
        <p>Alguns desses fornecedores processam dados fora do Brasil, com as salvaguardas previstas na LGPD.</p>
      </Section>
      <Section title="6. Segurança">
        <p>Conexões criptografadas (HTTPS), senhas que nunca são armazenadas em texto, verificação de e-mail no cadastro, verificação extra ao entrar de aparelhos novos, proteção contra robôs e acesso restrito por aprovação.</p>
      </Section>
      <Section title="7. Por quanto tempo guardamos">
        <p>Enquanto sua conta estiver ativa e pelo tempo necessário para cumprir obrigações legais. Após o encerramento, os dados são excluídos ou anonimizados em até [PRAZO] dias, salvo obrigação legal de guarda.</p>
      </Section>
      <Section title="8. Seus direitos">
        <p>Você pode pedir confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação, informação sobre compartilhamentos e revogar consentimentos (art. 18 da LGPD), escrevendo para [E-MAIL DO ENCARREGADO].</p>
      </Section>
      <Section title="9. Cookies">
        <p>Usamos cookies essenciais para manter você conectado e proteger a conta. Não usamos cookies de publicidade no portal.</p>
      </Section>
      <Section title="10. Integração com a Meta (Facebook e Instagram)">
        <p>Se você conectar sua conta da Meta, acessamos apenas o que você autorizar no login: lista de páginas e contas de anúncio, métricas das campanhas e os leads enviados pelos formulários de anúncios das páginas que você ativar. Usamos esses dados só para mostrar seus resultados e colocar os leads no seu CRM.</p>
        <p>Os tokens de acesso ficam criptografados e nunca são exibidos. Você pode desconectar a qualquer momento em Integrações, ou remover o app em Facebook › Configurações › Integrações comerciais. Para pedir a exclusão desses dados, remova o app no Facebook (a exclusão é feita automaticamente) ou escreva para o encarregado abaixo.</p>
      </Section>
      <Section title="11. Contato e encarregado (DPO)">
        <p>Encarregado de dados: [NOME] — [E-MAIL DO ENCARREGADO]. Podemos atualizar esta política; mudanças relevantes serão avisadas no portal ou por e-mail.</p>
      </Section>
    </LegalPage>
  );
}
