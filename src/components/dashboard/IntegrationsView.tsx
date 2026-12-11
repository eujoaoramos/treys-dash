"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Copy, ExternalLink, Globe, LoaderCircle, LogOut, RefreshCw, SlidersHorizontal } from "lucide-react";
import { SoonBadge } from "@/components/tl/ui";
import type { MetaIntegration } from "@/lib/workspace";
import { disconnectMeta, setAdAccount, setPageLeads } from "@/lib/metaActions";
import { btn } from "./ui";
import { HealthChip, MetaPageSheet, pageHealth } from "./MetaPageSheet";
import { CapiCard } from "./CapiCard";
import type { CapiState } from "@/lib/workspace";
import { cn } from "@/lib/utils";

type Account = { id: string; meta_account_id: string; label: string | null; created_at: string };

const SOON = [
  { n: "WhatsApp Business", d: "Conversas viram leads, com a campanha de origem" },
  { n: "Instagram Direct", d: "Mensagens do perfil no mesmo lugar" },
  { n: "Google Ads", d: "Pesquisa e Performance Max no painel" },
  { n: "RD Station", d: "Automação de marketing" },
  { n: "Zapier / webhooks", d: "Conecte com mais de 6.000 apps" },
];

function Switch({ on, busy, disabled, onChange, label }: { on: boolean; busy?: boolean; disabled?: boolean; onChange: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled || busy}
      onClick={onChange}
      className={cn("relative h-[30px] w-[50px] shrink-0 rounded-full transition disabled:opacity-40", on ? "bg-[#30D158]" : "bg-white/[0.14]")}
    >
      <span className={cn("absolute top-[2px] grid size-[26px] place-items-center rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-[2px]")}>
        {busy && <LoaderCircle className="size-3.5 animate-spin text-black/60" />}
      </span>
    </button>
  );
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Integrações: conexão da Meta do próprio cliente, leads do site e próximas integrações. */
export function IntegrationsView({
  clientId,
  token,
  accounts,
  lastSync,
  meta,
  returnPath,
  responsaveis = [],
  products = [],
  capi,
}: {
  clientId: string;
  token?: string;
  accounts: Account[];
  lastSync?: string;
  meta: MetaIntegration;
  returnPath: string;
  responsaveis?: string[];
  products?: string[];
  capi?: CapiState;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(sp.get("meta_error"));
  const [, start] = useTransition();
  const [configuring, setConfiguring] = useState<string | null>(null);
  const justConnected = sp.get("meta") === "connected";

  const connectHref = `/api/meta/connect?${new URLSearchParams({ client: clientId, ...(token ? { token } : {}), return: returnPath })}`;
  const syncLabel = lastSync ? new Date(`${lastSync}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : null;
  const conn = meta.connection;
  const connAccountIds = new Set((conn?.ad_accounts || []).map((a) => a.id));
  const agencyAccounts = accounts.filter((a) => !connAccountIds.has(a.meta_account_id));

  const run = (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    start(async () => {
      try {
        await fn();
        router.refresh();
      } catch (e: any) {
        setError(e.message || "Algo deu errado.");
      } finally {
        setBusy(null);
      }
    });
  };

  return (
    <div className="min-w-0 space-y-6">
      {justConnected && !error && (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-4 py-3 text-[14px] text-emerald-300">
          <Check className="size-4 shrink-0" /> Conta da Meta conectada. Agora escolha as páginas e as contas de anúncio.
        </p>
      )}
      {error && <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}

      {/* ---------------- META ---------------- */}
      <section className="glass min-w-0 rounded-[20px] p-5">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[22px] font-bold text-black">f</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold">Meta · Facebook e Instagram</h2>
              {conn?.status === "connected" || accounts.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[12px] text-emerald-300">
                  <Check className="size-3" /> Conectado
                </span>
              ) : (
                <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] text-p-muted">Não conectado</span>
              )}
            </div>
            <p className="mt-1 text-[14px] text-p-muted">
              Leads dos formulários chegam direto no CRM, com a campanha e o anúncio de origem. Investimento e resultados aparecem no painel.
              {syncLabel ? ` Métricas atualizadas em ${syncLabel}.` : ""}
            </p>
          </div>
        </div>

        {/* conexão */}
        {conn ? (
          <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2 rounded-2xl bg-white/[0.03] px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px]">{conn.name || "Conta da Meta"}</div>
              <div className="truncate text-[13px] text-p-muted">
                {conn.status === "connected" ? "Conectado" : "Conexão revogada — conecte de novo"}
                {conn.business_id ? ` · Portfólio ${conn.business_id}` : ""} · desde {shortDate(conn.updated_at)}
              </div>
            </div>
            <a href={connectHref} className={btn.smSecondary}>
              <RefreshCw className="size-3.5" /> Reconectar
            </a>
            <button
              onClick={() => confirm("Desconectar a Meta? Os leads dos formulários param de chegar.") && run("disconnect", () => disconnectMeta(ctx))}
              disabled={busy === "disconnect"}
              className={cn(btn.smSecondary, "text-red-300")}
            >
              {busy === "disconnect" ? <LoaderCircle className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />} Desconectar
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white/[0.03] p-4">
            <p className="text-[14px] text-p-fg2">Entre com o Facebook e escolha o seu portfólio (BM), as páginas e as contas de anúncio que o TrueLead® pode usar.</p>
            {meta.enabled && meta.ready ? (
              <a href={connectHref} className={cn(btn.primary, "mt-3 w-full bg-[#1877F2] text-white sm:w-auto")}>
                <span className="text-[17px] font-bold">f</span> Conectar com Facebook
              </a>
            ) : (
              <>
                <button disabled className={cn(btn.primary, "mt-3 w-full sm:w-auto")}>
                  Conectar com Facebook
                </button>
                <p className="mt-2 text-[12px] text-p-subtle">Disponível assim que o app TrueLead® for aprovado pela Meta.</p>
              </>
            )}
          </div>
        )}

        {/* páginas → leads */}
        {conn && (
          <div className="mt-5">
            <h3 className="mb-2 text-[13px] font-medium text-p-muted">Páginas · receber leads dos formulários</h3>
            {meta.pages.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] px-4 py-3 text-[14px] text-p-subtle">Nenhuma página liberada. Reconecte e marque as páginas da empresa.</p>
            ) : (
              <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06]">
                {meta.pages.map((p) => (
                  <li key={p.id} className="flex min-w-0 items-center gap-3 px-4 py-3">
                    {p.picture_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.picture_url} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[13px]">{(p.name || "P")[0]}</span>
                    )}
                    <button onClick={() => setConfiguring(p.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-[15px]">{p.name || p.page_id}</span>
                        <HealthChip h={pageHealth(p)} />
                      </div>
                      <div className="truncate text-[12px] text-p-muted">
                        {[
                          p.responsavel ? `→ ${p.responsavel}` : null,
                          p.leads_count ? `${p.leads_count} lead${p.leads_count > 1 ? "s" : ""}` : null,
                          p.last_lead_at ? `último em ${shortDate(p.last_lead_at)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || (p.subscribed ? "Aguardando o primeiro lead" : "Toque para configurar")}
                      </div>
                    </button>
                    <button onClick={() => setConfiguring(p.id)} aria-label={`Configurar ${p.name}`} className={cn(btn.icon, "size-9")}>
                      <SlidersHorizontal className="size-4" />
                    </button>
                    <Switch label={`Receber leads de ${p.name}`} on={p.subscribed} busy={busy === p.id} disabled={!p.has_token} onChange={() => run(p.id, () => setPageLeads(ctx, p.id, !p.subscribed))} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* contas de anúncio → métricas */}
        {(conn || agencyAccounts.length > 0) && (
          <div className="mt-5">
            <h3 className="mb-2 text-[13px] font-medium text-p-muted">Contas de anúncio · métricas no painel</h3>
            <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06]">
              {(conn?.ad_accounts || []).map((a) => {
                const on = meta.enabledAccounts.includes(a.id);
                return (
                  <li key={a.id} className="flex min-w-0 items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px]">{a.name}</div>
                      <div className="truncate text-[12px] tabular-nums text-p-muted">
                        ID {a.account_id} · {a.currency}
                        {a.status !== 1 ? " · inativa" : ""}
                      </div>
                    </div>
                    <Switch label={`Usar ${a.name}`} on={on} busy={busy === a.id} onChange={() => run(a.id, () => setAdAccount(ctx, a.id, !on))} />
                  </li>
                );
              })}
              {agencyAccounts.map((a) => {
                const id = a.meta_account_id.replace(/^act_/, "");
                return (
                  <li key={a.id} className="flex min-w-0 items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px]">{a.label || "Conta de anúncios"}</div>
                      <div className="truncate text-[12px] tabular-nums text-p-muted">ID {id} · ligada pela agência</div>
                    </div>
                    <a href={`https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${id}`} target="_blank" rel="noreferrer" className={btn.smSecondary}>
                      Gerenciador <ExternalLink className="size-3.5" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {conn && meta.pages.some((p) => p.subscribed) && (
          <a href="https://developers.facebook.com/tools/lead-ads-testing" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-p-muted hover:text-p-fg">
            Enviar um lead de teste pela ferramenta da Meta <ExternalLink className="size-3.5" />
          </a>
        )}
      </section>

      {configuring && meta.pages.find((p) => p.id === configuring) && (
        <MetaPageSheet ctx={ctx} page={meta.pages.find((p) => p.id === configuring)!} responsaveis={responsaveis} products={products} onClose={() => setConfiguring(null)} />
      )}

      {capi && <CapiCard ctx={ctx} capi={capi} />}

      {/* ---------------- SITE ---------------- */}
      <SiteCard endpoint={meta.ready ? meta.siteEndpoint : null} ready={meta.ready} />

      <section>
        <h3 className="mb-3 text-[12px] font-medium uppercase tracking-[0.06em] text-p-subtle">Próximas integrações</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SOON.map((a) => (
            <div key={a.n} className="glass flex min-w-0 items-start gap-3 rounded-[20px] p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[14px] font-semibold">{a.n[0]}</span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{a.n}</span>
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

function SiteCard({ endpoint, ready }: { endpoint: string | null; ready: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  };

  const snippet = endpoint
    ? `<form id="truelead-form">
  <input name="name" placeholder="Nome" required>
  <input name="phone" placeholder="WhatsApp" required>
  <input name="email" type="email" placeholder="E-mail">
  <input name="website" style="display:none" tabindex="-1" autocomplete="off">
  <button type="submit">Quero receber contato</button>
</form>
<script>
(function () {
  var f = document.getElementById("truelead-form");
  var q = new URLSearchParams(location.search);
  ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","fbclid","gclid"].forEach(function (k) {
    var v = q.get(k) || sessionStorage.getItem("tl_" + k);
    if (q.get(k)) sessionStorage.setItem("tl_" + k, q.get(k));
    if (v) { var i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = v; f.appendChild(i); }
  });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(f)); data.page = location.href;
    fetch("${endpoint}", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })
      .then(function () { f.innerHTML = "<p>Recebemos seu contato!</p>"; });
  });
})();
</script>`
    : "";

  return (
    <section className="glass min-w-0 rounded-[20px] p-5">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/[0.08]">
          <Globe className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[17px] font-semibold">Site e landing pages</h2>
            {endpoint && ready && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[12px] text-emerald-300">
                <Check className="size-3" /> Pronto
              </span>
            )}
          </div>
          <p className="mt-1 text-[14px] text-p-muted">
            Formulários do seu site criam o lead no CRM com a origem: UTM, campanha da Meta (fbclid) ou do Google (gclid).
          </p>
        </div>
      </div>
      {endpoint ? (
        <>
          <div className="mt-4 flex min-w-0 items-center gap-2 rounded-2xl bg-white/[0.03] py-2 pl-4 pr-2">
            <code className="min-w-0 flex-1 truncate text-[13px] text-p-fg2">{endpoint}</code>
            <button onClick={() => copy("url", endpoint)} className={btn.smSecondary}>
              {copied === "url" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied === "url" ? "Copiado" : "Copiar"}
            </button>
          </div>
          <button onClick={() => setOpen((o) => !o)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-p-muted hover:text-p-fg">
            Código pronto para colar no site <ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
          </button>
          {open && (
            <div className="mt-2 min-w-0">
              <pre className="max-h-72 overflow-auto rounded-2xl bg-black/40 p-4 text-[12px] leading-relaxed text-p-fg2">{snippet}</pre>
              <button onClick={() => copy("code", snippet)} className={cn(btn.smSecondary, "mt-2")}>
                {copied === "code" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied === "code" ? "Copiado" : "Copiar código"}
              </button>
              <p className="mt-2 text-[12px] leading-relaxed text-p-subtle">
                Nos anúncios, use UTMs no link (ex.: <code>?utm_source=facebook&amp;utm_campaign={"{{campaign.id}}"}</code>) para o lead ser ligado à campanha certa.
              </p>
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-[13px] text-p-subtle">Indisponível no momento.</p>
      )}
    </section>
  );
}
