import { supabaseAdmin } from "@/lib/supabase/admin";
import { clerkClient } from "@clerk/nextjs/server";
import { relinkClientUser } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

// Página de diagnóstico, dentro do painel admin (protegida pelo mesmo login
// que você já usa pra entrar em /admin). Compara os logins cadastrados no
// banco com o estado real no Clerk, pra achar e-mails que não batem.
export default async function DebugClerkPage() {
  const db = supabaseAdmin();
  const { data: clientUsers } = await db
    .from("client_users")
    .select("id, client_id, user_id, email, clients(name, slug)");

  const clerk = await clerkClient();

  const rows = [];
  for (const cu of clientUsers || []) {
    let clerkUser: any = null;
    let error: string | null = null;
    try {
      clerkUser = await clerk.users.getUser(cu.user_id);
    } catch (e: any) {
      error = e?.message || String(e);
    }
    rows.push({
      client_user_id: cu.id as string,
      client_id: cu.client_id as string,
      db_email: cu.email,
      client: (cu.clients as any)?.name,
      slug: (cu.clients as any)?.slug,
      clerk_user_id: cu.user_id,
      clerk_found: !!clerkUser,
      clerk_error: error,
      clerk_emails: clerkUser?.emailAddresses?.map((e: any) => ({
        email: e.emailAddress,
        verified: e.verification?.status,
      })),
      clerk_password_enabled: clerkUser?.passwordEnabled,
    });
  }

  const allClerkUsers = await clerk.users.getUserList({ limit: 100 });
  const linkedIds = new Set((clientUsers || []).map((cu) => cu.user_id));
  const orphans = allClerkUsers.data
    .filter((u) => !linkedIds.has(u.id))
    .map((u) => ({
      id: u.id,
      emails: u.emailAddresses.map((e) => e.emailAddress),
    }));

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-lg">Diagnóstico Clerk x Banco</h1>

      <div className="card space-y-3">
        <h2 className="text-sm font-medium">Logins cadastrados (client_users)</h2>
        {rows.map((r, i) => (
          <div key={i} className="border-t border-border pt-2 text-sm space-y-1">
            <div>
              <strong>{r.client}</strong> ({r.slug}) — DB: {r.db_email}
            </div>
            <div>Clerk user id: {r.clerk_user_id}</div>
            <div>Encontrado no Clerk: {r.clerk_found ? "sim" : "NÃO"}</div>
            {r.clerk_error && <div className="text-red-400">Erro: {r.clerk_error}</div>}
            {r.clerk_emails && (
              <div>
                E-mails no Clerk:{" "}
                {r.clerk_emails.map((e: any) => `${e.email} (${e.verified})`).join(", ")}
              </div>
            )}
            <div>Senha habilitada no Clerk: {String(r.clerk_password_enabled)}</div>
            {!r.clerk_found &&
              orphans.map((o) => {
                const fix = relinkClientUser.bind(null, r.client_user_id, r.client_id, o.id, o.emails[0] || "");
                return (
                  <form action={fix} key={o.id}>
                    <button className="text-accent text-sm underline">
                      Corrigir: vincular {r.client} ao login {o.emails.join(", ")} ({o.id})
                    </button>
                  </form>
                );
              })}
          </div>
        ))}
        {rows.length === 0 && <p className="kpi-label text-sm">Nenhum login cadastrado.</p>}
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-medium">
          Usuários no Clerk SEM vínculo em client_users (órfãos)
        </h2>
        {orphans.map((o) => (
          <div key={o.id} className="border-t border-border pt-2 text-sm">
            {o.id} — {o.emails.join(", ")}
          </div>
        ))}
        {orphans.length === 0 && <p className="kpi-label text-sm">Nenhum órfão encontrado.</p>}
      </div>
    </div>
  );
}
