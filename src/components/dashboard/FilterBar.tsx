"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { syncClientNow } from "@/lib/dashboardActions";
import { LEAD_CHANNELS } from "@/lib/leadSources";
import type { CampaignOption } from "@/types";
import { NavIcon } from "./NavIcon";

export function FilterBar({
  since,
  until,
  objective,
  campaign = "",
  channel = "",
  campaigns = [],
  view,
  objectives,
  clientId,
  basePath,
  token,
}: {
  since: string;
  until: string;
  objective: string;
  campaign?: string;
  channel?: string;
  campaigns?: CampaignOption[];
  view: string;
  objectives: { value: string; label: string }[];
  clientId: string;
  token?: string;
  basePath: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  async function handleSync() {
    setSyncing(true);
    setSyncMsg(null);
    try {
      await syncClientNow({ clientId, token });
      setSyncMsg("Dados atualizados agora.");
      router.refresh();
    } catch (e: any) {
      setSyncMsg(`Erro ao atualizar: ${e.message || "tente de novo"}`);
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(null), 5000);
    }
  }

  function updateParams(patch: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  const activeCount = [objective, campaign, channel].filter(Boolean).length;
  const selectCls =
    "h-11 w-full rounded-full border border-p-line bg-p-surface px-3 text-sm text-p-fg md:h-auto md:w-auto md:py-2";

  // Os mesmos controles servem pras duas versões: em linha no desktop e
  // dentro do painel de baixo no celular.
  const controls = (
    <>
      <div className="flex h-11 items-center gap-2 rounded-full border border-p-line bg-p-surface px-3 text-sm md:h-auto md:py-2">
        <input
          type="date"
          value={since}
          max={until}
          onChange={(e) => updateParams({ since: e.target.value })}
          aria-label="Data inicial"
          className="min-w-0 flex-1 bg-transparent text-p-fg outline-none"
        />
        <span className="text-p-subtle">até</span>
        <input
          type="date"
          value={until}
          min={since}
          onChange={(e) => updateParams({ until: e.target.value })}
          aria-label="Data final"
          className="min-w-0 flex-1 bg-transparent text-p-fg outline-none"
        />
      </div>

      <select
        value={objective}
        onChange={(e) => updateParams({ objective: e.target.value, campaign: "" })}
        aria-label="Objetivo"
        className={selectCls}
      >
        <option value="">Todos os objetivos</option>
        {objectives.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <select
        value={campaign}
        onChange={(e) => updateParams({ campaign: e.target.value })}
        aria-label="Campanha"
        className={`${selectCls} truncate md:max-w-[260px]`}
        title="Filtra métricas da Meta e leads do CRM por campanha"
      >
        <option value="">Todas as campanhas</option>
        {campaigns
          .filter((c) => !objective || c.objective === objective)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name || "(sem nome)"}
            </option>
          ))}
      </select>

      <select
        value={channel}
        onChange={(e) => updateParams({ channel: e.target.value })}
        aria-label="Origem do lead"
        className={selectCls}
        title="Filtra os leads cadastrados no CRM pela origem"
      >
        <option value="">Todas as origens</option>
        {LEAD_CHANNELS.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </>
  );

  const viewToggle = (
    <div className="flex items-center rounded-full border border-p-line bg-p-surface p-1 text-sm">
      <button
        type="button"
        onClick={() => updateParams({ view: "" })}
        className={`min-h-9 rounded-full px-3.5 transition ${
          view !== "planilha" ? "bg-p-fg text-p-bg" : "text-p-fg2"
        }`}
      >
        Funil
      </button>
      <button
        type="button"
        onClick={() => updateParams({ view: "planilha" })}
        className={`min-h-9 rounded-full px-3.5 transition ${
          view === "planilha" ? "bg-p-fg text-p-bg" : "text-p-fg2"
        }`}
      >
        Planilha
      </button>
    </div>
  );

  return (
    <div className="mb-6">
      {/* Celular: botão de filtros + alternador + atualizar */}
      <div className="flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex h-11 items-center gap-2 rounded-full border border-p-line bg-p-surface px-3 text-sm font-medium text-p-fg"
        >
          <NavIcon name="filtros" className="h-[18px] w-[18px]" />
          Filtros
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] text-black">
              {activeCount}
            </span>
          )}
        </button>
        <div className="ml-auto">{viewToggle}</div>
        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          aria-label="Atualizar dados da Meta"
          title="Busca os dados mais recentes direto da Meta agora"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-p-line bg-p-surface text-p-fg disabled:opacity-50"
        >
          <span className={syncing ? "animate-spin" : ""}>↻</span>
        </button>
      </div>
      <p className="mt-2 text-xs text-p-subtle md:hidden">
        {formatRange(since, until)}
        {isPending && " · atualizando…"}
        {syncMsg && ` · ${syncMsg}`}
      </p>

      {/* Desktop/tablet: tudo em linha */}
      <div className="hidden flex-wrap items-center gap-3 md:flex">
        {controls}
        <div className="flex items-center gap-3 md:ml-auto">
          {viewToggle}
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            title="Busca os dados mais recentes direto da Meta agora"
            className="flex items-center gap-2 rounded-full border border-p-line bg-p-surface px-3 py-2 text-sm font-medium text-p-fg disabled:opacity-50"
          >
            <span className={syncing ? "animate-spin" : ""}>↻</span>
            {syncing ? "Atualizando…" : "Atualizar dados"}
          </button>
        </div>
        {isPending && <span className="text-xs text-p-subtle">Atualizando…</span>}
        {syncMsg && <span className="text-xs text-p-muted">{syncMsg}</span>}
      </div>

      {/* Painel de filtros (celular), abre de baixo pra cima */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t border-p-line bg-[#0E0E0E] px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3 shadow-2xl animate-[sheet-up_.22s_ease-out]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-p-line-strong" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Filtros</h2>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => updateParams({ objective: "", campaign: "", channel: "" })}
                  className="text-sm text-p-accent-fg"
                >
                  Limpar
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3">{controls}</div>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="mt-5 h-12 w-full rounded-full bg-p-fg text-sm font-medium text-p-bg"
            >
              {isPending ? "Atualizando…" : "Ver resultados"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatRange(since: string, until: string) {
  const f = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  return `${f(since)} – ${f(until)}`;
}
