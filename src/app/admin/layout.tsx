import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // contador de pedidos esperando aprovação — só pra admin logado
  // (o layout também envolve /admin/login). 0 se a tabela ainda não existir.
  const {
    data: { user },
  } = await (await supabaseServer()).auth.getUser();
  const { count } = user
    ? await supabaseAdmin()
        .from("access_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
    : { count: 0 };

  return (
    <div className="admin-theme min-h-screen">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/admin/clients" className="font-medium">
          Painel admin · TrueLead®
        </Link>
        <nav className="flex gap-4 text-sm kpi-label">
          <Link href="/admin/clients">Clientes</Link>
          <Link href="/admin/solicitacoes" className="flex items-center gap-1.5">
            Solicitações
            {!!count && (
              <span className="rounded-full bg-accent px-1.5 text-[11px] font-medium text-white">{count}</span>
            )}
          </Link>
        </nav>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
