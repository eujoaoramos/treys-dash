import type { DashboardSummary } from "@/types";

/**
 * Catálogo de métricas que o cliente pode escolher pro painel: as da Meta
 * (vindas da sincronização) e as do CRM (leads, vendas), mais as que cruzam
 * as duas fontes — ROI e ROAS, a partir do investido e do faturado.
 */

export type MetricFormat = "int" | "money" | "percent" | "ratio" | "decimal";

export type MetricDef = {
  key: string;
  label: string;
  group: "Meta Ads" | "CRM" | "Resultado";
  format: MetricFormat;
  help: string;
  /** maior é melhor? (pra cor de tendência no futuro) */
  higherIsBetter: boolean;
  compute: (s: DashboardSummary, crmLeads: number) => number | null;
};

const div = (a: number, b: number) => (b > 0 ? a / b : null);

export const METRICS: MetricDef[] = [
  { key: "spend", label: "Investido", group: "Meta Ads", format: "money", help: "Total gasto em anúncios no período.", higherIsBetter: false, compute: (s) => s.spend },
  { key: "impressions", label: "Impressões", group: "Meta Ads", format: "int", help: "Vezes que os anúncios apareceram.", higherIsBetter: true, compute: (s) => s.impressions },
  { key: "reach", label: "Alcance", group: "Meta Ads", format: "int", help: "Pessoas diferentes que viram os anúncios.", higherIsBetter: true, compute: (s) => s.reach },
  { key: "frequency", label: "Frequência", group: "Meta Ads", format: "decimal", help: "Média de vezes que cada pessoa viu (impressões ÷ alcance).", higherIsBetter: false, compute: (s) => div(s.impressions, s.reach) },
  { key: "clicks", label: "Cliques", group: "Meta Ads", format: "int", help: "Cliques nos anúncios.", higherIsBetter: true, compute: (s) => s.clicks },
  { key: "ctr", label: "CTR", group: "Meta Ads", format: "percent", help: "Cliques ÷ impressões.", higherIsBetter: true, compute: (s) => s.ctr },
  { key: "cpc", label: "Custo por clique", group: "Meta Ads", format: "money", help: "Investido ÷ cliques.", higherIsBetter: false, compute: (s) => s.cpc },
  { key: "cpm", label: "CPM", group: "Meta Ads", format: "money", help: "Custo por mil impressões.", higherIsBetter: false, compute: (s) => (s.impressions > 0 ? (s.spend / s.impressions) * 1000 : null) },
  { key: "leads", label: "Leads (Meta)", group: "Meta Ads", format: "int", help: "Cadastros + conversas iniciadas.", higherIsBetter: true, compute: (s) => s.leads },
  { key: "cpl", label: "Custo por lead", group: "Meta Ads", format: "money", help: "Investido ÷ leads da Meta.", higherIsBetter: false, compute: (s) => s.costPerLead },
  { key: "crm_leads", label: "Leads no CRM", group: "CRM", format: "int", help: "Leads cadastrados no período.", higherIsBetter: true, compute: (_s, n) => n },
  { key: "scheduled", label: "Agendaram", group: "CRM", format: "int", help: "Leads em visita agendada ou além.", higherIsBetter: true, compute: (s) => s.scheduled },
  { key: "attended", label: "Compareceram", group: "CRM", format: "int", help: "Leads com visita concluída ou além.", higherIsBetter: true, compute: (s) => s.attended },
  { key: "sales", label: "Vendas", group: "CRM", format: "int", help: "Leads em Venda ganha.", higherIsBetter: true, compute: (s) => s.sales },
  { key: "revenue", label: "Faturado", group: "Resultado", format: "money", help: "Soma do valor das vendas ganhas.", higherIsBetter: true, compute: (s) => s.revenue },
  { key: "ticket", label: "Ticket médio", group: "Resultado", format: "money", help: "Faturado ÷ vendas.", higherIsBetter: true, compute: (s) => div(s.revenue, s.sales) },
  { key: "conversion", label: "Conversão em venda", group: "Resultado", format: "percent", help: "Vendas ÷ leads da Meta.", higherIsBetter: true, compute: (s) => { const r = div(s.sales, s.leads); return r == null ? null : r * 100; } },
  { key: "cac", label: "Custo por venda", group: "Resultado", format: "money", help: "Investido ÷ vendas.", higherIsBetter: false, compute: (s) => div(s.spend, s.sales) },
  { key: "roas", label: "ROAS", group: "Resultado", format: "ratio", help: "Faturado ÷ investido. 3x = cada R$ 1 voltou R$ 3.", higherIsBetter: true, compute: (s) => div(s.revenue, s.spend) },
  { key: "roi", label: "ROI", group: "Resultado", format: "percent", help: "(Faturado − investido) ÷ investido.", higherIsBetter: true, compute: (s) => { const r = div(s.revenue - s.spend, s.spend); return r == null ? null : r * 100; } },
];

export const METRIC_KEYS = new Set(METRICS.map((m) => m.key));

export const DEFAULT_METRICS = ["spend", "leads", "cpl", "ctr", "scheduled", "sales", "revenue", "roas"];

export function formatMetric(value: number | null, format: MetricFormat) {
  if (value == null || !Number.isFinite(value)) return "—";
  switch (format) {
    case "money":
      return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: value >= 1000 ? 0 : 2 });
    case "percent":
      return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
    case "ratio":
      return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}x`;
    case "decimal":
      return value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    default:
      return Math.round(value).toLocaleString("pt-BR");
  }
}
