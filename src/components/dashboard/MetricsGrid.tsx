"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Info, LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import type { DashboardSummary } from "@/types";
import { DEFAULT_METRICS, METRICS, formatMetric } from "@/lib/metricCatalog";
import { saveDashboardMetrics } from "@/lib/workspaceActions";
import { cn } from "@/lib/utils";

/** Cartões de métricas escolhidas pelo cliente + folha "Personalizar painel". */
export function MetricsGrid({
  clientId,
  token,
  summary,
  crmLeads,
  selected,
}: {
  clientId: string;
  token?: string;
  summary: DashboardSummary;
  crmLeads: number;
  selected: string[] | null;
}) {
  const [open, setOpen] = useState(false);
  const keys = selected?.length ? selected : DEFAULT_METRICS;
  const defs = keys.map((k) => METRICS.find((m) => m.key === k)).filter(Boolean) as typeof METRICS;

  return (
    <section className="space-y-3">
      <div className="flex items-center">
        <h2 className="flex-1 text-[15px] font-semibold">Indicadores</h2>
        <button onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 text-[13px] text-p-fg2 hover:bg-white/[0.08]">
          <SlidersHorizontal className="size-3.5" /> Personalizar
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {defs.map((m) => (
          <div key={m.key} className="glass min-w-0 rounded-[20px] px-4 py-4 md:px-5" title={m.help}>
            <div className="flex items-center gap-1.5 text-[13px] text-p-muted">
              <span className="truncate">{m.label}</span>
              {m.group === "Resultado" && <span className="rounded-full bg-white/[0.06] px-1.5 py-px text-[10px] text-p-subtle">CRM × Meta</span>}
            </div>
            <div className="mt-2 truncate text-[24px] font-semibold tabular-nums tracking-[-0.02em] md:text-[26px]">
              {formatMetric(m.compute(summary, crmLeads), m.format)}
            </div>
          </div>
        ))}
      </div>
      {open && <CustomizeSheet clientId={clientId} token={token} initial={keys} onClose={() => setOpen(false)} />}
    </section>
  );
}

function CustomizeSheet({ clientId, token, initial, onClose }: { clientId: string; token?: string; initial: string[]; onClose: () => void }) {
  const router = useRouter();
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [chosen, setChosen] = useState<string[]>(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const groups = ["Meta Ads", "CRM", "Resultado"] as const;

  const toggle = (k: string) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const save = () =>
    start(async () => {
      setError(null);
      try {
        await saveDashboardMetrics(ctx, chosen);
        router.refresh();
        onClose();
      } catch (e: any) {
        setError(e.message || "Não foi possível salvar.");
      }
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label="Personalizar painel">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[88dvh] w-full max-w-[560px] animate-[sheet-up_.22s_ease-out] flex-col rounded-t-[28px] border border-white/[0.08] bg-[#0E0E0E] md:rounded-[28px]">
        <div className="flex items-center px-5 pb-3 pt-5">
          <div className="flex-1">
            <h2 className="text-[17px] font-semibold">Personalizar painel</h2>
            <p className="text-[13px] text-p-muted">{chosen.length} métrica(s) · aparecem na ordem em que você escolhe</p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-4">
          {groups.map((g) => (
            <section key={g}>
              <h3 className="mb-2 text-[12px] font-medium uppercase tracking-[0.06em] text-p-subtle">{g === "Resultado" ? "Resultado (CRM × Meta)" : g}</h3>
              <div className="glass divide-y divide-white/[0.06] overflow-hidden rounded-[18px]">
                {METRICS.filter((m) => m.group === g).map((m) => {
                  const on = chosen.includes(m.key);
                  const pos = chosen.indexOf(m.key) + 1;
                  return (
                    <button key={m.key} onClick={() => toggle(m.key)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.03]">
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums", on ? "bg-white text-black" : "ring-[1.5px] ring-white/25")}>
                        {on ? pos : ""}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px]">{m.label}</span>
                        <span className="flex items-center gap-1 text-[12px] text-p-muted">
                          <Info className="size-3" /> {m.help}
                        </span>
                      </span>
                      {on && <Check className="size-4 text-p-muted" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        {error && <p className="mx-5 mb-2 rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}
        <div className="flex gap-2 border-t border-white/[0.06] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">
          <button onClick={() => setChosen(DEFAULT_METRICS)} className="h-11 rounded-full px-4 text-[14px] text-p-muted hover:text-p-fg">
            Restaurar padrão
          </button>
          <button onClick={save} disabled={pending || !chosen.length} className="ml-auto inline-flex h-11 min-w-[120px] items-center justify-center rounded-full bg-white px-6 text-[15px] font-semibold text-black disabled:opacity-50">
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
