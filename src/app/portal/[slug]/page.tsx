import { redirect, notFound } from "next/navigation";
export const dynamic = "force-dynamic";
import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getDashboardData, getCampaignObjectives, mergeLeadFunnel, filterCrmLeads } from "@/lib/metrics";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { parseSection } from "@/lib/sections";
import { getWorkspaceData } from "@/lib/workspace";
import { format, subDays } from "date-fns";

export default async function PortalClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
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
  const { userId } = await auth();
  if (!userId) redirect("/portal/login");

  const db = supabaseAdmin();
  const { data: client } = await db.from("clients").select("*").eq("slug", slug).single();
  if (!client) notFound();

  const { data: link } = await db
    .from("client_users")
    .select("id")
    .eq("user_id", userId)
    .eq("client_id", client.id)
    .maybeSingle();
  if (!link) redirect("/portal");

  const since = resolvedSearchParams.since || format(subDays(new Date(), 28), "yyyy-MM-dd");
  const until = resolvedSearchParams.until || format(new Date(), "yyyy-MM-dd");
  const objective = resolvedSearchParams.objective || "";
  const campaign = resolvedSearchParams.campaign || "";
  const channel = resolvedSearchParams.channel || "";
  const view = resolvedSearchParams.view === "planilha" ? "planilha" : "funil";
  const section = parseSection(resolvedSearchParams.section);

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

  const [workspace, user, { data: profileRow }] = await Promise.all([
    getWorkspaceData(client.id, leads),
    currentUser(),
    db.from("access_requests").select("phone, role").eq("user_id", userId).maybeSingle(),
  ]);
  const profile = user
    ? {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.primaryEmailAddress?.emailAddress || "",
        phone: profileRow?.phone || "",
        role: profileRow?.role || "",
        companyName: client.name,
      }
    : null;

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
      basePath={`/portal/${slug}`}
      leads={leads}
      campaigns={campaigns}
      workspace={workspace}
      profile={profile}
      showLogout
    />
  );
}
