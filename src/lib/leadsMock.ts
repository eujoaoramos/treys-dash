/**
 * Dados fictícios pra pré-visualizar Leads e CRM antes de ligar o recebimento
 * real de leads (Meta Lead Ads / Imobilead). Nada aqui vem do banco — é só
 * pra mostrar como vai ficar a visualização, com campos de rastreamento
 * (campanha, anúncio, plataforma) no mesmo espírito do Imobilead.
 */

export type MockLeadStageId =
  | "sem_atendimento"
  | "em_atendimento"
  | "lead_qualificado"
  | "visita_agendada"
  | "visita_concluida"
  | "proposta"
  | "venda_ganha"
  | "lead_desqualificado";

export type MockLead = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  platform: "instagram" | "facebook";
  campaignName: string;
  campaignObjective: string;
  adName: string;
  formName: string;
  productName: string;
  responsavel: string;
  stage: MockLeadStageId;
  createdAt: string;
};

export const STAGES: { id: MockLeadStageId; label: string; color: string }[] = [
  { id: "sem_atendimento", label: "Sem Atendimento", color: "#e5484d" },
  { id: "em_atendimento", label: "Em Atendimento", color: "#3b82f6" },
  { id: "lead_qualificado", label: "Lead Qualificado", color: "#16a34a" },
  { id: "visita_agendada", label: "Visita Agendada", color: "#38bdf8" },
  { id: "visita_concluida", label: "Visita Concluída", color: "#22c55e" },
  { id: "proposta", label: "Proposta", color: "#f59e0b" },
  { id: "venda_ganha", label: "Venda Ganha", color: "#15803d" },
  { id: "lead_desqualificado", label: "Lead Desqualificado", color: "#52525b" },
];

export const MOCK_LEADS: MockLead[] = [
  {
    id: "l1",
    name: "Marina Alcântara",
    phone: "+55 47 99876-1122",
    email: "marina.alcantara@gmail.com",
    platform: "instagram",
    campaignName: "[ANDRI 3] [LEAD] [PEREQUE 2KM] Campanha de Engajamento",
    campaignObjective: "Engajamento",
    adName: "AD02 — Carrossel vista mar",
    formName: "Formulário Instantâneo — Agende sua visita",
    productName: "Residencial Andri — Perequê",
    responsavel: "Fabiano Prestes",
    stage: "em_atendimento",
    createdAt: "2026-12-07T14:22:00Z",
  },
  {
    id: "l2",
    name: "Carlos Eduardo Nunes",
    phone: "+55 48 98123-4455",
    email: "cadu.nunes@hotmail.com",
    platform: "facebook",
    campaignName: "[LEADS] [SC] [IMOB]",
    campaignObjective: "Geração de leads",
    adName: "AD WHITE — Vídeo drone",
    formName: "Formulário Instantâneo — Quero mais informações",
    productName: "Hyperion — EUA 2 MV",
    responsavel: "Lucio de Castro",
    stage: "lead_qualificado",
    createdAt: "2026-12-07T09:05:00Z",
  },
  {
    id: "l3",
    name: "Beatriz Souza Lima",
    phone: "+55 47 99222-3344",
    email: null,
    platform: "instagram",
    campaignName: "[J] [SITES]",
    campaignObjective: "Vendas",
    adName: "AD CLEAN — Imagem estática fachada",
    formName: "Site — Landing page Lagom",
    productName: "Lagom",
    responsavel: "Fabiano Prestes",
    stage: "visita_agendada",
    createdAt: "2026-12-06T18:40:00Z",
  },
  {
    id: "l4",
    name: "João Pedro Vargas",
    phone: "+55 47 99765-0099",
    email: "jpvargas@outlook.com",
    platform: "facebook",
    campaignName: "[ANDRI] [PEREQUE 2KM] Campanha de Engajamento",
    campaignObjective: "Engajamento",
    adName: "AD01 — Carrossel plantas",
    formName: "Formulário Instantâneo — Agende sua visita",
    productName: "Residencial Andri — Perequê",
    responsavel: "André",
    stage: "proposta",
    createdAt: "2026-12-05T11:15:00Z",
  },
  {
    id: "l5",
    name: "Renata Camargo",
    phone: "+55 48 99345-7781",
    email: "renata.camargo@gmail.com",
    platform: "instagram",
    campaignName: "[LEAD] [WHATSAPP] [VL] [MENSAGEM WPP] 19.SET",
    campaignObjective: "Geração de leads",
    adName: "AD 01 — Vídeo depoimento",
    formName: "WhatsApp — Clique para conversar",
    productName: "Riverside BR",
    responsavel: "Lucio de Castro",
    stage: "visita_concluida",
    createdAt: "2026-12-04T20:02:00Z",
  },
  {
    id: "l6",
    name: "Fernando Albuquerque",
    phone: "+55 47 98888-2211",
    email: "f.albuquerque@gmail.com",
    platform: "facebook",
    campaignName: "[LEADS] [SC] [IMOB] [2]",
    campaignObjective: "Geração de leads",
    adName: "AD04 — Imagem planta baixa",
    formName: "Formulário Instantâneo — Quero mais informações",
    productName: "Hyperion — EUA 2 MV",
    responsavel: "André",
    stage: "venda_ganha",
    createdAt: "2026-12-02T08:30:00Z",
  },
  {
    id: "l7",
    name: "Juliana Prado",
    phone: "+55 48 99911-4432",
    email: null,
    platform: "instagram",
    campaignName: "[ANDRI] [LEAD] [PEREQUE 2KM] Campanha de Engajamento",
    campaignObjective: "Engajamento",
    adName: "AD02 — Carrossel vista mar",
    formName: "Formulário Instantâneo — Agende sua visita",
    productName: "Residencial Andri — Perequê",
    responsavel: "Fabiano Prestes",
    stage: "sem_atendimento",
    createdAt: "2026-12-08T07:50:00Z",
  },
  {
    id: "l8",
    name: "Marcelo Tanaka",
    phone: "+55 47 99654-3321",
    email: "marcelo.tanaka@yahoo.com",
    platform: "facebook",
    campaignName: "[J] [SITES]",
    campaignObjective: "Vendas",
    adName: "AD CLEAN — Imagem estática fachada",
    formName: "Site — Landing page Lagom",
    productName: "Lagom",
    responsavel: "Lucio de Castro",
    stage: "lead_desqualificado",
    createdAt: "2026-12-01T16:10:00Z",
  },
];
