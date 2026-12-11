"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ExternalLink, LoaderCircle, Send, Zap } from "lucide-react";
import type { CapiState } from "@/lib/workspace";
import { removeCapi, saveCapiConfig, testCapi } from "@/lib/capiActions";
import { DEFAULT_STAGE_EVENTS } from "@/lib/capiDefaults";
import { STAGES } from "@/lib/leadsMock";
import { fieldCls } from "./LeadDrawer";
import { btn } from "./ui";
import { cn } from "@/lib/utils";

const EVENT_OPTIONS = ["Lead Inicial", "Em Atendimento", "Lead Qualificado", "Agendamento", "Visita Concluída", "Oportunidade de Venda", "Compra", "Lead Desqualificado"];
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

/**
 * API de Conversões da Meta: cada etapa do funil volta para a Meta como evento,
 * para os anúncios otimizarem para quem qualifica, agenda e compra.
 */
export function CapiCard({ ctx, capi }: { ctx: { clientId: string; token?: string }; capi: CapiState }) {
  const router = useRouter();
  const cfg = capi.config;
  const [open, setOpen] = useState(!cfg);
  const [form, setForm] = useState({
    pixel_id: cfg?.pixel_id || "",
    token: "",
    test_event_code: cfg?.test_event_code || "",
    enabled: cfg?.enabled ?? true,
    stage_events: cfg && Object.keys(cfg.stage_events).length ? cfg.stage_events : DEFAULT_STAGE_EVENTS,
  });
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const h = capi.health;
  const rate = h.total ? Math.round((h.ok / h.total) * 100) : null;
  const status = !cfg ? "off" : !cfg.enabled ? "paused" : h.errors && rate !== null && rate < 90 ? "warn" : "ok";

  // contagem por etapa, na ordem do funil
  const funnel = useMemo(
    () =>
      STAGES.map((s) => {
        const ev = form.stage_events[s.id];
        const row = h.byEvent.find((b) => b.event_name === ev);
        return { stage: s, ev, ok: row?.ok || 0, error: row?.error || 0 };
      }),
    [form.stage_events, h.byEvent],
  );
  const first = funnel.find((f) => f.ev)?.ok || 0;

  const run = (key: string, fn: () => Promise<string | void>) => {
    setBusy(key);
    setMsg(null);
    start(async () => {
      try {
        const t = await fn();
        if (t) setMsg({ tone: "ok", text: t });
        router.refresh();
      } catch (e: any) {
        setMsg({ tone: "err", text: e.message || "Algo deu errado." });
      } finally {
        setBusy(null);
      }
    });
  };

  if (!capi.ready) return null;

  return (
    <section className="glass min-w-0 rounded-[20px] p-5">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/[0.08]">
          <Zap className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[17px] font-semibold">API de Conversões da Meta</h2>
            {status === "ok" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[12px] text-emerald-300">
                <Check className="size-3" /> Ativa
              </span>
            )}
            {status === "warn" && <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[12px] text-amber-300">Com erros</span>}
            {status === "paused" && <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] text-p-muted">Pausada</span>}
            {status === "off" && <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] text-p-muted">Não configurada</span>}
          </div>
          <p className="mt-1 text-[14px] text-p-muted">
            Cada etapa do funil volta para a Meta como evento. Os anúncios passam a otimizar para quem qualifica, agenda e compra, não só para quem preenche o formulário.
          </p>
        </div>
      </div>

      {/* saúde */}
      {cfg && (
        <div className="mt-4 space-y-3">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Kpi k="Eventos (30 dias)" v={h.total.toLocaleString("pt-BR")} />
            <Kpi k="Taxa de sucesso" v={rate === null ? "—" : `${rate}%`} tone={rate === null ? undefined : rate >= 90 ? "ok" : "warn"} />
            <Kpi k="Últimas 24h" v={h.last_24h.toLocaleString("pt-BR")} />
            <Kpi k="Último evento" v={when(h.last_at)} />
          </dl>
          <div className="overflow-hidden rounded-2xl border border-white/[0.06]">
            {funnel
              .filter((f) => f.ev)
              .map((f) => (
                <div key={f.stage.id} className="flex min-w-0 items-center gap-3 border-b border-white/[0.06] px-4 py-2.5 last:border-0">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: f.stage.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px]">{f.ev}</div>
                    <div className="truncate text-[11px] text-p-subtle">Etapa: {f.stage.label}</div>
                  </div>
                  <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                    <div className="h-full rounded-full bg-white/70" style={{ width: `${first ? Math.min(100, (f.ok / first) * 100) : 0}%` }} />
                  </div>
                  <span className="w-10 shrink-0 text-right text-[14px] tabular-nums">{f.ok}</span>
                  {f.error > 0 && <span className="shrink-0 text-[11px] text-red-300">{f.error} erro{f.error > 1 ? "s" : ""}</span>}
                </div>
              ))}
          </div>
          {h.recentErrors.length > 0 && (
            <div className="rounded-2xl bg-red-500/[0.07] px-4 py-3 text-[13px] text-red-200">
              <div className="mb-1 font-medium">Erros recentes</div>
              {h.recentErrors.map((e, i) => (
                <div key={i} className="truncate text-red-200/80">
                  {e.event_name}: {e.error}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button onClick={() => setOpen((o) => !o)} className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-p-muted hover:text-p-fg">
        {cfg ? "Configurar" : "Configurar Pixel e eventos"} <ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-fg2">ID do Pixel / conjunto de dados</span>
              <input className={fieldCls} inputMode="numeric" placeholder="Ex.: 1885062302940390" value={form.pixel_id} onChange={(e) => setForm({ ...form, pixel_id: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-fg2">Token da API de Conversões</span>
              <input
                className={fieldCls}
                type="password"
                autoComplete="off"
                placeholder={cfg?.has_token ? "Deixe em branco para manter o atual" : "Gerado no Gerenciador de Eventos"}
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-p-fg2">Código de evento de teste (opcional)</span>
            <input className={fieldCls} placeholder="Ex.: TEST12345 — só enquanto estiver testando" value={form.test_event_code} onChange={(e) => setForm({ ...form, test_event_code: e.target.value })} />
          </label>

          <div>
            <div className="mb-2 text-[13px] text-p-fg2">Evento enviado em cada etapa</div>
            <div className="overflow-hidden rounded-2xl border border-white/[0.06]">
              {STAGES.map((s) => (
                <div key={s.id} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/[0.06] px-3 py-2.5 last:border-0">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="min-w-0 flex-1 truncate text-[14px]">{s.label}</span>
                  <select
                    aria-label={`Evento da etapa ${s.label}`}
                    value={form.stage_events[s.id] || ""}
                    onChange={(e) => setForm({ ...form, stage_events: { ...form.stage_events, [s.id]: e.target.value } })}
                    className="h-9 w-full shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-[13px] text-p-fg sm:w-[190px]"
                  >
                    <option value="">Não enviar</option>
                    {EVENT_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-p-subtle">
              Em "Compra" vai junto o valor do negócio. Leads de formulário da Meta são identificados pelo próprio id; os do site, por e-mail, telefone e clique do anúncio (fbclid).
            </p>
          </div>

          <label className="flex items-center gap-3 text-[14px]">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="size-4 accent-white" />
            Enviar eventos para a Meta
          </label>

          {msg && <p className={cn("rounded-xl px-3 py-2 text-[13px]", msg.tone === "ok" ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300")}>{msg.text}</p>}

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                run("save", async () => {
                  await saveCapiConfig(ctx, form);
                  setForm((f) => ({ ...f, token: "" }));
                  return "Configuração salva.";
                })
              }
              disabled={!!busy}
              className={btn.primary}
            >
              {busy === "save" ? <LoaderCircle className="size-5 animate-spin" /> : "Salvar"}
            </button>
            {cfg && (
              <button
                onClick={() =>
                  run("test", async () => {
                    const r = await testCapi(ctx);
                    if (!r.ok) throw new Error(`A Meta recusou: ${r.error}`);
                    return `A Meta recebeu ${r.received} evento de teste.${form.test_event_code ? " Confira em Eventos de teste no Gerenciador." : ""}`;
                  })
                }
                disabled={!!busy}
                className={btn.secondary}
              >
                {busy === "test" ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar teste
              </button>
            )}
            <a href="https://business.facebook.com/events_manager2" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 px-2 text-[13px] text-p-muted hover:text-p-fg">
              Gerenciador de Eventos <ExternalLink className="size-3.5" />
            </a>
            {cfg && (
              <button
                onClick={() => confirm("Remover a API de Conversões? Os eventos param de ir para a Meta.") && run("remove", () => removeCapi(ctx))}
                className="ml-auto h-11 px-2 text-[13px] text-red-300/80 hover:text-red-300"
              >
                Remover
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Kpi({ k, v, tone }: { k: string; v: string; tone?: "ok" | "warn" }) {
  return (
    <div className="min-w-0 rounded-xl bg-white/[0.03] px-3 py-2.5">
      <dt className="truncate text-[11px] text-p-subtle">{k}</dt>
      <dd className={cn("truncate text-[15px] font-medium tabular-nums", tone === "ok" && "text-emerald-300", tone === "warn" && "text-amber-300")}>{v}</dd>
    </div>
  );
}
