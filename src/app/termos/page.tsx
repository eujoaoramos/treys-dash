import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/tl/LegalPage";

export const metadata: Metadata = { title: "Termos de Uso · TrueLead®" };

export default function TermsPage() {
  return (
    <LegalPage title="Termos de Uso" updated="10/12/2026">
      <Section title="1. Sobre o serviço">
        <p>O TrueLead® é uma plataforma operada por [RAZÃO SOCIAL], CNPJ [CNPJ], que reúne métricas de campanhas, leads, funil de vendas e relatórios da sua empresa. Ao criar uma conta ou usar o serviço, você concorda com estes Termos e com a Política de Privacidade.</p>
      </Section>
      <Section title="2. Cadastro e aprovação">
        <p>O acesso é liberado após análise e aprovação da nossa equipe. Podemos recusar ou cancelar cadastros com informações falsas, incompletas ou incompatíveis com o serviço.</p>
        <p>Você deve ter pelo menos 18 anos e poderes para representar a empresa cadastrada.</p>
      </Section>
      <Section title="3. Sua conta">
        <p>Você é responsável por manter sua senha em segredo e por todas as ações feitas com seu login. Avise-nos imediatamente se suspeitar de uso indevido.</p>
      </Section>
      <Section title="4. Uso aceitável">
        <p>É proibido usar o serviço para atividades ilegais, envio de spam, coleta de dados sem base legal, tentativas de invasão, engenharia reversa ou qualquer uso que prejudique a plataforma ou terceiros.</p>
      </Section>
      <Section title="5. Seus dados e os dados dos seus leads">
        <p>Os dados que você cadastra continuam sendo seus. Você garante ter base legal (LGPD) para tratar os dados dos seus leads e clientes na plataforma. Tratamos esses dados conforme a Política de Privacidade.</p>
      </Section>
      <Section title="6. Integrações">
        <p>Algumas funções dependem de serviços de terceiros (ex.: Meta, WhatsApp, Google). Mudanças ou indisponibilidades desses serviços podem afetar recursos do TrueLead®, e o uso deles segue também os termos de cada fornecedor.</p>
      </Section>
      <Section title="7. Recursos “Em breve”">
        <p>Recursos marcados como “Em breve” são prévias e podem mudar, atrasar ou não ser lançados. Eles não fazem parte do serviço contratado até serem liberados.</p>
      </Section>
      <Section title="8. Planos e pagamento">
        <p>[DEFINIR: planos, valores, forma de cobrança, reajuste e política de cancelamento/reembolso.]</p>
      </Section>
      <Section title="9. Disponibilidade e responsabilidade">
        <p>Trabalhamos para manter o serviço disponível e seguro, mas ele é oferecido “como está”. Não nos responsabilizamos por decisões de negócio tomadas com base nos relatórios, nem por perdas indiretas, na extensão permitida pela lei.</p>
      </Section>
      <Section title="10. Encerramento">
        <p>Você pode encerrar sua conta a qualquer momento. Podemos suspender contas que violem estes Termos. Após o encerramento, os dados seguem o prazo previsto na Política de Privacidade.</p>
      </Section>
      <Section title="11. Alterações e foro">
        <p>Podemos atualizar estes Termos, avisando com antecedência mudanças relevantes. Fica eleito o foro da comarca de [CIDADE/UF], com renúncia a qualquer outro.</p>
      </Section>
    </LegalPage>
  );
}
