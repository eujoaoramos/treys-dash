/** Tradução amigável dos objetivos de campanha da Meta (formato ODAX + legado). */
export const OBJECTIVE_LABELS: Record<string, string> = {
  OUTCOME_LEADS: "Geração de leads",
  OUTCOME_SALES: "Vendas",
  OUTCOME_TRAFFIC: "Tráfego",
  OUTCOME_AWARENESS: "Reconhecimento",
  OUTCOME_ENGAGEMENT: "Engajamento",
  OUTCOME_APP_PROMOTION: "Promoção de app",
  LEAD_GENERATION: "Geração de leads",
  CONVERSIONS: "Conversões",
  LINK_CLICKS: "Tráfego",
  BRAND_AWARENESS: "Reconhecimento",
  REACH: "Alcance",
  MESSAGES: "Mensagens",
};

export function objectiveLabel(objective: string | null | undefined): string {
  if (!objective) return "—";
  return OBJECTIVE_LABELS[objective] || objective;
}
