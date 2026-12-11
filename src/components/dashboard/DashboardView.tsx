import { AdsGrid } from "./AdsGrid";
import { GoalBars } from "./GoalBars";
import { DemographicsCharts } from "./DemographicsCharts";
import { LeadCharts } from "./LeadCharts";
import { VideoFunnel } from "./VideoFunnel";
import { ConversionFunnel } from "./ConversionFunnel";
import { FilterBar } from "./FilterBar";
import { SpreadsheetView } from "./SpreadsheetView";
import { AppShell, type NavItem } from "./AppShell";
import { LeadsBoard } from "./LeadsBoard";
import { KanbanBoard } from "./KanbanBoard";
import { AgendaView } from "./AgendaView";
import { GoalsView } from "./GoalsView";
import { MetricsGrid } from "./MetricsGrid";
import { IntegrationsView } from "./IntegrationsView";
import { ProfileView, type ProfileData } from "./ProfileView";
import { PortalLogoutButton } from "./PortalLogoutButton";
import { SettingsMock } from "./SettingsMock";
import { ComingSoonSection, SetupGuide } from "./ComingSoon";
import { SECTIONS, type SectionKey } from "@/lib/sections";
import { objectiveLabel } from "@/lib/objectives";
import type { WorkspaceData } from "@/lib/workspace";
import { calendarFeedUrl } from "@/lib/calendarFeed";
import type { Client, DashboardSummary, MetricsBreakdown, AdCreative, CampaignRow, Lead, CampaignOption } from "@/types";

function buildHref(
  basePath: string,
  params: { token?: string; since?: string; until?: string; objective?: string; campaign?: string; channel?: string; section?: SectionKey },
) {
  const usp = new URLSearchParams();
  if (params.token) usp.set("token", params.token);
  if (params.since) usp.set("since", params.since);
  if (params.until) usp.set("until", params.until);
  if (params.objective) usp.set("objective", params.objective);
  if (params.campaign) usp.set("campaign", params.campaign);
  if (params.channel) usp.set("channel", params.channel);
  if (params.section && params.section !== "painel") usp.set("section", params.section);
  const qs = usp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Saudação no fuso de Brasília (o servidor roda em UTC). */
function greetingNow(firstName?: string) {
  const hour = Number(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false }));
  const g = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
  return firstName ? `${g}, ${firstName}.` : `${g}.`;
}

const TITLES: Partial<Record<SectionKey, string>> = {
  leads: "Leads",
  kanban: "Kanban",
  agenda: "Agenda",
  metas: "Metas",
  integracoes: "Integrações",
  perfil: "Seu perfil",
};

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
  campaigns,
  campaign = "",
  channel = "",
  dailySeries = [],
  panelLeads = [],
  workspace,
  profile = null,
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
  section?: SectionKey;
  basePath: string;
  token?: string;
  showLogout?: boolean;
  leads: Lead[];
  campaigns: CampaignOption[];
  campaign?: string;
  channel?: string;
  dailySeries?: { date: string; leads: number; spend: number }[];
  panelLeads?: Lead[];
  workspace: WorkspaceData;
  profile?: ProfileData | null;
}) {
  const common = { token, since, until, objective, campaign, channel };
  const href = (s: SectionKey) => buildHref(basePath, { ...common, section: s });

  const navItems: NavItem[] = SECTIONS.map((sec) => ({
    key: sec.key,
    label: sec.label,
    short: sec.short,
    soon: sec.soon,
    primary: sec.primary,
    hidden: "hidden" in sec ? sec.hidden : false,
    group: sec.group,
    href: href(sec.key),
    active: section === sec.key,
  }));
  const soonSection = SECTIONS.find((sec) => sec.key === section && sec.soon);
  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : "";
  const dateLabel = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long" });
  const greeting = section === "painel" ? greetingNow(profile?.firstName) : TITLES[section] || SECTIONS.find((s) => s.key === section)?.label || "";

  return (
    <AppShell
      clientName={client.name}
      navItems={navItems}
      user={profile ? { name: fullName || profile.email, email: profile.email, profileHref: href("perfil") } : null}
      greeting={greeting}
      dateLabel={dateLabel}
      pendingToday={section === "painel" ? workspace.pendingToday : 0}
      agendaHref={href("agenda")}
      signOut={showLogout ? <PortalLogoutButton /> : undefined}
    >
      {section === "leads" && <LeadsBoard clientId={client.id} token={token} leads={leads} campaigns={campaigns} />}
      {section === "kanban" && <KanbanBoard clientId={client.id} token={token} leads={leads} campaigns={campaigns} />}
      {section === "agenda" && <AgendaView clientId={client.id} token={token} tasks={workspace.tasks} leads={leads} feedUrl={calendarFeedUrl(client.id)} />}
      {section === "metas" && (
        <GoalsView clientId={client.id} token={token} month={workspace.month} goals={workspace.goals} actual={workspace.actual} ranking={workspace.ranking} />
      )}
      {section === "integracoes" && (
        <IntegrationsView clientId={client.id} token={token} accounts={workspace.adAccounts} lastSync={workspace.lastSync} meta={workspace.meta}
          returnPath={href("integracoes")}
          responsaveis={Array.from(new Set(leads.map((l) => l.responsavel?.trim()).filter(Boolean) as string[])).sort()}
          products={Array.from(new Set(leads.map((l) => l.product?.trim()).filter(Boolean) as string[])).sort()}
        />
      )}
      {section === "perfil" && <ProfileView profile={profile} integrationsHref={href("integracoes")} />}

      {soonSection && (
        <ComingSoonSection feature={soonSection.key}>{section === "configuracoes" ? <SettingsMock /> : undefined}</ComingSoonSection>
      )}

      {section === "painel" && (
        <div className="space-y-8">
          <SetupGuide hasAdAccount={workspace.adAccounts.length > 0} hasLeads={leads.length > 0} />
          <GoalBars
            goals={workspace.goals}
            actual={workspace.actual}
            crmLeadsMonth={leads.filter((l) => {
              const d = new Date(l.created_at);
              const n = new Date();
              return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
            }).length}
            metasHref={href("metas")}
          />
          <div>
            <FilterBar
              since={since}
              until={until}
              objective={objective}
              campaign={campaign}
              channel={channel}
              campaigns={campaigns}
              view={view}
              objectives={objectives.map((o) => ({ value: o, label: objectiveLabel(o) }))}
              clientId={client.id}
              token={token}
              basePath={basePath}
            />
            {view === "planilha" ? (
              <SpreadsheetView rows={campaignRows} />
            ) : (
              <div className="space-y-8">
                <MetricsGrid clientId={client.id} token={token} summary={summary} crmLeads={panelLeads.length} selected={workspace.metrics} />
                <ConversionFunnel summary={summary} />
                <AdsGrid creatives={creatives} leads={leads} />
                <VideoFunnel {...videoTotals} />
                <LeadCharts dailySeries={dailySeries} campaignRows={campaignRows} panelLeads={panelLeads} campaigns={campaigns} />
                <DemographicsCharts breakdown={breakdown} />
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
