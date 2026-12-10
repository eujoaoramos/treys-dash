"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import type { CampaignOption, Lead } from "@/types";
import { LEAD_CHANNELS, channelLabel } from "@/lib/leadSources";
import { LeadDrawer, stageOf } from "./LeadDrawer";
import { cn } from "@/lib/utils";

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function initials(name: string | null) {
  if (!name) return "?";
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase();
}

/** Lista de leads: busca, filtros em pílulas e o painel do lead ao tocar. */
export function LeadsBoard({
  clientId,
  token,
  leads,
  campaigns,
}: {
  clientId: string;
  token?: string;
  leads: Lead[];
  campaigns: CampaignOption[];
}) {
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("");
  const [campaign, setCampaign] = useState("");
  const [open, setOpen] = useState<Lead | "new" | null>(null);

  const campaignName = (id: string | null) => (id && campaigns.find((c) => c.id === id)?.name) || null;
  const originText = (l: Lead) => [channelLabel(l.channel), campaignName(l.campaign_id), l.origin].filter(Boolean).join(" · ");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (channel === "__none__" ? !!l.channel : channel && l.channel !== channel) return false;
      if (campaign === "__none__" ? !!l.campaign_id : campaign && l.campaign_id !== campaign) return false;
      if (!q) return true;
      return [l.name, l.phone, l.email, l.product, l.responsavel, originText(l)].some((f) => (f || "").toLowerCase().includes(q));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, channel, campaign, leads, campaigns]);

  const pill = (on: boolean) =>
    cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] transition", on ? "bg-white text-black" : "bg-white/[0.05] text-p-fg2 hover:bg-white/[0.09]");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <label className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-p-subtle" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nome, telefone, produto…"
            className="h-11 w-full rounded-full border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 text-[15px] text-p-fg outline-none placeholder:text-p-subtle focus:border-white/20"
          />
        </label>
        <button onClick={() => setOpen("new")} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-black">
          <Plus className="size-4" /> <span className="hidden sm:inline">Novo lead</span>
        </button>
      </div>

      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 [scrollbar-width:none]">
        <button className={pill(!channel)} onClick={() => setChannel("")}>Todas as origens</button>
        {LEAD_CHANNELS.map((c) => (
          <button key={c.id} className={pill(channel === c.id)} onClick={() => setChannel(channel === c.id ? "" : c.id)}>
            {c.label}
          </button>
        ))}
        <select
          value={campaign}
          onChange={(e) => setCampaign(e.target.value)}
          className="h-9 shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-[13px] text-p-fg2 outline-none"
        >
          <option value="">Todas as campanhas</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name || "(sem nome)"}
            </option>
          ))}
          <option value="__none__">Sem campanha</option>
        </select>
      </div>

      <div className="text-[13px] text-p-subtle">
        {filtered.length} de {leads.length} lead(s)
      </div>

      <div className="glass divide-y divide-white/[0.06] overflow-hidden rounded-[20px]">
        {filtered.map((lead) => {
          const stage = stageOf(lead.stage);
          return (
            <button key={lead.id} onClick={() => setOpen(lead)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03] md:gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08] text-[13px] font-semibold">{initials(lead.name)}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{lead.name || "(sem nome)"}</div>
                <div className="truncate text-[13px] text-p-muted">
                  {lead.product || lead.phone || "—"}
                  {originText(lead) ? ` · ${originText(lead)}` : ""}
                </div>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[12px] text-p-fg2 sm:inline-flex">
                <span className="size-1.5 rounded-full" style={{ background: stage.color }} />
                {stage.label}
              </span>
              <span className="hidden w-14 shrink-0 text-right text-[12px] text-p-subtle md:block">{day(lead.created_at)}</span>
              <span className="w-20 shrink-0 text-right text-[14px] font-semibold tabular-nums">{lead.value != null ? money(Number(lead.value)) : "—"}</span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="px-4 py-12 text-center text-[14px] text-p-subtle">
            {leads.length === 0 ? "Nenhum lead ainda. Toque em “Novo lead” pra começar." : "Nenhum lead encontrado com esses filtros."}
          </div>
        )}
      </div>

      {open && <LeadDrawer ctx={ctx} lead={open === "new" ? null : open} campaigns={campaigns} onClose={() => setOpen(null)} />}
    </div>
  );
}
