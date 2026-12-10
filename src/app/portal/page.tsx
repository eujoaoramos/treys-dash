import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AccessPending, Onboarding } from "@/components/tl/Onboarding";

export const dynamic = "force-dynamic";

/**
 * Porta de entrada do portal depois do login:
 * - login ligado a um cliente (aprovado) → vai pro painel do cliente
 * - sem pedido ainda → onboarding em etapas (dados da empresa)
 * - com pedido → andamento (em análise / recusado)
 */
export default async function PortalIndex() {
  const { userId } = await auth();
  if (!userId) redirect("/portal/login");

  const db = supabaseAdmin();
  const { data: link } = await db
    .from("client_users")
    .select("client_id, clients(slug)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  const slug = (link as any)?.clients?.slug;
  if (slug) redirect(`/portal/${slug}`);

  const [{ data: request }, user] = await Promise.all([
    db
      .from("access_requests")
      .select("status, company_name, trade_name, review_note")
      .eq("user_id", userId)
      .maybeSingle(),
    currentUser(),
  ]);
  const email = user?.primaryEmailAddress?.emailAddress;

  if (!request) {
    const defaultName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
    return <Onboarding defaultName={defaultName} email={email} />;
  }

  return (
    <AccessPending
      status={request.status === "rejected" ? "rejected" : "pending"}
      email={email}
      companyName={request.trade_name || request.company_name}
      note={request.review_note}
    />
  );
}
