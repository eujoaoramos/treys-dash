import Link from "next/link";
export const dynamic = "force-dynamic";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { deleteClient } from "@/app/admin/actions";

export default async function ClientsPage() {
  const db = supabaseAdmin();
  const { data: clients } = await db
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg">Clientes</h1>
        <Link href="/admin/clients/new" className="rounded-md bg-accent px-4 py-2 text-sm">
          + Novo cliente
        </Link>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left kpi-label border-b border-border">
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Link</th>
              <th className="px-4 py-3">Nicho</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {(clients || []).map((c) => {
              const removeClient = deleteClient.bind(null, c.id);
              return (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/admin/clients/${c.id}`} className="text-accent">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 kpi-label">
                    {c.gestor_slug}/{c.slug}
                  </td>
                  <td className="px-4 py-3 kpi-label">{c.niche || "—"}</td>
                  <td className="px-4 py-3">
                    {c.active ? (
                      <span className="kpi-delta-up">ativo</span>
                    ) : (
                      <span className="kpi-delta-down">inativo</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <form action={removeClient}>
                      <button className="text-red-400 text-sm underline">Excluir</button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {(!clients || clients.length === 0) && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center kpi-label">
                  Nenhum cliente cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
