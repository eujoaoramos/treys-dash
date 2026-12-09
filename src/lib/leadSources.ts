import type { LeadStage } from "@/types";

/** Canais de origem do lead, mostrados como lista no cadastro do CRM. */
export const LEAD_CHANNELS = [
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "site", label: "Site" },
  { id: "indicacao", label: "Indicação" },
  { id: "outro", label: "Outro" },
] as const;

export type LeadChannel = (typeof LEAD_CHANNELS)[number]["id"];

export function channelLabel(id: string | null | undefined) {
  return LEAD_CHANNELS.find((c) => c.id === id)?.label || null;
}

/**
 * Etapas do CRM que contam em cada degrau do funil do painel. Um lead que
 * avançou mais (ex: em "Proposta") também conta nos degraus anteriores.
 */
export const FUNNEL_SCHEDULED: LeadStage[] = ["visita_agendada", "visita_concluida", "proposta", "venda_ganha"];
export const FUNNEL_ATTENDED: LeadStage[] = ["visita_concluida", "proposta", "venda_ganha"];
export const FUNNEL_SALE: LeadStage[] = ["venda_ganha"];
