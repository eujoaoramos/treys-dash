"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ExternalLink, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import type { MetaIntegration } from "@/lib/workspace";
import { checkPage, getPageForms, savePageConfig, syncPageLeads, type FormInfo } from "@/lib/metaActions";
import { fieldCls } from "./LeadDrawer";
import { Sheet, btn } from "./ui";
import { cn } from "@/lib/utils";

type Page = MetaIntegration["pages"][number];

const TARGETS = [
  { id: "auto", label: "Automático" },
  { id: "name", label: "Nome" },
  { id: "phone", label: "Telefone" },
  { id: "email", label: "E-mail" },
  { id: "product", label: "Produto" },
  { id: "note", label: "Anotação" },
  { id: "ignore", label: "Ignorar" },
];

/** O que o "Automático" faz com cada pergunta padrão da Meta. */
const AUTO_LABEL: Record<string, string> = {
  full_name: "Nome",
  first_name: "Nome",
  last_name: "Nome",
  nome: "Nome",
  phone_number: "Telefone",
  telefone: "Telefone",
  whatsapp: "Telefone",
  whatsapp_number: "Telefone",
  numero_de_whatsapp: "Telefone",
  celular: "Telefone",
  email: "E-mail",
};
const autoOf = (key: string) => AUTO_LABEL[key.toLowerCase()] || "Anotação";

export type PageHealth = { label: string; tone: "ok" | "warn" | "off" | "bad"; detail?: string };

export function pageHealth(p: Page): PageHealth {
  if (!p.has_token) return { label: "Sem permissão", tone: "bad", detail: "A conta conectada não administra esta página." };
  if (!p.subscribed) return { label: "Desligada", tone: "off" };
  if (p.last_error) return { label: "Atenção", tone: "warn", detail: p.last_error };
  return { label: "Saudável", tone: "ok" };
}

export function HealthChip({ h }: { h: PageHealth }) {
  const cls = { ok: "bg-emerald-500/10 text-emerald-300", warn: "bg-amber-500/10 text-amber-300", off: "bg-white/[0.06] text-p-muted", bad: "bg-red-500/10 text-red-300" }[h.tone];
  return <span className={cn("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium", cls)}>{h.label}</span>;
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

/** Configuração de uma página: responsável, produto, mapeamento das perguntas, sincronização e saúde. */
export function MetaPageSheet({
  ctx,
  page,
  responsaveis,
  products,
  onClose,
}: {
  ctx: { clientId: string; token?: string };
  page: Page;
  responsaveis: string[];
  products: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [forms, setForms] = useState<FormInfo[] | null>(null);
  const [formsError, setFormsError] = useState<string | null>(null);
  const [form, setForm] = useState({ responsavel: page.responsavel || "", product: page.product || "", field_map: { ...page.field_map } });
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const health = pageHealth(page);

  useEffect(() => {
    if (!page.has_token) return;
    getPageForms(ctx, page.id)
      .then(setForms)
      .catch((e) => setFormsError(e.message));
  }, [ctx, page.id, page.has_token]);

  // perguntas: as dos formulários da página + as que já chegaram em leads
  const questions = useMemo(() => {
    const m = new Map<string, string>();
    (forms || []).forEach((f) => f.questions.forEach((q) => m.set(q.key, q.label)));
    page.seen_fields.forEach((k) => m.has(k) || m.set(k, k.replace(/_/g, " ")));
    return Array.from(m, ([key, label]) => ({ key, label }));
  }, [forms, page.seen_fields]);

  const run = (key: string, fn: () => Promise<string | void>) => {
    setBusy(key);
    setMsg(null);
    start(async () => {
      try {
        const text = await fn();
        if (text) setMsg({ tone: "ok", text });
        router.refresh();
      } catch (e: any) {
        setMsg({ tone: "err", text: e.message || "Algo deu errado." });
      } finally {
        setBusy(null);
      }
    });
  };

  const save = () =>
    run("save", async () => {
      await savePageConfig(ctx, page.id, form);
      onClose();
    });

  return (
    <Sheet
      title={page.name || "Página"}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="h-11 rounded-full px-2 text-[14px] text-p-muted hover:text-p-fg">
            Cancelar
          </button>
          <button onClick={save} disabled={busy === "save"} className={cn(btn.primary, "ml-auto min-w-[120px]")}>
            {busy === "save" ? <LoaderCircle className="size-5 animate-spin" /> : "Salvar"}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* saúde */}
        <section className="glass rounded-[18px] p-4">
          <div className="flex items-center gap-2">
            <HealthChip h={health} />
            <span className="min-w-0 flex-1 truncate text-[13px] text-p-muted">ID {page.page_id}</span>
          </div>
          {health.detail && <p className="mt-2 text-[13px] leading-snug text-amber-200/90">{health.detail}</p>}
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/[0.03] px-2 py-2">
              <dt className="text-[11px] text-p-subtle">Leads</dt>
              <dd className="text-[16px] font-semibold tabular-nums">{page.leads_count}</dd>
            </div>
            <div className="rounded-xl bg-white/[0.03] px-2 py-2">
              <dt className="text-[11px] text-p-subtle">Último</dt>
              <dd className="truncate text-[12px] tabular-nums">{when(page.last_lead_at)}</dd>
            </div>
            <div className="rounded-xl bg-white/[0.03] px-2 py-2">
              <dt className="text-[11px] text-p-subtle">Verificada</dt>
              <dd className="truncate text-[12px] tabular-nums">{when(page.checked_at)}</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => run("check", async () => ((await checkPage(ctx, page.id)).ok ? "Conexão funcionando." : "A página não está recebendo leads. Ligue de novo."))}
              disabled={!page.has_token || !!busy}
              className={btn.smSecondary}
            >
              {busy === "check" ? <LoaderCircle className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />} Verificar
            </button>
            <button
              onClick={() =>
                run("sync", async () => {
                  const r = await syncPageLeads(ctx, page.id, 7);
                  return r.novos ? `${r.novos} lead${r.novos > 1 ? "s" : ""} novo${r.novos > 1 ? "s" : ""} (de ${r.total} nos últimos 7 dias).` : `Nada novo: os ${r.total} leads dos últimos 7 dias já estão no CRM.`;
                })
              }
              disabled={!page.has_token || !!busy}
              className={btn.smSecondary}
            >
              {busy === "sync" ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />} Buscar últimos 7 dias
            </button>
            <a href="https://developers.facebook.com/tools/lead-ads-testing" target="_blank" rel="noreferrer" className={btn.smSecondary}>
              Lead de teste <ExternalLink className="size-3.5" />
            </a>
          </div>
          {msg && <p className={cn("mt-3 rounded-xl px-3 py-2 text-[13px]", msg.tone === "ok" ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300")}>{msg.text}</p>}
        </section>

        {/* distribuição */}
        <section className="space-y-3">
          <h3 className="text-[13px] font-medium text-p-muted">Quando chegar um lead desta página</h3>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-p-fg2">Responsável</span>
            <input list="tl-resp" className={fieldCls} placeholder="Ninguém (fica sem atendimento)" value={form.responsavel} onChange={(e) => setForm({ ...form, responsavel: e.target.value })} />
            <datalist id="tl-resp">{responsaveis.map((r) => <option key={r} value={r} />)}</datalist>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-p-fg2">Produto / empreendimento</span>
            <input list="tl-prod" className={fieldCls} placeholder="Opcional — ex.: Residencial Andri" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
            <datalist id="tl-prod">{products.map((r) => <option key={r} value={r} />)}</datalist>
          </label>
        </section>

        {/* mapeamento */}
        <section>
          <h3 className="text-[13px] font-medium text-p-muted">Perguntas do formulário</h3>
          <p className="mt-1 text-[12px] leading-relaxed text-p-subtle">
            Escolha onde cada resposta entra no CRM. No automático, nome, telefone e e-mail são reconhecidos e o resto vira anotação no lead.
          </p>
          {forms && forms.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {forms.map((f) => (
                <span key={f.id} className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-white/[0.05] px-3 py-1 text-[12px] text-p-fg2">
                  <span className={cn("size-1.5 shrink-0 rounded-full", f.status === "ACTIVE" ? "bg-[#30D158]" : "bg-white/30")} />
                  <span className="truncate">{f.name}</span>
                </span>
              ))}
            </div>
          )}
          <div className="mt-3 overflow-hidden rounded-[18px] border border-white/[0.06]">
            {questions.length === 0 &&
              (!forms && !formsError && page.has_token ? (
                <p className="flex items-center gap-2 px-4 py-4 text-[13px] text-p-subtle">
                  <LoaderCircle className="size-4 animate-spin" /> Lendo os formulários na Meta…
                </p>
              ) : (
                <p className="px-4 py-4 text-[13px] text-p-subtle">{formsError || "Nenhum formulário encontrado. Envie um lead de teste e as perguntas aparecem aqui."}</p>
              ))}
            {formsError && questions.length > 0 && <p className="px-4 pt-3 text-[12px] text-p-subtle">{formsError}</p>}
            <ul className="divide-y divide-white/[0.06]">
              {questions.map((q) => {
                const v = form.field_map[q.key] || "auto";
                return (
                  <li key={q.key} className="flex min-w-0 items-center gap-2 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px]">{q.label}</div>
                      <div className="truncate text-[11px] text-p-subtle">{q.key}</div>
                    </div>
                    <ArrowRight className="size-3.5 shrink-0 text-p-subtle" />
                    <select
                      aria-label={`Destino de ${q.label}`}
                      value={v}
                      onChange={(e) => setForm({ ...form, field_map: { ...form.field_map, [q.key]: e.target.value } })}
                      className="h-9 w-[150px] shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-[13px] text-p-fg"
                    >
                      {TARGETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id === "auto" ? `Auto: ${autoOf(q.key)}` : t.label}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
    </Sheet>
  );
}
