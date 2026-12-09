"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { syncClientNow } from "@/lib/dashboardActions";

export function FilterBar({
  since,
  until,
  objective,
  view,
  objectives,
  clientId,
  basePath,
}: {
  since: string;
  until: string;
  objective: string;
  view: string;
  objectives: { value: string; label: string }[];
  clientId: string;
  basePath: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setSyncMsg(null);
    try {
      await syncClientNow(clientId, basePath);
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

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <div className="flex items-center gap-2 rounded-xl border border-[#e4e4e7] bg-white px-3 py-2 text-sm">
        <input
          type="date"
          value={since}
          max={until}
          onChange={(e) => updateParams({ since: e.target.value })}
          className="bg-transparent outline-none text-[#18181b]"
        />
        <span className="text-[#a1a1aa]">até</span>
        <input
          type="date"
          value={until}
          min={since}
          onChange={(e) => updateParams({ until: e.target.value })}
          className="bg-transparent outline-none text-[#18181b]"
        />
      </div>

      <select
        value={objective}
        onChange={(e) => updateParams({ objective: e.target.value })}
        className="rounded-xl border border-[#e4e4e7] bg-white px-3 py-2 text-sm text-[#18181b]"
      >
        <option value="">Todos os objetivos</option>
        {objectives.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <div className="md:ml-auto flex items-center rounded-xl border border-[#e4e4e7] bg-white p-1 text-sm">
        <button
          type="button"
          onClick={() => updateParams({ view: "" })}
          className={`px-3 py-1.5 rounded-lg transition ${
            view !== "planilha" ? "bg-[#18181b] text-white" : "text-[#52525b]"
          }`}
        >
          Funil
        </button>
        <button
          type="button"
          onClick={() => updateParams({ view: "planilha" })}
          className={`px-3 py-1.5 rounded-lg transition ${
            view === "planilha" ? "bg-[#18181b] text-white" : "text-[#52525b]"
          }`}
        >
          Planilha
        </button>
      </div>

      <button
        type="button"
        onClick={handleSync}
        disabled={syncing}
        title="Busca os dados mais recentes direto da Meta agora"
        className="flex items-center gap-2 rounded-xl border border-[#e4e4e7] bg-white px-3 py-2 text-sm font-medium text-[#18181b] disabled:opacity-50"
      >
        <span className={syncing ? "animate-spin" : ""}>↻</span>
        {syncing ? "Atualizando…" : "Atualizar dados"}
      </button>

      {isPending && <span className="text-xs text-[#a1a1aa]">Atualizando…</span>}
      {syncMsg && <span className="text-xs text-[#71717a]">{syncMsg}</span>}
    </div>
  );
}
