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
      <main className="flex min-h-screen items-center justify-center bg-[#f6f6f8]">
        <div className="rounded-2xl border border-[#e4e4e7] bg-white p-8 text-center max-w-md">
          <h1 className="text-lg font-semibold text-[#18181b] mb-2">Nenhum acesso vinculado</h1>
          <p className="text-sm text-[#71717a]">
            Esse login ainda não está ligado a um cliente. Fale com sua agência.
          </p>
        </div>
      </main>
    );
  }

  redirect(`/portal/${slug}`);
}
