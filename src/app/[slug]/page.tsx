import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
import { validateClientToken } from "@/lib/clientAccess";
import { getDashboardData, getCampaignObjectives, mergeLeadFunnel, filterCrmLeads } from "@/lib/metrics";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { format, subDays } from "date-fns";

export default async function ClientDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    token?: string;
    since?: string;
    until?: string;
    objective?: string;
    campaign?: string;
    channel?: string;
    view?: string;
    section?: string;
  }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const client = await validateClientToken(slug, resolvedSearchParams.token);
  if (!client) {
    return (
      <main className="portal-theme flex min-h-[100dvh] items-center justify-center px-5">
        <div className="glass max-w-md rounded-[28px] p-8 text-center animate-[fade-up_.6s_ease-out_both]">
          <h1 className="text-lg font-semibold text-p-fg mb-2">Link inválido ou expirado</h1>
          <p className="text-sm text-p-muted">
            Fale com sua agência para receber um novo link de acesso ao dashboard.
          </p>
        </div>
      </main>
    );
  }

  const since = resolvedSearchParams.since || format(subDays(new Date(), 28), "yyyy-MM-dd");
  const until = resolvedSearchParams.until || format(new Date(), "yyyy-MM-dd");
  const objective = resolvedSearchParams.objective || "";
  const campaign = resolvedSearchParams.campaign || "";
  const channel = resolvedSearchParams.channel || "";
  const view = resolvedSearchParams.view === "planilha" ? "planilha" : "funil";
  const section =
    resolvedSearchParams.section === "leads" || resolvedSearchParams.section === "crm" || resolvedSearchParams.section === "configuracoes"
      ? (resolvedSearchParams.section as "leads" | "crm" | "configuracoes")
      : "painel";

  const [
    {
      summary,
      breakdown,
      creatives,
      leads,
      campaigns,
      objectiveCampaignIds,
      dailySeries,
      videoTotals,
      campaignRows,
    },
    objectives,
  ] =
    await Promise.all([
      getDashboardData(client.id, since, until, objective || undefined, campaign || undefined),
      getCampaignObjectives(client.id),
    ]);
  const crmFilter = { since, until, campaignIds: objectiveCampaignIds, channel };
  const fullSummary = mergeLeadFunnel(summary, leads, crmFilter);
  const panelLeads = filterCrmLeads(leads, crmFilter);

  return (
    <DashboardView
      client={client}
      summary={fullSummary}
      breakdown={breakdown}
      creatives={creatives}
      campaignRows={campaignRows}
      videoTotals={videoTotals}
      since={since}
      until={until}
      objective={objective}
      campaign={campaign}
      channel={channel}
      dailySeries={dailySeries}
      panelLeads={panelLeads}
      view={view}
      objectives={objectives}
      section={section}
      basePath={`/${slug}`}
      leads={leads}
      campaigns={campaigns}
      token={resolvedSearchParams.token}
    />
  );
}
