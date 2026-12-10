import { redirect } from "next/navigation";
import { Inter } from "next/font/google";
import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AccessStatus } from "@/components/auth/AccessStatus";

export const dynamic = "force-dynamic";

const inter = Inter({ subsets: ["latin"], display: "swap" });

/**
 * Porta de entrada do portal depois do login:
 * - login ligado a um cliente (aprovado) → vai pro painel do cliente
 * - senão, mostra o andamento do pedido de acesso (em análise / recusado)
 *   ou pede os dados da empresa, se ainda não houver pedido.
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

  return (
    <div className={inter.className}>
      <AccessStatus
        status={request?.status === "rejected" ? "rejected" : request ? "pending" : "missing"}
        email={email}
        companyName={request?.trade_name || request?.company_name}
        note={request?.review_note}
      />
    </div>
  );
}
