import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
import { validateClientToken } from "@/lib/clientAccess";
import { getDashboardData, getCampaignObjectives, mergeLeadFunnel } from "@/lib/metrics";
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
    view?: string;
    section?: string;
  }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const client = await validateClientToken(slug, resolvedSearchParams.token);
  if (!client) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f6f8]">
        <div className="rounded-2xl border border-[#e4e4e7] bg-white p-8 text-center max-w-md">
          <h1 className="text-lg font-semibold text-[#18181b] mb-2">Link inválido ou expirado</h1>
          <p className="text-sm text-[#71717a]">
            Fale com sua agência para receber um novo link de acesso ao dashboard.
          </p>
        </div>
      </main>
    );
  }

  const since = resolvedSearchParams.since || format(subDays(new Date(), 28), "yyyy-MM-dd");
  const until = resolvedSearchParams.until || format(new Date(), "yyyy-MM-dd");
  const objective = resolvedSearchParams.objective || "";
  const view = resolvedSearchParams.view === "planilha" ? "planilha" : "funil";
  const section =
    resolvedSearchParams.section === "leads" || resolvedSearchParams.section === "crm" || resolvedSearchParams.section === "configuracoes"
      ? (resolvedSearchParams.section as "leads" | "crm" | "configuracoes")
      : "painel";

  const [{ summary, breakdown, creatives, leads, videoTotals, campaignRows }, objectives] =
    await Promise.all([
      getDashboardData(client.id, since, until, objective || undefined),
      getCampaignObjectives(client.id),
    ]);
  const fullSummary = mergeLeadFunnel(summary, leads);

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
      view={view}
      objectives={objectives}
      section={section}
      basePath={`/${slug}`}
      leads={leads}
      token={resolvedSearchParams.token}
    />
  );
}
