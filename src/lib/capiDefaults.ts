/** Evento padrão que cada etapa do CRM envia para a Meta (o cliente pode trocar). */
export const DEFAULT_STAGE_EVENTS: Record<string, string> = {
  sem_atendimento: "Lead Inicial",
  lead_qualificado: "Lead Qualificado",
  visita_agendada: "Agendamento",
  proposta: "Oportunidade de Venda",
  venda_ganha: "Compra",
  lead_desqualificado: "Lead Desqualificado",
};
