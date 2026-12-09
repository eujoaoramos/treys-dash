import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function PortalIndex() {
  const { userId } = await auth();
  if (!userId) redirect("/portal/login");

  const db = supabaseAdmin();
  const { data: link } = await db
    .from("client_users")
    .select("client_id, clients(slug)")
    .eq("user_id", userId)
    .maybeSingle();

  const slug = (link as any)?.clients?.slug;
  if (!slug) {
    return (
      <main className="portal-theme flex min-h-[100dvh] items-center justify-center px-5">
        <div className="glass max-w-md rounded-[28px] p-8 text-center animate-[fade-up_.6s_ease-out_both]">
          <h1 className="text-lg font-semibold text-p-fg mb-2">Nenhum acesso vinculado</h1>
          <p className="text-sm text-p-muted">
            Esse login ainda não está ligado a um cliente. Fale com sua agência.
          </p>
        </div>
      </main>
    );
  }

  redirect(`/portal/${slug}`);
}
