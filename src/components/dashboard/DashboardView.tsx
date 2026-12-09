import { KpiCard } from "./KpiCard";
import { CreativesTable } from "./CreativesTable";
import { DemographicsCharts } from "./DemographicsCharts";
import { VideoFunnel } from "./VideoFunnel";
import { ConversionFunnel } from "./ConversionFunnel";
import { FilterBar } from "./FilterBar";
import { SpreadsheetView } from "./SpreadsheetView";
import { PortalLayout, type NavItem } from "./PortalLayout";
import { LeadsBoard } from "./LeadsBoard";
import { CrmKanbanMock } from "./CrmKanbanMock";
import { SettingsMock } from "./SettingsMock";
import { PreviewBanner } from "./PreviewBanner";
import { objectiveLabel } from "@/lib/objectives";
import type { Client, DashboardSummary, MetricsBreakdown, AdCreative, CampaignRow, Lead } from "@/types";

const currency = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type Section = "painel" | "leads" | "crm" | "configuracoes";

function buildHref(
  basePath: string,
  params: { token?: string; since?: string; until?: string; objective?: string; section?: Section }
) {
  const usp = new URLSearchParams();
  if (params.token) usp.set("token", params.token);
  if (params.since) usp.set("since", params.since);
  if (params.until) usp.set("until", params.until);
  if (params.objective) usp.set("objective", params.objective);
  if (params.section && params.section !== "painel") usp.set("section", params.section);
  const qs = usp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function DashboardView({
  client,
  summary,
  breakdown,
  creatives,
  campaignRows,
  videoTotals,
  since,
  until,
  objective,
  view,
  objectives,
  section = "painel",
  basePath,
  token,
  showLogout,
  leads,
}: {
  client: Client;
  summary: DashboardSummary;
  breakdown: MetricsBreakdown[];
  creatives: AdCreative[];
  campaignRows: CampaignRow[];
  videoTotals: { p25: number; p50: number; p75: number; p95: number };
  since: string;
  until: string;
  objective: string;
  view: string;
  objectives: string[];
  section?: Section;
  basePath: string;
  token?: string;
  showLogout?: boolean;
  leads: Lead[];
}) {
  const common = { token, since, until, objective };

  const navItems: NavItem[] = [
    { key: "painel", label: "Painel", href: buildHref(basePath, { ...common, section: "painel" }), active: section === "painel" },
    { key: "leads", label: "Leads", href: buildHref(basePath, { ...common, section: "leads" }), active: section === "leads" },
    { key: "crm", label: "CRM", href: buildHref(basePath, { ...common, section: "crm" }), active: section === "crm", badge: "Prévia" },
    { key: "configuracoes", label: "Configurações", href: buildHref(basePath, { ...common, section: "configuracoes" }), active: section === "configuracoes", badge: "Prévia" },
  ];

  return (
    <PortalLayout client={client} navItems={navItems} showLogout={showLogout}>
      {section === "leads" && (
        <LeadsBoard clientId={client.id} basePath={basePath} leads={leads} />
      )}

      {section === "crm" && (
        <>
          <PreviewBanner text="Pré-visualização do CRM — kanban personalizável, ainda não conectado a leads reais." />
          <CrmKanbanMock />
        </>
      )}

      {section === "configuracoes" && (
        <>
          <PreviewBanner text="Pré-visualização das Configurações — os controles abaixo ainda não têm efeito real." />
          <SettingsMock />
        </>
      )}

      {section === "painel" && (
        <>
          <FilterBar
            since={since}
            until={until}
            objective={objective}
            view={view}
            objectives={objectives.map((o) => ({ value: o, label: objectiveLabel(o) }))}
            clientId={client.id}
            basePath={basePath}
          />

          {view === "planilha" ? (
            <SpreadsheetView rows={campaignRows} />
          ) : (
            <div className="space-y-6">
              <ConversionFunnel summary={summary} />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Impressões" value={summary.impressions.toLocaleString("pt-BR")} />
                <KpiCard label="Cliques" value={summary.clicks.toLocaleString("pt-BR")} />
                <KpiCard label="Investido" value={currency(summary.spend)} />
                <KpiCard label="Leads" value={summary.leads.toLocaleString("pt-BR")} />
                <KpiCard label="CTR" value={`${summary.ctr.toFixed(2)}%`} />
                <KpiCard label="C/clique" value={currency(summary.cpc)} />
                <KpiCard label="C/Lead" value={currency(summary.costPerLead)} />
                <KpiCard label="Agendaram" value={summary.scheduled.toLocaleString("pt-BR")} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <KpiCard label="Compareceram" value={summary.attended.toLocaleString("pt-BR")} />
                <KpiCard label="Vendas" value={summary.sales.toLocaleString("pt-BR")} />
                <KpiCard
                  label="Faturado"
                  value={summary.revenue > 0 ? currency(summary.revenue) : "—"}
                />
              </div>

              <CreativesTable creatives={creatives} />

              <VideoFunnel {...videoTotals} />

              <DemographicsCharts breakdown={breakdown} />
            </div>
          )}
        </>
      )}
    </PortalLayout>
  );
}
