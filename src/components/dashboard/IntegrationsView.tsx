import { Check, ExternalLink } from "lucide-react";
import { SoonBadge } from "@/components/tl/ui";

type Account = { id: string; meta_account_id: string; label: string | null; created_at: string };

const SOON = [
  { n: "WhatsApp Business", d: "Conversas viram leads automaticamente" },
  { n: "Instagram Direct", d: "Mensagens do perfil no mesmo lugar" },
  { n: "Google Ads", d: "Pesquisa e Performance Max no painel" },
  { n: "Google Agenda", d: "Visitas e tarefas sincronizadas" },
  { n: "Portais imobiliários", d: "ZAP, VivaReal, OLX e Imobilead" },
  { n: "RD Station", d: "Automação de marketing" },
  { n: "Zapier / webhooks", d: "Conecte com mais de 6.000 apps" },
];

/** Integrações: contas da Meta conectadas (reais) + próximas integrações. */
export function IntegrationsView({ accounts, lastSync }: { accounts: Account[]; lastSync?: string }) {
  const syncLabel = lastSync ? new Date(`${lastSync}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : null;
  return (
    <div className="space-y-6">
      <section className="glass rounded-[20px] p-5">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[18px] font-bold text-black">M</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold">Meta Ads</h2>
              {accounts.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[12px] text-emerald-300">
                  <Check className="size-3" /> Conectado
                </span>
              ) : (
                <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] text-p-muted">Não conectado</span>
              )}
            </div>
            <p className="mt-1 text-[14px] text-p-muted">
              Campanhas, investimento e leads (formulários e conversas iniciadas).
              {syncLabel ? ` Última atualização: ${syncLabel}.` : ""}
            </p>
          </div>
        </div>
        {accounts.length > 0 ? (
          <ul className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06]">
            {accounts.map((a) => {
              const id = a.meta_account_id.replace(/^act_/, "");
              return (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px]">{a.label || "Conta de anúncios"}</div>
                    <div className="text-[13px] tabular-nums text-p-muted">ID {id}</div>
                  </div>
                  <a
                    href={`https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 text-[13px] hover:bg-white/[0.08]"
                  >
                    Gerenciador <ExternalLink className="size-3.5" />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-white/[0.03] px-4 py-3 text-[14px] text-p-muted">A conexão com a Meta é feita pela sua agência. Fale com ela pra ligar sua conta de anúncios.</p>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-[12px] font-medium uppercase tracking-[0.06em] text-p-subtle">Próximas integrações</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SOON.map((a) => (
            <div key={a.n} className="glass flex items-start gap-3 rounded-[20px] p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[14px] font-semibold">{a.n[0]}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-medium">{a.n}</span>
                </div>
                <div className="text-[13px] text-p-muted">{a.d}</div>
                <SoonBadge className="mt-2" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
