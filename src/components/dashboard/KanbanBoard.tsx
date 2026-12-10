"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, MessageCircle, Plus } from "lucide-react";
import type { CampaignOption, Lead } from "@/types";
import { STAGES } from "@/lib/leadsMock";
import { channelLabel } from "@/lib/leadSources";
import { moveLeadStage } from "@/lib/leadsActions";
import { LeadDrawer, whatsappLink } from "./LeadDrawer";
import { initials } from "./LeadsBoard";
import { cn } from "@/lib/utils";
import { btn } from "./ui";

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function daysSince(iso?: string | null) {
  if (!iso) return 0;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

/**
 * Kanban de leads. Desktop: arraste os cartões entre colunas. Celular: as
 * colunas deslizam na horizontal e o lead muda de etapa pelo próprio painel
 * (arrastar com o dedo em lista horizontal atrapalha a rolagem).
 */
export function KanbanBoard({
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
  const router = useRouter();
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [items, setItems] = useState(leads);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [open, setOpen] = useState<{ lead: Lead | null; stage?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  useEffect(() => setItems(leads), [leads]);

  const byStage = useMemo(() => {
    const map = new Map<string, Lead[]>();
    STAGES.forEach((s) => map.set(s.id, []));
    items.forEach((l) => (map.get(l.stage) || map.get("sem_atendimento")!).push(l));
    return map;
  }, [items]);

  const drop = (stage: string) => {
    const id = dragId;
    setDragId(null);
    setOverStage(null);
    if (!id) return;
    const lead = items.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    // otimista: move já na tela e desfaz se o servidor recusar
    const previous = items;
    setItems((all) => all.map((l) => (l.id === id ? { ...l, stage: stage as Lead["stage"], stage_changed_at: new Date().toISOString() } : l)));
    start(async () => {
      try {
        await moveLeadStage(ctx, id, stage);
        router.refresh();
      } catch (e: any) {
        setItems(previous);
        setError(e.message || "Não foi possível mover o lead.");
      }
    });
  };

  const totalValue = (list: Lead[]) => list.reduce((s, l) => s + (Number(l.value) || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-[14px] leading-snug text-p-muted">
          <span className="hidden md:inline">Arraste os cartões entre as etapas. </span>Toque num lead pra abrir os dados, o WhatsApp e as anotações.
        </p>
        <button onClick={() => setOpen({ lead: null, stage: "sem_atendimento" })} aria-label="Novo lead" className={cn(btn.primary, "w-11 px-0 sm:w-auto sm:px-5")}>
          <Plus className="size-4" /> <span className="hidden sm:inline">Novo lead</span>
        </button>
      </div>
      {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0 [scrollbar-width:thin]">
        {STAGES.map((stage) => {
          const list = byStage.get(stage.id) || [];
          const over = overStage === stage.id;
          return (
            <section
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOverStage(stage.id);
              }}
              onDragLeave={() => setOverStage((s) => (s === stage.id ? null : s))}
              onDrop={() => drop(stage.id)}
              className={cn(
                "flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col rounded-[20px] border bg-[#111] transition-colors sm:w-[280px]",
                over ? "border-white/30 bg-[#161616]" : "border-white/[0.06]",
              )}
            >
              <header className="flex items-center gap-2 px-4 pb-2 pt-4">
                <span className="size-2 rounded-full" style={{ background: stage.color }} />
                <h3 className="flex-1 truncate text-[14px] font-semibold">{stage.label}</h3>
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[12px] tabular-nums text-p-muted">{list.length}</span>
              </header>
              <div className="px-4 pb-3 text-[12px] tabular-nums text-p-subtle">{totalValue(list) > 0 ? money(totalValue(list)) : "—"}</div>

              <div className="flex min-h-[120px] flex-1 flex-col gap-2 px-2 pb-2">
                {list.map((lead) => {
                  const idle = daysSince(lead.stage_changed_at || lead.created_at);
                  const wa = whatsappLink(lead.phone);
                  return (
                    <article
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        setDragId(lead.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverStage(null);
                      }}
                      onClick={() => setOpen({ lead })}
                      className={cn(
                        "cursor-pointer rounded-2xl border border-white/[0.06] bg-[#181818] p-3 transition hover:border-white/15 active:scale-[0.99]",
                        dragId === lead.id && "opacity-40",
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[0.08] text-[11px] font-semibold">{initials(lead.name)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14px] font-medium">{lead.name || "(sem nome)"}</div>
                          <div className="truncate text-[12px] text-p-muted">{lead.product || channelLabel(lead.channel) || "—"}</div>
                        </div>
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`WhatsApp de ${lead.name}`}
                            className="grid size-8 shrink-0 place-items-center rounded-full text-[#25D366] hover:bg-[#25D366]/10"
                          >
                            <MessageCircle className="size-4" />
                          </a>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2 text-[12px]">
                        {lead.value != null && <span className="font-semibold tabular-nums">{money(Number(lead.value))}</span>}
                        {lead.responsavel && <span className="truncate text-p-subtle">{lead.responsavel}</span>}
                        <span className={cn("ml-auto inline-flex items-center gap-1", idle >= 3 && stage.id !== "venda_ganha" ? "text-amber-400" : "text-p-subtle")}>
                          <Clock className="size-3" /> {idle === 0 ? "hoje" : `${idle}d`}
                        </span>
                      </div>
                    </article>
                  );
                })}
                <button
                  onClick={() => setOpen({ lead: null, stage: stage.id })}
                  className="mt-auto flex h-9 items-center justify-center gap-1 rounded-xl text-[13px] text-p-subtle transition hover:bg-white/[0.04] hover:text-p-fg2"
                >
                  <Plus className="size-3.5" /> Adicionar
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {open && (
        <LeadDrawer ctx={ctx} lead={open.lead} defaultStage={open.stage} campaigns={campaigns} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
