import { supabaseAdmin } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { CopyLinkButton } from "@/components/admin/CopyLinkButton";
import { SyncNowButton } from "@/components/admin/SyncNowButton";
import { ClientLoginPanel } from "@/components/admin/ClientLoginPanel";
import {
  generateNewToken,
  revokeToken,
  addAdAccount,
  setImobileadLink,
} from "@/app/admin/actions";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = supabaseAdmin();

  const [
    { data: client },
    { data: tokens },
    { data: adAccounts },
    { data: imobilead },
    { data: clientUsers },
  ] = await Promise.all([
    db.from("clients").select("*").eq("id", id).single(),
    db
      .from("access_tokens")
      .select("*")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
    db.from("ad_accounts").select("*").eq("client_id", id),
    db.from("imobilead_links").select("*").eq("client_id", id).maybeSingle(),
    db.from("client_users").select("*").eq("client_id", id),
  ]);

  if (!client) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const generateToken = generateNewToken.bind(null, client.id);
  const addAccount = addAdAccount.bind(null, client.id);
  const setImobilead = setImobileadLink.bind(null, client.id);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg">{client.name}</h1>
          <p className="kpi-label">
            {client.gestor_slug}/{client.slug}
          </p>
        </div>
        <SyncNowButton clientId={client.id} />
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Links de acesso do cliente</h2>
          <form action={generateToken}>
            <button className="text-accent text-sm underline">+ Gerar novo link</button>
          </form>
        </div>
        {(tokens || []).map((t) => {
          const url = `${baseUrl}/${client.slug}?token=${t.token}`;
          const revoke = revokeToken.bind(null, t.id, client.id);
          return (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 text-sm border-t border-border pt-2"
            >
              <span className={`truncate ${t.revoked ? "line-through kpi-label" : ""}`}>{url}</span>
              <div className="flex items-center gap-3 shrink-0">
                {!t.revoked && <CopyLinkButton url={url} />}
                {!t.revoked && (
                  <a href={url} target="_blank" className="text-accent text-sm underline">
                    Abrir
                  </a>
                )}
                {!t.revoked && (
                  <form action={revoke}>
                    <button className="text-red-400 text-sm underline">Revogar</button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-medium">Login do cliente no portal</h2>
        <ClientLoginPanel
          clientId={client.id}
          logins={clientUsers || []}
          portalUrl={`${baseUrl}/portal/login`}
        />
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-medium">Contas de anúncio (Meta)</h2>
        {(adAccounts || []).map((a) => (
          <div key={a.id} className="kpi-label text-sm">
            {a.meta_account_id} {a.label ? `— ${a.label}` : ""}
          </div>
        ))}
        <form action={addAccount} className="flex gap-2 pt-2">
          <input
            name="meta_account_id"
            placeholder="act_123456789012345"
            className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm"
          />
          <input
            name="label"
            placeholder="rótulo (opcional)"
            className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm"
          />
          <button className="rounded-md bg-accent px-4 text-sm">Adicionar</button>
        </form>
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-medium">Login do Imobilead desse cliente</h2>
        <p className="kpi-label text-xs">
          Cada cliente tem seu próprio acesso no Imobilead — preencha com a credencial
          específica dele (não é compartilhada com os outros clientes).
        </p>
        <form action={setImobilead} className="space-y-2">
          <input
            name="imobilead_account_id"
            defaultValue={imobilead?.imobilead_account_id || ""}
            placeholder="ID da conta/empreendimento no Imobilead"
            className="w-full rounded-md bg-bg border border-border px-3 py-2 text-sm"
          />
          <input
            name="imobilead_api_key"
            placeholder="API key (se o Imobilead usar esse modelo)"
            className="w-full rounded-md bg-bg border border-border px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              name="imobilead_username"
              placeholder="Usuário (se for login/senha)"
              className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm"
            />
            <input
              name="imobilead_password"
              type="password"
              placeholder="Senha"
              className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm"
            />
          </div>
          <button className="rounded-md bg-accent px-4 py-2 text-sm">Salvar</button>
        </form>
        <p className="kpi-label text-xs">
          Vai sincronizar de verdade assim que eu ajustar os campos da API real do Imobilead.
        </p>
      </div>
    </div>
  );
}
