import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatCNPJ, formatCPF, formatPhone } from "@/lib/documents";
import { approveAccessRequest, rejectAccessRequest, reopenAccessRequest } from "./actions";

export const dynamic = "force-dynamic";

type Tab = "pending" | "approved" | "rejected";
const TABS: { id: Tab; label: string }[] = [
  { id: "pending", label: "Em análise" },
  { id: "approved", label: "Aprovados" },
  { id: "rejected", label: "Recusados" },
];

const ROLE_LABEL: Record<string, string> = {
  dono: "Dono(a) / sócio(a)",
  diretor: "Diretor(a)",
  marketing: "Marketing",
  vendas: "Gestor(a) de vendas",
  corretor: "Corretor(a) / vendedor(a)",
  outro: "Outro",
};
const GOAL_LABEL: Record<string, string> = {
  campanhas: "acompanhar campanhas",
  leads: "organizar leads",
  whatsapp: "atender pelo WhatsApp",
  funil: "controlar o funil",
  relatorios: "relatórios",
  automacoes: "automatizar follow-ups",
};
const CRM_LABEL: Record<string, string> = { nenhum: "Não usa", planilha: "Planilha", "outro-crm": "Outro CRM" };

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function AccessRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const tab: Tab = status === "approved" || status === "rejected" ? status : "pending";
  const db = supabaseAdmin();

  const [{ data: requests, error }, { data: clients }, { data: counts }] = await Promise.all([
    db.from("access_requests").select("*, clients(name, slug)").eq("status", tab).order("created_at", { ascending: false }),
    db.from("clients").select("id, name").order("name"),
    db.from("access_requests").select("status"),
  ]);
  const countOf = (s: Tab) => (counts || []).filter((r) => r.status === s).length;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-lg">Solicitações de acesso</h1>
        <p className="kpi-label mt-1">
          Quem cria conta no portal só entra depois de aprovado aqui. Aprovar liga o login a um cliente.
        </p>
      </div>

      <nav className="flex gap-2 text-sm">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "pending" ? "/admin/solicitacoes" : `/admin/solicitacoes?status=${t.id}`}
            className={`rounded-md px-3 py-1.5 ${tab === t.id ? "bg-accent text-white" : "border border-border kpi-label"}`}
          >
            {t.label} ({countOf(t.id)})
          </Link>
        ))}
      </nav>

      {error && (
        <div className="card text-sm text-red-400">
          Não consegui ler as solicitações: {error.message}. Rode a migração{" "}
          <code>supabase/migration_access_requests.sql</code> no SQL Editor do Supabase.
        </div>
      )}

      {(requests || []).length === 0 && !error && (
        <div className="card kpi-label text-sm">Nenhuma solicitação aqui.</div>
      )}

      {(requests || []).map((r: any) => {
        const approve = approveAccessRequest.bind(null, r.id);
        const reject = rejectAccessRequest.bind(null, r.id);
        const reopen = reopenAccessRequest.bind(null, r.id);
        const doc = r.document ? (r.person_type === "pj" ? formatCNPJ(r.document) : formatCPF(r.document)) : null;
        const suggested = r.trade_name || r.company_name;
        return (
          <div key={r.id} className="card space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-base font-medium">{suggested}</div>
                {r.trade_name && <div className="kpi-label">{r.company_name}</div>}
              </div>
              <span className="kpi-label text-xs">{dateFmt(r.created_at)}</span>
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {doc && <Info label={r.person_type === "pj" ? "CNPJ" : "CPF"} value={doc} />}
              <Info label="Responsável" value={[r.name, r.role && ROLE_LABEL[r.role]].filter(Boolean).join(" · ")} />
              <Info label="E-mail" value={r.email} />
              <Info
                label="WhatsApp"
                value={
                  r.phone ? (
                    <a className="text-accent" href={`https://wa.me/55${r.phone}`} target="_blank">
                      {formatPhone(r.phone)}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
              <Info label="Segmento" value={r.segment || "—"} />
              <Info label="Equipe" value={r.company_size ? `${r.company_size} pessoa(s)` : "—"} />
              <Info label="Quer resolver" value={(r.goals || []).map((g: string) => GOAL_LABEL[g] || g).join(", ") || "—"} />
              <Info label="CRM atual" value={CRM_LABEL[r.current_crm] || "—"} />
              <Info
                label="Cadastro"
                value={`${r.auth_method === "google" ? "Google" : "E-mail"}${r.accepted_terms_at ? " · aceitou os termos" : ""}${r.marketing_opt_in ? " · aceita novidades" : ""}`}
              />
              {r.clients && (
                <Info
                  label="Cliente ligado"
                  value={
                    <Link className="text-accent" href={`/admin/clients/${r.client_id}`}>
                      {r.clients.name}
                    </Link>
                  }
                />
              )}
              {r.review_note && <Info label="Motivo da recusa" value={r.review_note} />}
            </dl>

            {tab === "pending" && (
              <div className="grid gap-4 border-t border-border pt-4 md:grid-cols-[1fr_auto]">
                <form action={approve} className="space-y-3">
                  <div className="text-sm font-medium">Aprovar</div>
                  <select
                    name="client_id"
                    defaultValue="new"
                    className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm"
                  >
                    <option value="new">Criar cliente novo com os dados acima</option>
                    {(clients || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Ligar a um cliente existente: {c.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      name="client_name"
                      defaultValue={suggested}
                      placeholder="Nome do cliente"
                      className="rounded-md border border-border bg-bg px-3 py-2 text-sm"
                    />
                    <input
                      name="client_slug"
                      placeholder="link (opcional, ex.: minha-empresa)"
                      className="rounded-md border border-border bg-bg px-3 py-2 text-sm"
                    />
                  </div>
                  <p className="kpi-label text-xs">Nome e link só valem para “cliente novo”.</p>
                  <button className="rounded-md bg-accent px-4 py-2 text-sm">Aprovar acesso</button>
                </form>

                <form action={reject} className="space-y-3 md:w-64">
                  <div className="text-sm font-medium">Recusar</div>
                  <textarea
                    name="note"
                    rows={3}
                    placeholder="Motivo (opcional, aparece pro usuário)"
                    className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm"
                  />
                  <button className="rounded-md border border-red-400/40 px-4 py-2 text-sm text-red-400">
                    Recusar
                  </button>
                </form>
              </div>
            )}

            {tab === "rejected" && (
              <form action={reopen} className="border-t border-border pt-4">
                <button className="text-sm text-accent underline">Voltar pra análise</button>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="kpi-label text-xs">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
